const {app,BrowserWindow,WebContentsView,ipcMain,session,nativeImage}=require("electron");
const path=require("node:path");
const {SHELL_URL,isShell,publicHttps}=require("./policy.cjs");
const {viewId,viewBounds}=require("./view-policy.cjs");
app.enableSandbox();
const preferences={sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false};
let shellWindow;
const pages=new Map();
function restrictPermissions(s){s.setPermissionRequestHandler((_c,_p,cb)=>cb(false));s.setPermissionCheckHandler(()=>false);s.on("will-download",e=>e.preventDefault());}
function trusted(e){return shellWindow&&!shellWindow.isDestroyed()&&e.sender===shellWindow.webContents&&e.senderFrame===shellWindow.webContents.mainFrame&&isShell(e.senderFrame.url);}
function detach(p){if(p.attached&&shellWindow&&!shellWindow.isDestroyed()){shellWindow.contentView.removeChildView(p.view);p.attached=false;}}
function destroy(id){const p=pages.get(id);if(!p)return;detach(p);pages.delete(id);if(!p.view.webContents.isDestroyed())p.view.webContents.close();}
function hideAll(){for(const p of pages.values()){detach(p);p.bounds=null;}}
function clearAll(){for(const id of [...pages.keys()])destroy(id);}
function report(p){if(!shellWindow||shellWindow.isDestroyed()||p.view.webContents.isDestroyed())return;const wc=p.view.webContents;
  shellWindow.webContents.send("gx:v2:state",{id:p.id,url:publicHttps(wc.getURL())||p.url,title:wc.getTitle().slice(0,160),loading:wc.isLoading(),back:wc.navigationHistory.canGoBack(),forward:wc.navigationHistory.canGoForward(),message:p.message});
}
function show(p){if(!shellWindow||shellWindow.isDestroyed()||shellWindow.isMinimized()||!p.bounds||p.message||p.view.webContents.isDestroyed()){detach(p);return;}
  p.view.setBounds(p.bounds);if(!p.attached){shellWindow.contentView.addChildView(p.view);p.attached=true;}
}
function makePage(id,url){
  if(pages.size>=32)return null;
  const view=new WebContentsView({webPreferences:{...preferences,partition:"persist:pixel-gx-web"}});
  const p={id,url,view,attached:false,bounds:null,touched:Date.now(),message:""};pages.set(id,p);
  const wc=view.webContents;
  wc.setWindowOpenHandler(()=>({action:"deny"}));
  wc.on("will-navigate",(event,next)=>{if(!publicHttps(event.url||next)){event.preventDefault();p.message="Unsupported or non-HTTPS address.";detach(p);report(p);}});
  wc.on("will-redirect",(event,next,_same,mainFrame)=>{if((event.isMainFrame??mainFrame)&&!publicHttps(event.url||next)){event.preventDefault();p.message="Redirect blocked.";detach(p);report(p);}});
  wc.on("did-start-loading",()=>{p.message="";report(p);show(p);});
  for(const event of ["did-navigate","did-navigate-in-page","did-stop-loading","page-title-updated"])wc.on(event,()=>report(p));
  wc.on("did-fail-load",(_event,code,_description,_url,mainFrame)=>{if(mainFrame&&code!==-3){p.message="Page unavailable. Network, device and website restrictions still apply.";detach(p);report(p);}});
  wc.on("render-process-gone",()=>{p.message="The page stopped responding. Reload to try again.";detach(p);report(p);});
  wc.loadURL(url).catch(()=>{});return p;
}
function sync(id,raw,bounds){
  if(!viewId(id))return false;
  let p=pages.get(id);
  if(bounds===null){if(p){detach(p);p.bounds=null;}return true;}
  const url=publicHttps(raw);if(!url)return false;
  const [w,h]=shellWindow.getContentSize(),rect=viewBounds(bounds,w,h,shellWindow.webContents.getZoomFactor());
  if(!rect){if(p){detach(p);p.bounds=null;}return false;}
  if(!p){p=makePage(id,url);if(!p)return false;}
  p.touched=Date.now();p.bounds=rect;show(p);return true;
}
function command(id,action){if(!viewId(id))return false;const p=pages.get(id);if(!p||p.view.webContents.isDestroyed())return false;const wc=p.view.webContents;
  if(action==="back"&&wc.navigationHistory.canGoBack())wc.navigationHistory.goBack();
  else if(action==="forward"&&wc.navigationHistory.canGoForward())wc.navigationHistory.goForward();
  else if(action==="reload"){p.message="";wc.reload();show(p);}
  else return false;return true;
}
function createShell(){
  const icon=path.join(__dirname,"pixelos.png");
  shellWindow=new BrowserWindow({width:1440,height:900,minWidth:640,minHeight:480,title:"PixelOS Desktop",backgroundColor:"#15111f",autoHideMenuBar:true,icon,
    webPreferences:{...preferences,preload:path.join(__dirname,"shell-preload.cjs"),partition:"persist:pixel-os-shell"}});
  if(process.platform==="darwin"&&app.dock){const img=nativeImage.createFromPath(icon);if(!img.isEmpty())app.dock.setIcon(img);}
  const wc=shellWindow.webContents;
  wc.setWindowOpenHandler(()=>({action:"deny"}));
  for(const event of ["will-navigate","will-redirect"])wc.on(event,(e,url)=>{if(!isShell(e.url||url))e.preventDefault();});
  wc.on("did-start-navigation",(_e,_url,_same,mainFrame)=>{if(mainFrame)clearAll();});
  wc.on("render-process-gone",clearAll);
  wc.on("did-fail-load",(_e,code,_d,_u,mainFrame)=>{if(mainFrame&&code!==-3&&shellWindow&&!shellWindow.isDestroyed()){clearAll();void shellWindow.loadFile(path.join(__dirname,"offline.html")).catch(()=>{});}});
  shellWindow.on("resize",hideAll);shellWindow.on("minimize",hideAll);shellWindow.on("close",clearAll);
  shellWindow.on("closed",()=>{shellWindow=undefined;});
  void shellWindow.loadURL(SHELL_URL).catch(()=>{});
}
app.whenReady().then(()=>{
  for(const partition of ["persist:pixel-gx-web","persist:pixel-os-shell"])restrictPermissions(session.fromPartition(partition));
  ipcMain.handle("gx:v2:sync",(e,id,url,bounds)=>!!trusted(e)&&sync(id,url,bounds));
  ipcMain.handle("gx:v2:command",(e,id,action)=>!!trusted(e)&&command(id,action));
  ipcMain.handle("gx:v2:destroy",(e,id)=>{if(!trusted(e)||!viewId(id))return false;destroy(id);return true;});
  setInterval(()=>{for(const p of pages.values())if(p.attached&&Date.now()-p.touched>800){detach(p);p.bounds=null;}},250).unref();
  createShell();app.on("activate",()=>{if(!shellWindow)createShell();});
});
app.on("window-all-closed",()=>app.quit());
