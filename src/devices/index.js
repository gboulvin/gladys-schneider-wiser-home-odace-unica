// -----------------------------------------------------------------------------
// Wiser devices: discovery, polling, commands and scene triggers.
//
// The devices come from the cloud (src/wiserApi.js), they are not hard-coded.
// `createService` keeps the last known state of each one and is the only place
// that talks to the client; index.js, scenes and widgets all go through it.
//
// External ids: `gladys.externalIds(kind, cloudId)`, the cloud id being the
// unique id the platform gives the device, never its (renamable) label.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { KINDS } from '../wiserApi.js';

const logger = createLogger({ name: 'devices' });

// Feature keys, part of the external ids: never rename them.
export const FEATURE = {
  ON_OFF: 'on-off',
  BRIGHTNESS: 'brightness',
  TEMPERATURE: 'temperature',
  SETPOINT: 'setpoint',
};

// Scene triggers fired here, declared in the manifest `scene_triggers`.
export const SWITCH_CHANGED_TRIGGER = 'switch_changed';
export const DEVICE_OFFLINE_TRIGGER = 'device_offline';
export const SCENE_TRIGGER_KEYS = [SWITCH_CHANGED_TRIGGER, DEVICE_OFFLINE_TRIGGER];

// Thermostat setpoint range accepted by the integration, in °C.
export const SETPOINT_MIN = 5;
export const SETPOINT_MAX = 30;

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

const binaryFeature = (name, externalId, category, type, readOnly) => ({
  name,
  external_id: externalId,
  category,
  type,
  min: 0,
  max: 1,
  read_only: readOnly,
  has_feedback: true,
  keep_history: true,
});

