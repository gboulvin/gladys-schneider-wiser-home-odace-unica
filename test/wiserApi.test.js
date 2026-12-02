import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWiserClient, normalizeDevice, WiserApiError } from '../src/wiserApi.js';

const json = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

test('normalizeDevice maps the cloud types and drops the unsupported ones', () => {
  assert.equal(normalizeDevice({ id: 1, type: 'light', state: 'on' }).kind, 'switch');
  assert.equal(normalizeDevice({ id: 1, type: 'light', state: 'on' }).on, true);
  assert.equal(
    normalizeDevice({ id: 2, type: 'thermostat', temperature: '20.5' }).temperature,
    20.5,
  );
  assert.equal(normalizeDevice({ id: 3, type: 'camera' }), null);
  assert.equal(normalizeDevice({ type: 'switch' }), null);
});

test('the client logs in once, sends the bearer token and re-logs in on 401', async () => {
  const seen = [];
  let logins = 0;
  let first = true;
  const fetchImpl = async (url, options) => {
    seen.push([url, options.headers?.Authorization]);
    if (url.endsWith('/auth/login')) {
      logins += 1;
      return json(200, { token: `t${logins}` });
    }
    if (first) {
      first = false;
      return json(401, {});
    }
    return json(200, { devices: [{ id: 'a', type: 'dimmer', brightness: 40 }] });
  };
  const client = createWiserClient(
    { email: 'a@b.fr', password: 'p' },
    { fetchImpl, baseUrl: 'https://x' },
  );
  const devices = await client.listDevices();
  assert.equal(devices[0].brightness, 40);
  assert.equal(logins, 2);
  assert.equal(seen.at(-1)[1], 'Bearer t2');
});

test('a refused login or a server error raises a WiserApiError without leaking the password', async () => {
  const fetchImpl = async () => json(403, {});
  const client = createWiserClient({ email: 'a@b.fr', password: 'secret' }, { fetchImpl });
  await assert.rejects(client.listDevices(), (err) => {
    assert.ok(err instanceof WiserApiError);
    assert.ok(!err.message.includes('secret'));
    return true;
  });
  await assert.rejects(
    createWiserClient({ email: '', password: '' }, { fetchImpl }).listDevices(),
    /required/,
  );
});
