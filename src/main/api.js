const DEFAULT_TIMEOUT_MS = 60000;

function normalizeBaseUrl(baseUrl) {
  const value = String(baseUrl || '').trim().replace(/\/+$/, '');
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Ongeldige API-URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('De API-URL moet met http:// of https:// beginnen.');
  }
  return value;
}

async function parseResponse(response) {
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = data?.error?.message || data?.message || `HTTP ${response.status}`;
    throw new Error(`API-fout: ${message}`);
  }
  return data;
}

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return await parseResponse(response);
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('De API-request duurde te lang.');
    }
    if (error instanceof TypeError) {
      throw new Error('Kon de API niet bereiken. Controleer de URL en je netwerk.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function generateScript({ baseUrl, apiKey, model, prompt }) {
  if (!apiKey) {
    throw new Error('Voer eerst een API-sleutel in via Instellingen.');
  }
  const text = String(prompt || '').trim();
  if (!text) {
    throw new Error('Beschrijf eerst je script.');
  }
  const textModel = String(model || '').trim();
  if (!textModel) {
    throw new Error('Vul een tekstmodel in via Instellingen.');
  }
  const data = await fetchJson(`${normalizeBaseUrl(baseUrl)}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: textModel,
      messages: [
        {
          role: 'system',
          content: 'Je bent een hulpvolle programmeerassistent. Geef duidelijk gestructureerde code en korte uitleg.'
        },
        { role: 'user', content: text }
      ],
      temperature: 0.2
    })
  });
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('De API gaf geen script terug.');
  }
  return content;
}

async function generateImage({ baseUrl, apiKey, model, prompt, size }) {
  if (!apiKey) {
    throw new Error('Voer eerst een API-sleutel in via Instellingen.');
  }
  const text = String(prompt || '').trim();
  if (!text) {
    throw new Error('Beschrijf eerst je afbeelding.');
  }
  const imageModel = String(model || '').trim();
  if (!imageModel) {
    throw new Error('Vul een beeldmodel in via Instellingen.');
  }
  const body = { model: imageModel, prompt: text };
  if (size) {
    body.size = String(size);
  }
  const data = await fetchJson(`${normalizeBaseUrl(baseUrl)}/images/generations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const image = data?.data?.[0];
  if (image?.url) {
    return { type: 'url', value: image.url };
  }
  if (image?.b64_json) {
    return { type: 'base64', value: image.b64_json };
  }
  throw new Error('De API gaf geen afbeelding terug.');
}

async function imageToBuffer(image) {
  if (!image || typeof image.value !== 'string') {
    throw new Error('Ongeldige afbeelding.');
  }
  if (image.type === 'base64') {
    return Buffer.from(image.value, 'base64');
  }
  if (image.type !== 'url') {
    throw new Error('Ongeldige afbeelding.');
  }
  let url;
  try {
    url = new URL(image.value);
  } catch {
    throw new Error('Ongeldige afbeeldings-URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Ongeldige afbeeldings-URL.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Afbeelding downloaden mislukt: HTTP ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Het downloaden van de afbeelding duurde te lang.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  generateScript,
  generateImage,
  imageToBuffer,
  normalizeBaseUrl
};
