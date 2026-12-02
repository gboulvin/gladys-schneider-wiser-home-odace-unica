import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDevice, FEATURE } from '../src/devices/index.js';
import { setup, SAMPLE } from './helpers.js';

const featureOf = (gladys, device, key) => ({
  external_id: gladys.externalIds(device.kind, device.id).feature(key),
});

test('Gladys accepts the discovery payload of every kind', async () => {
  // The SDK fake checks the payload like the host API does.
  const { gladys, service } = setup();
  await service.discover();
  assert.equal(gladys.fake.discoveredDevices.length, SAMPLE.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const raw of SAMPLE) {
    const device = buildDevice(gladys, raw);
    assert.ok(device.features.length > 0);
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('external ids come from the cloud id, not from the name', () => {
  const gladys = createFakeGladys();
  const a = buildDevice(gladys, { ...SAMPLE[0], name: 'Hall' });
  const b = buildDevice(gladys, { ...SAMPLE[0], name: 'Entrée' });
  assert.equal(a.external_id, b.external_id);
});

test('refresh publishes the states, skipping the unknown values', async () => {
  const { gladys, service } = setup();
  await service.refresh();
  const states = gladys.fake.states;
  assert.equal(states.length, 1 + 2 + 2);
  assert.ok(states.some((s) => s.state === 19.5));
});

test('setValue sends the command and publishes the state', async () => {
  const { gladys, client, service } = setup();
  await service.refresh();
  const [sw, dm] = SAMPLE;
  await service.setValue(featureOf(gladys, sw, FEATURE.ON_OFF), 1);
  await service.setValue(featureOf(gladys, dm, FEATURE.BRIGHTNESS), 140);
  assert.deepEqual(client.calls, [
    ['setSwitch', 'sw1', true],
    ['setBrightness', 'dm1', 100],
  ]);
  assert.equal(gladys.fake.states.at(-1).state, 100);
});

test('setValue refuses an unknown feature, a read-only one and a bad setpoint', async () => {
  const { gladys, service } = setup();
  await service.refresh();
  const th = SAMPLE[2];
  await assert.rejects(service.setValue({ external_id: 'nope' }, 1), /Unknown feature/);
  await assert.rejects(
    service.setValue(featureOf(gladys, th, FEATURE.TEMPERATURE), 20),
    /read-only/,
  );
  await assert.rejects(service.setValue(featureOf(gladys, th, FEATURE.SETPOINT), 99), /between/);
});

test('a switch change seen by a refresh fires switch_changed, the first read and our own commands do not', async () => {
  const { gladys, client, service } = setup();
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read: nothing changed');

  await service.setValue(featureOf(gladys, SAMPLE[0], FEATURE.ON_OFF), 1);
  client.devices[0].on = true; // the cloud now agrees with our command
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'a command fires no event');

  client.devices[0].on = false; // someone pressed the wall button
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, 'switch_changed');
  assert.equal(gladys.fake.sceneEvents[0].data.state, 'off');
});

test('a device going offline fires device_offline once', async () => {
  const { gladys, client, service } = setup();
  await service.refresh();
  client.devices[1].online = false;
  await service.refresh();
  await service.refresh();
  const events = gladys.fake.sceneEvents.filter((e) => e.key === 'device_offline');
  assert.equal(events.length, 1);
  assert.equal(events[0].data.name, 'Salon');
});

test('poll reads the cloud at the configured interval only', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const { service } = setup();
  assert.equal(await service.poll(300), true);
  t.mock.timers.tick(60_000);
  assert.equal(await service.poll(300), false, 'too early');
  t.mock.timers.tick(250_000);
  assert.equal(await service.poll(300), true, 'due');
});

test('a failing cloud is reported and recovers', async () => {
  const { client, service } = setup();
  client.fail = new Error('down');
  await assert.rejects(service.refresh(), /down/);
  assert.ok(service.lastError);
  client.fail = null;
  await service.refresh();
  assert.equal(service.lastError, null);
});
