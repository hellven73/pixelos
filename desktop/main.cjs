const { app, BrowserWindow, WebContentsView, ipcMain, session } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { SHELL_URL, isShell, publicHttps } = require("./policy.cjs");
app.enableSandbox();
const preferences = { sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, allowRunningInsecureContent: false, webviewTag: false };
const chromePath = path.join(__dirname, "chrome.html");
const chromeURL = pathToFileURL(chromePath).href;
let shellWindow, viewer, page, pendingURL, loadMessage = "";
function restrictPermissions(s) {
  s.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  s.setPermissionCheckHandler(() => false);
  s.on("will-download", event => event.preventDefault());
}
function protectLocal(contents, allowed) {
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event, url) => { if (!allowed(event.url || url)) event.preventDefault(); });
  contents.on("will-redirect", (event, url) => { if (!allowed(event.url || url)) event.preventDefault(); });
}
function fromMainFrame(event, win, allowed) {
  return win && !win.isDestroyed() && event.sender === win.webContents &&
    event.senderFrame === win.webContents.mainFrame && allowed(event.senderFrame.url);
}
function report(message) {
  if (typeof message === "string") loadMessage = message;
  if (!viewer || viewer.isDestroyed() || !page || page.webContents.isDestroyed()) return;
  const wc = page.webContents;
  viewer.webContents.send("gx:state", { url: publicHttps(wc.getURL()) || pendingURL || "", title: wc.getTitle(), loading: wc.isLoading(), back: wc.navigationHistory.canGoBack(), forward: wc.navigationHistory.canGoForward(), message:loadMessage });
}
function navigate(value) {
  const url = publicHttps(value);
  if (!url || !page || page.webContents.isDestroyed()) return false;
  pendingURL = url; loadMessage = "";
  page.webContents.loadURL(url).catch(() => {});
  report();
  return true;
}
function openViewer(url) {
  if (!publicHttps(url)) return false;
  if (viewer && !viewer.isDestroyed()) { viewer.show(); viewer.focus(); return navigate(url); }
  viewer = new BrowserWindow({ width: 1200, height: 820, minWidth: 640, minHeight: 440, title: "Pixel GX · Desktop", backgroundColor: "#0b0910", autoHideMenuBar: true,
    webPreferences: { ...preferences, preload: path.join(__dirname, "chrome-preload.cjs"), partition: "pixel-gx-chrome" } });
  const win = viewer;
  protectLocal(win.webContents, u => u === chromeURL);
  const remote = new WebContentsView({ webPreferences: { ...preferences, partition: "persist:pixel-gx-web" } });
  page = remote;
  win.contentView.addChildView(remote);
  const resize = () => { const [width,height] = win.getContentSize(); remote.setBounds({ x:0,y:104,width,height:Math.max(0,height-104) }); };
  win.on("resize", resize); resize();
  const wc = remote.webContents;
  // Native top-level browsing uses Chromium's regular network stack. No proxy, interception or certificate exceptions.
  wc.on("will-navigate", (event, next) => { if (!publicHttps(event.url || next)) { event.preventDefault(); report("Unsupported or non-HTTPS address."); } });
  wc.on("will-redirect", (event, next, _same, mainFrame) => { if ((event.isMainFrame ?? mainFrame) && !publicHttps(event.url || next)) { event.preventDefault(); report("Redirect blocked."); } });
  wc.setWindowOpenHandler(() => ({ action:"deny" }));
  wc.on("did-start-loading", () => { loadMessage = ""; report(); });
  for (const event of ["did-navigate","did-navigate-in-page","did-stop-loading","page-title-updated"]) wc.on(event, () => report());
  wc.on("did-fail-load", (_event, code, _description, _url, mainFrame) => {
    if (mainFrame && code !== -3) { report("This page could not load. Network, device and website restrictions still apply."); }
  });
  wc.on("render-process-gone", () => report("The page stopped responding. Reload to try again."));
  win.on("closed", () => { if (!wc.isDestroyed()) wc.close(); if (viewer === win) { viewer = undefined; page = undefined; } });
  win.webContents.on("did-finish-load", () => report());
  void win.loadFile(chromePath);
  return navigate(url);
}
function createShell() {
  shellWindow = new BrowserWindow({width:1440,height:900,minWidth:640,minHeight:480,title:"PixelOS Desktop",backgroundColor:"#15111f",autoHideMenuBar:true,
    webPreferences:{...preferences,preload:path.join(__dirname,"shell-preload.cjs"),partition:"persist:pixel-os-shell"}});
  protectLocal(shellWindow.webContents, isShell);
  shellWindow.webContents.on("did-fail-load", (_e,code,_description,_url,mainFrame) => {
    if (mainFrame && code !== -3 && shellWindow && !shellWindow.isDestroyed()) void shellWindow.loadFile(path.join(__dirname,"offline.html")).catch(()=>{});
  });
  shellWindow.on("closed",()=>{shellWindow=undefined;if(viewer&&!viewer.isDestroyed())viewer.close();});
  void shellWindow.loadURL(SHELL_URL).catch(()=>{});
}
app.whenReady().then(() => {
  for (const partition of ["persist:pixel-gx-web","persist:pixel-os-shell","pixel-gx-chrome"]) restrictPermissions(session.fromPartition(partition));
  ipcMain.handle("gx:open", (event, url) => fromMainFrame(event,shellWindow,isShell) && openViewer(url));
  ipcMain.handle("gx:command", (event, action, value) => {
    if (!fromMainFrame(event,viewer,u=>u===chromeURL) || !page || page.webContents.isDestroyed()) return false;
    const wc=page.webContents;
    if(action==="go")return navigate(value);
    if(action==="back"&&wc.navigationHistory.canGoBack())wc.navigationHistory.goBack();
    else if(action==="forward"&&wc.navigationHistory.canGoForward())wc.navigationHistory.goForward();
    else if(action==="reload")wc.reload();
    else return false;
    return true;
  });
  createShell();
  app.on("activate",()=>{if(!shellWindow)createShell();});
});
app.on("window-all-closed",()=>app.quit());
