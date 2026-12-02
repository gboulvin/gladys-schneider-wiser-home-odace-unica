// Shared fixtures: a scripted fake of the Wiser client (no network).
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/devices/index.js';

export const SAMPLE = [
  {
    id: 'sw1',
    name: 'Hall',
    kind: 'switch',
    online: true,
    on: false,
    brightness: null,
    temperature: null,
    setpoint: null,
  },
  {
    id: 'dm1',
    name: 'Salon',
    kind: 'dimmer',
    online: true,
    on: true,
    brightness: 60,
    temperature: null,
    setpoint: null,
  },
  {
    id: 'th1',
    name: 'Chambre',
    kind: 'thermostat',
    online: true,
    on: false,
    brightness: null,
    temperature: 19.5,
    setpoint: 20,
  },
];

export function createFakeClient(initial = SAMPLE) {
  const client = {
    devices: structuredClone(initial),
    calls: [],
    fail: null,
    async listDevices() {
      if (client.fail) throw client.fail;
      return structuredClone(client.devices);
    },
    async setSwitch(id, on) {
      client.calls.push(['setSwitch', id, on]);
    },
    async setBrightness(id, level) {
      client.calls.push(['setBrightness', id, level]);
    },
    async setSetpoint(id, value) {
      client.calls.push(['setSetpoint', id, value]);
    },
  };
  return client;
}

export function setup(initial) {
  const gladys = createFakeGladys();
  const client = createFakeClient(initial);
  const service = createService(gladys, () => client);
  return { gladys, client, service };
}
