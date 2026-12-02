import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { WISER_OVERVIEW_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { buildDevice } from '../src/devices/index.js';
import { setup } from './helpers.js';

const widget = WIDGETS[WISER_OVERVIEW_WIDGET];
const getContent = (gladys, service) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', service });

test('the content is valid before and after the first cloud read', async () => {
  const { gladys, service } = setup();
  assert.deepEqual(validateWidgetContent(await getContent(gladys, service)), []);
  await service.refresh();
  assert.deepEqual(validateWidgetContent(await getContent(gladys, service)), []);
});

test('live tiles reference published thermostat features', async () => {
  const { gladys, service } = setup();
  await service.refresh();
  const published = new Set(
    service.list().flatMap((d) => buildDevice(gladys, d).features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(gladys, service)).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 1);
  assert.ok(published.has(tiles[0].device_feature));
});

test('the status shows a disconnected cloud', async () => {
  const { gladys, client, service } = setup();
  client.fail = new Error('down');
  await service.refresh().catch(() => {});
  const status = (await getContent(gladys, service)).components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
});

test('the refresh button reads the cloud and answers in four languages', async () => {
  const { gladys, service } = setup();
  const message = await widget.action(gladys, { actionKey: 'refresh', params: {}, service });
  assert.deepEqual(Object.keys(message), ['en', 'fr', 'de', 'es']);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', service }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = setup();
  assert.doesNotThrow(() => refreshWidgets(gladys));
});
