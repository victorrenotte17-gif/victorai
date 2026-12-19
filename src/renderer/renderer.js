const byId = (id) => document.getElementById(id);

const elements = {
  scriptPrompt: byId('script-prompt'),
  generateScript: byId('generate-script'),
  copyScript: byId('copy-script'),
  scriptStatus: byId('script-status'),
  scriptOutput: byId('script-output'),
  imagePrompt: byId('image-prompt'),
  generateImage: byId('generate-image'),
  saveImage: byId('save-image'),
  imageStatus: byId('image-status'),
  imagePreview: byId('image-preview'),
  imageOutput: byId('image-output'),
  settingsForm: byId('settings-form'),
  provider: byId('provider'),
  baseUrl: byId('base-url'),
  apiKey: byId('api-key'),
  apiKeyHelp: byId('api-key-help'),
  apiKeyBadge: byId('api-key-badge'),
  textModel: byId('text-model'),
  imageModel: byId('image-model'),
  imageSize: byId('image-size'),
  settingsStatus: byId('settings-status')
};

const settingsSaveButton = elements.settingsForm.querySelector('button[type="submit"]');
let currentScript = '';
let currentImage = null;

function showStatus(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('error', isError);
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function setBusy(button, busy, busyText) {
  if (busy) {
    button.dataset.originalText = button.textContent;
    button.textContent = busyText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

function activateTab(tabName) {
  document.querySelectorAll('.tab-button').forEach((button) => {
    button.classList.toggle('active', button.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });
}

function updateApiKeyHelp(settings) {
  elements.apiKeyBadge.textContent = settings.apiKeySet ? 'API-sleutel actief' : 'API-sleutel nodig';
  elements.apiKeyBadge.classList.toggle('active', settings.apiKeySet);
  if (!settings.apiKeySet) {
    elements.apiKeyHelp.textContent = 'Nog geen API-sleutel opgeslagen.';
    elements.apiKeyHelp.classList.remove('warning');
    return;
  }
  const plaintext = settings.apiKeyStorage === 'plaintext';
  elements.apiKeyHelp.textContent = plaintext
    ? 'Sleutel lokaal opgeslagen zonder OS-versleuteling. Laat het veld leeg om hem te behouden.'
    : 'Sleutel veilig opgeslagen. Laat het veld leeg om hem te behouden.';
  elements.apiKeyHelp.classList.toggle('warning', plaintext);
}

async function loadSettings() {
  try {
    const settings = await window.nexaAI.getSettings();
    elements.provider.value = settings.provider || 'openai';
    elements.baseUrl.value = settings.baseUrl;
    elements.textModel.value = settings.textModel;
    elements.imageModel.value = settings.imageModel;
    elements.imageSize.value = settings.imageSize;
    elements.apiKey.value = '';
    updateApiKeyHelp(settings);
  } catch (error) {
    showStatus(elements.settingsStatus, errorMessage(error), true);
  }
}

document.querySelectorAll('.tab-button').forEach((button) => {
  button.addEventListener('click', () => activateTab(button.dataset.tab));
});

elements.apiKeyBadge.addEventListener('click', () => activateTab('settings'));

elements.provider.addEventListener('change', () => {
  if (elements.provider.value === 'mistral') {
    elements.baseUrl.value = 'https://api.mistral.ai/v1';
    elements.textModel.value = 'mistral-small-latest';
    elements.imageModel.value = 'mistral-small-latest';
  } else {
    elements.baseUrl.value = 'https://api.openai.com/v1';
    elements.textModel.value = 'gpt-4o-mini';
    elements.imageModel.value = 'gpt-image-1';
  }
});

elements.settingsForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setBusy(settingsSaveButton, true, 'Opslaan...');
  try {
    const settings = await window.nexaAI.saveSettings({
      provider: elements.provider.value,
      baseUrl: elements.baseUrl.value,
      textModel: elements.textModel.value,
      imageModel: elements.imageModel.value,
      imageSize: elements.imageSize.value,
      apiKey: elements.apiKey.value
    });
    elements.apiKey.value = '';
    updateApiKeyHelp(settings);
    showStatus(elements.settingsStatus, 'Instellingen opgeslagen.');
  } catch (error) {
    showStatus(elements.settingsStatus, errorMessage(error), true);
  } finally {
    setBusy(settingsSaveButton, false);
  }
});

elements.generateScript.addEventListener('click', async () => {
  const prompt = elements.scriptPrompt.value.trim();
  if (!prompt) {
    showStatus(elements.scriptStatus, 'Beschrijf eerst je script.', true);
    return;
  }
  setBusy(elements.generateScript, true, 'Genereren...');
  showStatus(elements.scriptStatus, 'Script wordt gegenereerd...');
  try {
    const script = await window.nexaAI.generateScript(prompt);
    currentScript = script;
    elements.scriptOutput.textContent = script;
    elements.scriptOutput.hidden = false;
    elements.copyScript.disabled = false;
    showStatus(elements.scriptStatus, 'Script gegenereerd.');
  } catch (error) {
    showStatus(elements.scriptStatus, errorMessage(error), true);
  } finally {
    setBusy(elements.generateScript, false);
  }
});

elements.copyScript.addEventListener('click', async () => {
  if (!currentScript) {
    return;
  }
  try {
    await window.nexaAI.copyText(currentScript);
    showStatus(elements.scriptStatus, 'Script gekopieerd.');
  } catch (error) {
    showStatus(elements.scriptStatus, errorMessage(error), true);
  }
});

elements.generateImage.addEventListener('click', async () => {
  const prompt = elements.imagePrompt.value.trim();
  if (!prompt) {
    showStatus(elements.imageStatus, 'Beschrijf eerst je afbeelding.', true);
    return;
  }
  setBusy(elements.generateImage, true, 'Genereren...');
  showStatus(elements.imageStatus, 'Afbeelding wordt gegenereerd...');
  try {
    const image = await window.nexaAI.generateImage(prompt, elements.imageSize.value);
    currentImage = image;
    elements.imageOutput.src = image.type === 'base64'
      ? `data:image/png;base64,${image.value}`
      : image.value;
    elements.imagePreview.hidden = false;
    elements.saveImage.disabled = false;
    showStatus(elements.imageStatus, 'Afbeelding gegenereerd.');
  } catch (error) {
    showStatus(elements.imageStatus, errorMessage(error), true);
  } finally {
    setBusy(elements.generateImage, false);
  }
});

elements.saveImage.addEventListener('click', async () => {
  if (!currentImage) {
    return;
  }
  try {
    const saved = await window.nexaAI.saveImage(currentImage);
    showStatus(elements.imageStatus, saved ? 'Afbeelding opgeslagen.' : 'Opslaan geannuleerd.');
  } catch (error) {
    showStatus(elements.imageStatus, errorMessage(error), true);
  }
});

loadSettings();
