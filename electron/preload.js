console.log('preload loaded')
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('windowControls', {
  minimize: () => ipcRenderer.send('window-minimize'),
  close: () => ipcRenderer.send('window-close')
  ,
  toggleCollapse: () => ipcRenderer.send('window-toggle-collapse'),
  onCollapse: (cb) => {
    // listen to collapse state change from main and call callback
    ipcRenderer.on('window-collapse-changed', (event, collapsed) => cb(collapsed))
  }
})

contextBridge.exposeInMainWorld('todoAPI', {
  load: () => ipcRenderer.invoke('todos-load'),
  save: (todos) => ipcRenderer.invoke('todos-save', todos)
})
