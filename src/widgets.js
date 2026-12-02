// Dashboard widget: an overview of the Wiser installation. The content is
// declarative (the core renders it); the manifest `widgets` entry declares the
// identity. Thermostat tiles are bound to the device features, so they follow
// the published states live; the status rows are served from the core cache
// until the TTL or a nudge (see refreshWidgets).

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE } from './devices/index.js';
import { KINDS } from './wiserApi.js';

const logger = createLogger({ name: 'widgets' });

export const WISER_OVERVIEW_WIDGET = 'wiser_overview';
const ACTIONS = { REFRESH: 'refresh' };

// Tiles are capped: the content has a size budget.
const MAX_THERMOSTAT_TILES = 4;

export const WIDGETS = {
  [WISER_OVERVIEW_WIDGET]: {
    async get(gladys, { service }) {
      logger.debug(`onWidgetGet <- ${WISER_OVERVIEW_WIDGET}`);
      const devices = service.list();
      const thermostats = devices.filter((d) => d.kind === KINDS.THERMOSTAT);
      const lights = devices.filter((d) => d.kind !== KINDS.THERMOSTAT);
      const offline = devices.filter((d) => !d.online);
      const connected = service.loaded && !service.lastError;

      const tiles = thermostats.slice(0, MAX_THERMOSTAT_TILES).map((device) => ({
        type: 'value',
        label: device.name,
        icon: 'thermometer',
        device_feature: gladys.externalIds(device.kind, device.id).feature(FEATURE.TEMPERATURE),
      }));

      return {
        ttl_seconds: 300,
        components: [
          ...tiles,
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Wiser cloud',
                  fr: 'Cloud Wiser',
                  de: 'Wiser-Cloud',
                  es: 'Nube Wiser',
                },
                icon: 'wifi',
                value: connected
                  ? { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' }
                  : {
                      en: 'Disconnected',
                      fr: 'Déconnecté',
                      de: 'Getrennt',
                      es: 'Desconectado',
                    },
                color: connected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
              {
                label: {
                  en: 'Switches and dimmers',
                  fr: 'Interrupteurs et variateurs',
                  de: 'Schalter und Dimmer',
                  es: 'Interruptores y reguladores',
                },
                icon: 'toggle-right',
                value: String(lights.length),
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Thermostats',
                  fr: 'Thermostats',
                  de: 'Thermostate',
                  es: 'Termostatos',
                },
                icon: 'thermometer',
                value: String(thermostats.length),
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Offline devices',
                  fr: 'Appareils hors ligne',
                  de: 'Offline-Geräte',
                  es: 'Dispositivos sin conexión',
                },
                icon: 'alert-triangle',
                value: String(offline.length),
                color: offline.length > 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
              },
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Rafraîchir maintenant',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, service }) {
      logger.info(`onWidgetAction <- ${WISER_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const count = await service.refresh();
        return {
          en: `${count} devices read.`,
          fr: `${count} appareils lus.`,
          de: `${count} Geräte gelesen.`,
          es: `${count} dispositivos leídos.`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/**
 * Freshness nudge: ask the core to re-pull every widget now instead of waiting
 * for the TTL. Fire-and-forget, rate-limited core-side, dropped while the
 * socket is down: call it after every (re)connection too.
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
