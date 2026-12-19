const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_SETTINGS = Object.freeze({
  provider: 'openai',
  baseUrl: 'https://api.openai.com/v1',
  textModel: 'gpt-4o-mini',
  imageModel: 'gpt-image-1',
  imageSize: '1024x1024'
});

function cleanString(value, fallback = '') {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed || fallback;
}

function normalizeProvider(value) {
  const provider = cleanString(value, DEFAULT_SETTINGS.provider);
  return ['openai', 'mistral'].includes(provider) ? provider : DEFAULT_SETTINGS.provider;
}

function normalizeBaseUrl(value) {
  const baseUrl = cleanString(value, DEFAULT_SETTINGS.baseUrl).replace(/\/+$/, '');
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error('Ongeldige API-URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('De API-URL moet met http:// of https:// beginnen.');
  }
  return baseUrl;
}

function normalizeSettings(input = {}) {
  return {
    provider: normalizeProvider(input.provider),
    baseUrl: normalizeBaseUrl(input.baseUrl),
    textModel: cleanString(input.textModel, DEFAULT_SETTINGS.textModel),
    imageModel: cleanString(input.imageModel, DEFAULT_SETTINGS.imageModel),
    imageSize: cleanString(input.imageSize, DEFAULT_SETTINGS.imageSize)
  };
}

function normalizeApiKey(value) {
  return typeof value === 'string' ? value.trim() : '';
}

async function readRawSettings(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch {
    return {};
  }
}

async function loadSettings(filePath, secureStorage) {
  const data = await readRawSettings(filePath);
  const settings = normalizeSettings(data);
  let apiKey = '';
  let apiKeyStorage = null;
  if (data.apiKey && data.apiKeyStorage === 'safeStorage' && secureStorage?.isEncryptionAvailable()) {
    try {
      apiKey = secureStorage.decryptString(Buffer.from(data.apiKey, 'base64')).toString('utf8');
      apiKeyStorage = 'safeStorage';
    } catch {
      apiKey = '';
    }
  } else if (data.apiKey && data.apiKeyStorage === 'plaintext') {
    apiKey = data.apiKey;
    apiKeyStorage = 'plaintext';
  }
  return { ...settings, apiKey, apiKeyStorage };
}

async function saveSettings(filePath, secureStorage, input = {}) {
  const existing = await readRawSettings(filePath);
  const current = await loadSettings(filePath, secureStorage);
  const normalized = normalizeSettings(input);
  const newApiKey = normalizeApiKey(input.apiKey);
  let apiKey = current.apiKey;
  let apiKeyStorage = current.apiKeyStorage;
  if (newApiKey) {
    if (secureStorage?.isEncryptionAvailable()) {
      apiKey = secureStorage.encryptString(newApiKey).toString('base64');
      apiKeyStorage = 'safeStorage';
    } else {
      apiKey = newApiKey;
      apiKeyStorage = 'plaintext';
    }
  } else if (existing.apiKey && existing.apiKeyStorage) {
    apiKey = existing.apiKey;
    apiKeyStorage = existing.apiKeyStorage;
  } else {
    apiKey = '';
    apiKeyStorage = null;
  }
  const data = { ...normalized, apiKey, apiKeyStorage };
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), { mode: 0o600 });
  if (apiKeyStorage === 'plaintext' && process.platform !== 'win32') {
    await fs.chmod(filePath, 0o600);
  }
  return loadSettings(filePath, secureStorage);
}

function toPublicSettings(settings) {
  return {
    provider: settings.provider,
    baseUrl: settings.baseUrl,
    textModel: settings.textModel,
    imageModel: settings.imageModel,
    imageSize: settings.imageSize,
    apiKeySet: Boolean(settings.apiKey),
    apiKeyStorage: settings.apiKeyStorage
  };
}

module.exports = {
  DEFAULT_SETTINGS,
  normalizeSettings,
  loadSettings,
  saveSettings,
  toPublicSettings
};
