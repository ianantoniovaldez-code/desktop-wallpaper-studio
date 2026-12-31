const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("wallpaperApp", {
  list: () => ipcRenderer.invoke("library:list"),
  importFiles: () => ipcRenderer.invoke("library:import"),
  apply: id => ipcRenderer.invoke("wallpaper:apply", id),
  stop: () => ipcRenderer.invoke("wallpaper:stop")
});
