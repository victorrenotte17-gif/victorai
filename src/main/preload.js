const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('victorAI', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  generateScript: (prompt) => ipcRenderer.invoke('ai:generateScript', { prompt }),
  generateImage: (prompt, size) => ipcRenderer.invoke('ai:generateImage', { prompt, size }),
  copyText: (text) => ipcRenderer.invoke('clipboard:write', text),
  saveImage: (image) => ipcRenderer.invoke('image:save', image)
});
