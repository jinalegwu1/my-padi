const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTS } = require('./helpers/load-ts.cjs');

function setup(overrides = {}) {
  let session = overrides.session ?? {
    token: 'session-token',
    expires_at: '2099-01-01T00:00:00.000Z',
    user: { id: 'account-1', full_name: 'PADI User', entitlement: 'standard' },
  };
  let preferences = overrides.preferences ?? { onboarded: true, responsePresentation: 'standard' };
  let serverEntitlement = overrides.serverEntitlement ?? 'premium';
  const writes = [];
  const module = loadTS('src/lib/account-entitlement.ts', {
    '@/lib/api': {
      fetchAccountEntitlement: async (token) => {
        assert.equal(token, 'session-token');
        if (overrides.fetchError) throw overrides.fetchError;
        return serverEntitlement;
      },
    },
    '@/lib/session': {
      readSession: async () => session,
      saveSession: async (next) => { session = next; },
    },
    '@/lib/storage': {
      readJSON: async () => preferences,
      writeJSON: async (_key, value) => { preferences = value; writes.push(value); },
    },
  });
  return {
    module,
    writes,
    session: () => session,
    preferences: () => preferences,
    setServerEntitlement: (value) => { serverEntitlement = value; },
  };
}

test('entitlement values map to the Standard or Premium experience', () => {
  const { module } = setup();
  assert.equal(module.normalizeEntitlement('premium'), 'premium');
  assert.equal(module.normalizeEntitlement('standard'), 'standard');
  assert.equal(module.normalizeEntitlement(undefined), 'standard');
  assert.equal(module.normalizeEntitlement('gold'), 'standard');
  assert.equal(module.sessionEntitlement({ user: { entitlement: 'premium' } }), 'premium');
  assert.equal(module.sessionEntitlement({ user: {} }), null);
});

test('session restore refreshes the account entitlement from the backend', async () => {
  const state = setup();
  const entitlement = await state.module.syncAccountEntitlement(state.session());
  assert.equal(entitlement, 'premium');
  assert.equal(state.session().user.entitlement, 'premium');
});

test('the device response presentation follows the account plan without losing other preferences', async () => {
  const state = setup({ preferences: { onboarded: true, countryCode: 'NG', responsePresentation: 'standard' } });
  await state.module.applyEntitlementPreference('premium');
  assert.deepEqual(state.preferences(), { onboarded: true, countryCode: 'NG', responsePresentation: 'premium' });
  assert.equal(state.writes.length, 1);
  await state.module.applyEntitlementPreference('premium');
  assert.equal(state.writes.length, 1);
  await state.module.applyEntitlementPreference('standard');
  assert.equal(state.preferences().responsePresentation, 'standard');
  assert.equal(state.writes.length, 2);
});
