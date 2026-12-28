const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vault', {
  load: () => ipcRenderer.invoke('vault:load'),
  save: (dir, json) => ipcRenderer.send('vault:save', dir, json),
  saveSync: (dir, json) => ipcRenderer.sendSync('vault:saveSync', dir, json),
  saveNow: (dir, json) => ipcRenderer.invoke('vault:saveNow', dir, json),
  draw: (dir, what, ...args) => ipcRenderer.invoke('vault:draw', dir, what, ...args), // drawing files: { value } or { error }
  asset: (dir, id, dataUrl) => ipcRenderer.invoke('vault:asset', dir, id, dataUrl),
});
contextBridge.exposeInMainWorld('desk', {
  call: (name, ...args) => ipcRenderer.invoke('app:' + name, ...args),
  ready: () => ipcRenderer.send('page:ready'),
  // The app asks before it leaves a board; the page answers once its work is on disk.
  onLeave: (fn) => ipcRenderer.on('page:leave', (e, id) => fn((how) => ipcRenderer.send('page:left', id, how))),
  onStay: (fn) => ipcRenderer.on('page:stay', () => fn()),
  onFullscreen: (fn) => ipcRenderer.on('fullscreen', (e, on) => fn(on)),
  onUi: (fn) => ipcRenderer.on('ui', (e, what) => fn(what)),
});
