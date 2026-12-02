// -----------------------------------------------------------------------------
// Client of the Schneider Wiser Home cloud.
//
// WARNING: Schneider publishes no documentation for the cloud API behind the
// French Wiser Home app (Odace, Unica). The routes below are an ASSUMED REST
// contract, kept in this single file so that fixing them against a real
// account never touches the rest of the code. Everything that leaves this
// module is normalized:
//   { id, name, kind: 'switch' | 'dimmer' | 'thermostat', online,
//     on, brightness, temperature, setpoint }
//
// The credentials come from the config and are never logged.
// -----------------------------------------------------------------------------

export const WISER_API_URL = 'https://api.wiser.schneider-electric.com/v1';

export const KINDS = { SWITCH: 'switch', DIMMER: 'dimmer', THERMOSTAT: 'thermostat' };

const KIND_BY_API_TYPE = {
  switch: KINDS.SWITCH,
  light: KINDS.SWITCH,
  dimmer: KINDS.DIMMER,
  thermostat: KINDS.THERMOSTAT,
};

export class WiserApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'WiserApiError';
    this.status = status;
  }
}

const num = (value) => (Number.isFinite(Number(value)) && value !== null ? Number(value) : null);

/** Turn one raw cloud device into the normalized shape, or null if unsupported. */
export function normalizeDevice(raw) {
  const kind = KIND_BY_API_TYPE[String(raw?.type ?? '').toLowerCase()];
  if (!kind || raw.id === undefined || raw.id === null) {
    return null;
  }
  return {
    id: String(raw.id),
    name: String(raw.name ?? `Wiser ${raw.id}`),
    kind,
    online: raw.online !== false,
    on: raw.state === 'on' || raw.on === true,
    brightness: num(raw.brightness),
    temperature: num(raw.temperature),
    setpoint: num(raw.setpoint),
  };
}

/**
 * @param {{ email: string, password: string }} credentials
 * @param {{ fetchImpl?: typeof fetch, baseUrl?: string }} [options] injectable for the tests
 */
export function createWiserClient(
  credentials,
  { fetchImpl = fetch, baseUrl = WISER_API_URL } = {},
) {
  let token = null;

  async function request(method, path, body, retry = true) {
    if (!token) {
      await login();
    }
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 401 && retry) {
      token = null; // expired token: log in again once
      return request(method, path, body, false);
    }
    if (!response.ok) {
      throw new WiserApiError(`Wiser cloud answered HTTP ${response.status}`, response.status);
    }
    return response.status === 204 ? null : response.json();
  }

  async function login() {
    if (!credentials.email || !credentials.password) {
      throw new WiserApiError('Email and password are required', 401);
    }
    const response = await fetchImpl(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: credentials.email, password: credentials.password }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new WiserApiError(`Wiser login refused (HTTP ${response.status})`, response.status);
    }
    const data = await response.json();
    if (!data?.token) {
      throw new WiserApiError('Wiser login returned no token', 502);
    }
    token = data.token;
  }

  return {
    async listDevices() {
      const data = await request('GET', '/devices');
      return (data?.devices ?? []).map(normalizeDevice).filter(Boolean);
    },
    setSwitch: (id, on) =>
      request('PUT', `/devices/${encodeURIComponent(id)}`, { state: on ? 'on' : 'off' }),
    setBrightness: (id, level) =>
      request('PUT', `/devices/${encodeURIComponent(id)}`, { brightness: level }),
    setSetpoint: (id, temperature) =>
      request('PUT', `/devices/${encodeURIComponent(id)}`, { setpoint: temperature }),
  };
}