/** The discovery payload of one normalized device. */
export function buildDevice(gladys, device) {
  const ids = gladys.externalIds(device.kind, device.id);
  const features = [];
  if (device.kind === KINDS.SWITCH) {
    features.push(
      binaryFeature(
        'On/Off',
        ids.feature(FEATURE.ON_OFF),
        DEVICE_FEATURE_CATEGORIES.SWITCH,
        DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        false,
      ),
    );
  } else if (device.kind === KINDS.DIMMER) {
    features.push(
      binaryFeature(
        'On/Off',
        ids.feature(FEATURE.ON_OFF),
        DEVICE_FEATURE_CATEGORIES.LIGHT,
        DEVICE_FEATURE_TYPES.LIGHT.BINARY,
        false,
      ),
      {
        name: 'Brightness',
        external_id: ids.feature(FEATURE.BRIGHTNESS),
        category: DEVICE_FEATURE_CATEGORIES.LIGHT,
        type: DEVICE_FEATURE_TYPES.LIGHT.BRIGHTNESS,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
    );
  } else if (device.kind === KINDS.THERMOSTAT) {
    features.push(
      {
        name: 'Temperature',
        external_id: ids.feature(FEATURE.TEMPERATURE),
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: -20,
        max: 60,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Target temperature',
        external_id: ids.feature(FEATURE.SETPOINT),
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: SETPOINT_MIN,
        max: SETPOINT_MAX,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
    );
  }
  return {
    name: device.name,
    external_id: ids.device,
    // Gladys polls once a minute at most; the slower user interval is applied
    // by the service (see `poll`).
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features,
  };
}

// The states a device publishes: [featureKey, value] pairs.
function statesOf(device) {
  if (device.kind === KINDS.THERMOSTAT) {
    return [
      [FEATURE.TEMPERATURE, device.temperature],
      [FEATURE.SETPOINT, device.setpoint],
    ];
  }
  const states = [[FEATURE.ON_OFF, device.on ? 1 : 0]];
  if (device.kind === KINDS.DIMMER) {
    states.push([FEATURE.BRIGHTNESS, device.brightness ?? (device.on ? 100 : 0)]);
  }
  return states;
}

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {() => ReturnType<import('../wiserApi.js').createWiserClient>} getClient
 *   resolved at each call, the credentials can change at any time
 */
export function createService(gladys, getClient) {
  let devices = new Map(); // cloud id -> normalized device
  let loaded = false;
  let lastRefresh = 0;
  let lastError = null;

  async function publishStates(device) {
    const states = statesOf(device)
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => ({
        device_feature_external_id: gladys.externalIds(device.kind, device.id).feature(key),
        state: value,
      }));
    if (states.length > 0) {
      await gladys.publishStates(states);
    }
  }

  async function fireTriggers(before, after) {
    const ids = gladys.externalIds(after.kind, after.id);
    if (before.on !== after.on && after.kind !== KINDS.THERMOSTAT) {
      await gladys.publishSceneEvent(SWITCH_CHANGED_TRIGGER, {
        device: ids.device,
        name: after.name,
        state: after.on ? 'on' : 'off',
      });
    }
    if (before.online && !after.online) {
      await gladys.publishSceneEvent(DEVICE_OFFLINE_TRIGGER, {
        device: ids.device,
        name: after.name,
      });
    }
  }

  const service = {
    /** Last known devices, as normalized by the client. */
    list: () => [...devices.values()],
    /** Last error of the cloud, or null when the last read worked. */
    get lastError() {
      return lastError;
    },
    get loaded() {
      return loaded;
    },

    /** Read the cloud, publish the states and fire the triggers of the changes. */
    async refresh() {
      let fresh;
      try {
        fresh = await getClient().listDevices();
      } catch (err) {
        lastError = err;
        throw err;
      }
      lastError = null;
      const previous = devices;
      devices = new Map(fresh.map((device) => [device.id, device]));
      lastRefresh = Date.now();
      for (const device of fresh) {
        await publishStates(device);
        const before = previous.get(device.id);
        // No trigger on the first read: nothing "changed", we just woke up.
        if (loaded && before) {
          await fireTriggers(before, device);
        }
      }
      loaded = true;
      return fresh.length;
    },

    /** Refresh, then publish the discovery list. */
    async discover() {
      await service.refresh();
      await gladys.publishDiscoveredDevices(service.list().map((d) => buildDevice(gladys, d)));
    },

    /**
     * `onPoll` handler. Gladys polls every device: one cloud read serves them
     * all, at the interval the user chose (`pollFrequency`, in seconds).
     * Resolves `true` when the cloud was read.
     */
    async poll(pollFrequency) {
      if (loaded && Date.now() - lastRefresh < pollFrequency * 1000 - POLL_TOLERANCE_MS) {
        return false;
      }
      await service.refresh();
      return true;
    },

    /** `onSetValue` handler: send the command, then publish the new state. */
    async setValue(feature, value) {
      const parsed = parseFeature(gladys, feature.external_id, devices);
      if (!parsed) {
        throw new Error(`Unknown feature ${feature.external_id}`);
      }
      const { device, key } = parsed;
      const client = getClient();
      if (key === FEATURE.ON_OFF) {
        const on = Number(value) === 1;
        await client.setSwitch(device.id, on);
        device.on = on;
      } else if (key === FEATURE.BRIGHTNESS) {
        const level = Math.max(0, Math.min(100, Math.round(Number(value))));
        await client.setBrightness(device.id, level);
        device.brightness = level;
        device.on = level > 0;
      } else if (key === FEATURE.SETPOINT) {
        await service.setSetpoint(device.id, Number(value));
        return;
      } else {
        throw new Error(`Feature ${feature.external_id} is read-only`);
      }
      logger.info(`Command ${device.kind}/${device.id}/${key} sent`);
      // The cache is updated first: the next refresh sees no change, so a
      // command never fires a trigger by itself.
      await publishStates(device);
    },

    /** Set a thermostat target. Throws for an unknown device or a bad value. */
    async setSetpoint(cloudId, temperature) {
      const device = devices.get(String(cloudId));
      if (!device || device.kind !== KINDS.THERMOSTAT) {
        throw new Error(`Unknown thermostat ${cloudId}`);
      }
      if (
        !Number.isFinite(temperature) ||
        temperature < SETPOINT_MIN ||
        temperature > SETPOINT_MAX
      ) {
        throw new Error(`Target must be between ${SETPOINT_MIN} and ${SETPOINT_MAX} °C`);
      }
      await getClient().setSetpoint(device.id, temperature);
      device.setpoint = temperature;
      await publishStates(device);
    },

    /** Find a device from the external_id of the device or of one feature. */
    findByExternalId(externalId) {
      return parseFeature(gladys, externalId, devices)?.device ?? null;
    },
  };
  return service;
}

// Resolve an external_id (device or feature) to { device, key }.
function parseFeature(gladys, externalId, devices) {
  for (const device of devices.values()) {
    const ids = gladys.externalIds(device.kind, device.id);
    if (ids.device === externalId) {
      return { device, key: null };
    }
    for (const key of Object.values(FEATURE)) {
      if (ids.feature(key) === externalId) {
        return { device, key };
      }
    }
  }
  return null;
}
