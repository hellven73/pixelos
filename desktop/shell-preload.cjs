const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("pixelGXDesktop",Object.freeze({
  sync:(id,url,bounds)=>ipcRenderer.invoke("gx:v2:sync",id,url,bounds),
  command:(id,action)=>ipcRenderer.invoke("gx:v2:command",id,action),
  destroy:id=>ipcRenderer.invoke("gx:v2:destroy",id),
  subscribe:callback=>{const listener=(_event,state)=>callback(state);ipcRenderer.on("gx:v2:state",listener);return()=>ipcRenderer.removeListener("gx:v2:state",listener);}
}));
