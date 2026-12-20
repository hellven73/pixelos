const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("gxNative",Object.freeze({command:(action,value)=>ipcRenderer.invoke("gx:command",action,value),onState:callback=>ipcRenderer.on("gx:state",(_event,value)=>callback(value))}));
