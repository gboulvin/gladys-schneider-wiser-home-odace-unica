import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values, trims the email and coerces numbers', () => {
  const config = normalizeConfig({ email: ' a@b.fr ', password: 'x', poll_frequency: '120' });
  assert.equal(config.email, 'a@b.fr');
  assert.equal(config.password, 'x');
  assert.equal(config.poll_frequency, 120);
});
