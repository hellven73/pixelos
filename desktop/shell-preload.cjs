const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("pixelGXDesktop", Object.freeze({open: url => ipcRenderer.invoke("gx:open",url)}));
