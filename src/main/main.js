const { app, BrowserWindow, ipcMain, safeStorage, dialog, clipboard } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { generateScript, generateImage, imageToBuffer } = require('./api');
const { loadSettings, saveSettings, toPublicSettings } = require('./settings');

app.setName('NexaAI');

function settingsPath() {
  return path.join(app.getPath('appData'), 'victorai', 'settings.json');
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 900,
    minHeight: 650,
    title: 'NexaAI',
    backgroundColor: '#09090b',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  window.once('ready-to-show', () => window.show());
  window.loadFile(path.join(__dirname, '../renderer/index.html'));
  return window;
}

app.whenReady().then(() => {
  ipcMain.handle('settings:get', async () => {
    return toPublicSettings(await loadSettings(settingsPath(), safeStorage));
  });

  ipcMain.handle('settings:save', async (event, input) => {
    const settings = await saveSettings(settingsPath(), safeStorage, input);
    return toPublicSettings(settings);
  });

  ipcMain.handle('ai:generateScript', async (event, input) => {
    const settings = await loadSettings(settingsPath(), safeStorage);
    return generateScript({
      baseUrl: settings.baseUrl,
      apiKey: settings.apiKey,
      model: settings.textModel,
      prompt: input?.prompt
    });
  });

  ipcMain.handle('ai:generateImage', async (event, input) => {
    const settings = await loadSettings(settingsPath(), safeStorage);
    return generateImage({
      baseUrl: settings.baseUrl,
      apiKey: settings.apiKey,
      model: settings.imageModel,
      prompt: input?.prompt,
      size: input?.size || settings.imageSize,
      provider: settings.provider
    });
  });

  ipcMain.handle('clipboard:write', async (event, text) => {
    clipboard.writeText(String(text || ''));
  });

  ipcMain.handle('image:save', async (event, image) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showSaveDialog(window, {
      defaultPath: path.join(app.getPath('downloads'), `nexaai-${Date.now()}.png`),
      filters: [{ name: 'PNG-afbeelding', extensions: ['png'] }]
    });
    if (result.canceled || !result.filePath) {
      return false;
    }
    const buffer = await imageToBuffer(image);
    await fs.writeFile(result.filePath, buffer);
    return true;
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
