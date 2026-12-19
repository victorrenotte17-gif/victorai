const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { normalizeSettings, loadSettings, saveSettings, toPublicSettings } = require('../src/main/settings');

function createSecureStorage() {
  return {
    isEncryptionAvailable: () => true,
    encryptString: (value) => Buffer.from(`encrypted:${value}`),
    decryptString: (value) => Buffer.from(value.toString().replace(/^encrypted:/, ''))
  };
}

async function temporarySettingsPath(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'nexaai-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return path.join(directory, 'settings.json');
}

test('saveSettings versleutelt de API-sleutel en publiceert die niet', async (t) => {
  const filePath = await temporarySettingsPath(t);
  const storage = createSecureStorage();
  const saved = await saveSettings(filePath, storage, {
    baseUrl: 'https://example.com/v1/',
    textModel: 'text-model',
    imageModel: 'image-model',
    imageSize: '1024x1024',
    apiKey: 'secret'
  });
  assert.equal(saved.apiKey, 'secret');
  assert.equal(saved.baseUrl, 'https://example.com/v1');
  const publicSettings = toPublicSettings(saved);
  assert.equal(publicSettings.apiKeySet, true);
  assert.equal(Object.hasOwn(publicSettings, 'apiKey'), false);
  const raw = JSON.parse(await fs.readFile(filePath, 'utf8'));
  assert.equal(raw.apiKeyStorage, 'safeStorage');
  assert.notEqual(raw.apiKey, 'secret');
});

test('saveSettings behoudt de bestaande sleutel bij een leeg veld', async (t) => {
  const filePath = await temporarySettingsPath(t);
  const storage = createSecureStorage();
  await saveSettings(filePath, storage, { apiKey: 'secret' });
  const saved = await saveSettings(filePath, storage, { baseUrl: 'https://example.com/v1' });
  assert.equal(saved.apiKey, 'secret');
});

test('saveSettings gebruikt een lokale fallback zonder secure storage', async (t) => {
  const filePath = await temporarySettingsPath(t);
  const storage = { isEncryptionAvailable: () => false };
  const saved = await saveSettings(filePath, storage, { apiKey: 'secret' });
  assert.equal(saved.apiKeyStorage, 'plaintext');
  const raw = JSON.parse(await fs.readFile(filePath, 'utf8'));
  assert.equal(raw.apiKey, 'secret');
  const loaded = await loadSettings(filePath, storage);
  assert.equal(loaded.apiKey, 'secret');
});

test('normalizeSettings weigert ongeldige protocollen', () => {
  assert.throws(() => normalizeSettings({ baseUrl: 'ftp://example.com' }), /http/);
});

test('saveSettings bewaart de Mistral provider en API-sleutel', async (t) => {
  const filePath = await temporarySettingsPath(t);
  const storage = createSecureStorage();
  const saved = await saveSettings(filePath, storage, {
    provider: 'mistral',
    baseUrl: 'https://api.mistral.ai/v1',
    textModel: 'mistral-small-latest',
    imageModel: 'mistral-small-latest',
    apiKey: 'mistral-secret'
  });
  assert.equal(saved.provider, 'mistral');
  assert.equal(saved.apiKey, 'mistral-secret');
  const publicSettings = toPublicSettings(saved);
  assert.equal(publicSettings.provider, 'mistral');
  assert.equal(publicSettings.apiKeySet, true);
  const loaded = await loadSettings(filePath, storage);
  assert.equal(loaded.apiKey, 'mistral-secret');
});
