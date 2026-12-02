// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the device service (src/devices/). It holds
// NO device logic. This
// file only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects and publishes the discovered devices.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createService } from './src/devices/index.js';
import { createWiserClient } from './src/wiserApi.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// The cloud client follows the credentials: rebuilt when the config changes.
let client = createWiserClient(config);
const service = createService(gladys, () => client);

function applyConfig(raw) {
  config = normalizeConfig(raw);
  client = createWiserClient(config);
}

// Reflect the outcome of the last cloud read in the Configuration screen.
async function reportConnection() {
  if (service.lastError) {
    await gladys.setConnectionStatus(false, {
      en: 'Wiser cloud unreachable or credentials refused.',
      fr: 'Cloud Wiser injoignable ou identifiants refusés.',
      de: 'Wiser-Cloud nicht erreichbar oder Zugangsdaten abgelehnt.',
      es: 'Nube Wiser inaccesible o credenciales rechazadas.',
    });
  } else {
    await gladys.setConnectionStatus(true);
  }
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await service.discover();
});

// --- Command: the user acts on a controllable feature ------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  // Throwing makes the SDK send a success:false acknowledgement to Gladys.
  await service.setValue(feature, value);
});

// --- Polling -----------------------------------------------------------------
gladys.onPoll(async () => {
  try {
    await service.poll(config.poll_frequency);
  } finally {
    await reportConnection().catch(() => {});
  }
});

// --- Manifest action: the "Test the connection" button -----------------------
gladys.onAction('test_connection', async () => {
  const count = await service.refresh();
  return {
    en: `Connected: ${count} devices found.`,
    fr: `Connecté : ${count} appareils trouvés.`,
    de: `Verbunden: ${count} Geräte gefunden.`,
    es: `Conectado: ${count} dispositivos encontrados.`,
  };
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, service }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, service }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, service }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  applyConfig(newConfig);
  try {
    // publishDiscoveredDevices is idempotent (upsert by external_id).
    await service.discover();
  } catch (err) {
    logger.error('Discovery after the config update failed', err.message);
  }
  await reportConnection();
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    applyConfig(await gladys.getConfig());
    await service.discover().catch((err) => {
      // Not fatal: wrong credentials are shown in the connection status.
      logger.error('Initial cloud read failed', err.message);
    });
    await reportConnection();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Protokolle der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Schneider Wiser Home integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
