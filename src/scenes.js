// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions`, handled here by the same key, registered by
// index.js with `gladys.onSceneAction`. Scene TRIGGERS are fired by the
// service (src/devices/index.js) when a refresh sees a change.
//
// Never fire a scene event as a consequence of an action received here: a
// scene bound to that event would loop through the integration.

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the cloud now instead of waiting for the next poll.
  async refresh_devices(gladys, { service }) {
    logger.info('Scene action refresh_devices');
    return { devices: await service.refresh() };
  },

  async set_thermostat_setpoint(gladys, { fields, service }) {
    logger.info(`Scene action set_thermostat_setpoint <- ${fields.device}`);
    const device = service.findByExternalId(fields.device);
    if (!device) {
      throw new Error(`Unknown device ${fields.device}`);
    }
    await service.setSetpoint(device.id, Number(fields.temperature));
    return { applied: true };
  },
};
