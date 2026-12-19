const test = require('node:test');
const assert = require('node:assert/strict');
const { generateScript, generateImage, imageToBuffer } = require('../src/main/api');

function useFetch(t, implementation) {
  const original = global.fetch;
  global.fetch = implementation;
  t.after(() => {
    global.fetch = original;
  });
}

test('generateScript gebruikt chat completions en retourneert content', async (t) => {
  let request;
  useFetch(t, async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'console.log("hello");' } }] })
    };
  });
  const result = await generateScript({
    baseUrl: 'https://example.com/v1/',
    apiKey: 'test-key',
    model: 'test-text-model',
    prompt: 'Maak een hello world script'
  });
  assert.equal(result, 'console.log("hello");');
  assert.equal(request.url, 'https://example.com/v1/chat/completions');
  assert.equal(request.options.headers.Authorization, 'Bearer test-key');
  const body = JSON.parse(request.options.body);
  assert.equal(body.model, 'test-text-model');
  assert.equal(body.messages.at(-1).content, 'Maak een hello world script');
});

test('generateImage retourneert een URL en stuurt het formaat mee', async (t) => {
  let request;
  useFetch(t, async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => ({ data: [{ url: 'https://example.com/image.png' }] })
    };
  });
  const result = await generateImage({
    baseUrl: 'https://example.com/v1',
    apiKey: 'test-key',
    model: 'test-image-model',
    prompt: 'Een kat',
    size: '1024x1024'
  });
  assert.deepEqual(result, { type: 'url', value: 'https://example.com/image.png' });
  assert.equal(request.url, 'https://example.com/v1/images/generations');
  assert.equal(JSON.parse(request.options.body).size, '1024x1024');
});

test('generateImage ondersteunt base64-antwoorden', async (t) => {
  useFetch(t, async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: [{ b64_json: 'aW1hZ2U=' }] })
  }));
  const result = await generateImage({
    baseUrl: 'https://example.com/v1',
    apiKey: 'test-key',
    model: 'test-image-model',
    prompt: 'Een boom'
  });
  assert.deepEqual(result, { type: 'base64', value: 'aW1hZ2U=' });
});

test('generateScript toont API-fouten', async (t) => {
  useFetch(t, async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: { message: 'Invalid key' } })
  }));
  await assert.rejects(
    () => generateScript({
      baseUrl: 'https://example.com/v1',
      apiKey: 'test-key',
      model: 'test-text-model',
      prompt: 'Hello'
    }),
    /API-fout: Invalid key/
  );
});

test('generateScript vereist een API-sleutel en prompt', async () => {
  await assert.rejects(
    () => generateScript({ baseUrl: 'https://example.com/v1', apiKey: '', model: 'model', prompt: 'Hello' }),
    /API-sleutel/
  );
  await assert.rejects(
    () => generateScript({ baseUrl: 'https://example.com/v1', apiKey: 'key', model: 'model', prompt: ' ' }),
    /Beschrijf/
  );
});

test('imageToBuffer converteert base64', async () => {
  const buffer = await imageToBuffer({
    type: 'base64',
    value: Buffer.from('png-data').toString('base64')
  });
  assert.equal(buffer.toString(), 'png-data');
});

test('generateImage gebruikt de Mistral image_generation tool', async (t) => {
  let request;
  useFetch(t, async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [
          {
            messages: [
              {
                content: [
                  { type: 'image_url', image_url: 'https://files.mistral.ai/generated/image.png' },
                  { type: 'text', text: 'Hier is je afbeelding.' }
                ]
              }
            ]
          }
        ]
      })
    };
  });
  const result = await generateImage({
    baseUrl: 'https://api.mistral.ai/v1',
    apiKey: 'mistral-key',
    model: 'mistral-small-latest',
    prompt: 'Een zonsondergang',
    provider: 'mistral'
  });
  assert.deepEqual(result, { type: 'url', value: 'https://files.mistral.ai/generated/image.png' });
  assert.equal(request.url, 'https://api.mistral.ai/v1/chat/completions');
  const body = JSON.parse(request.options.body);
  assert.equal(body.tools[0].type, 'image_generation');
});
