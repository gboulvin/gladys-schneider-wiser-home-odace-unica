import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { setup, SAMPLE } from './helpers.js';

test('refresh_devices reads the cloud and returns the device count', async () => {
  const { gladys, service } = setup();
  assert.deepEqual(await SCENE_ACTIONS.refresh_devices(gladys, { service }), { devices: 3 });
});

test('set_thermostat_setpoint sends the target and reports it applied', async () => {
  const { gladys, client, service } = setup();
  await service.refresh();
  const device = gladys.externalIds('thermostat', SAMPLE[2].id).device;
  const out = await SCENE_ACTIONS.set_thermostat_setpoint(gladys, {
    fields: { device, temperature: 21 },
    service,
  });
  assert.deepEqual(out, { applied: true });
  assert.deepEqual(client.calls, [['setSetpoint', 'th1', 21]]);
  // The scene action must not fire a scene event itself (loop risk).
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('set_thermostat_setpoint fails on a device that is not a thermostat', async () => {
  const { gladys, service } = setup();
  await service.refresh();
  const device = gladys.externalIds('switch', SAMPLE[0].id).device;
  await assert.rejects(
    SCENE_ACTIONS.set_thermostat_setpoint(gladys, { fields: { device, temperature: 20 }, service }),
    /Unknown/,
  );
});
