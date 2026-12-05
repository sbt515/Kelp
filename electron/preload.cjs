const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('kelp', {
  load: () => ipcRenderer.invoke('kelp:load'),
  save: (data) => ipcRenderer.invoke('kelp:save', data),
})
