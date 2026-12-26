/// <reference types="vite/client" />
import template from "./index.html?raw";
import style from "./desktop.css?raw";
import icons from "./icons.js?raw";
import core from "./core.js?raw";
import files from "./files.js?raw";
import work from "./work.js?raw";
import media from "./media.js?raw";
import utilities from "./utilities.js?raw";
import desktop from "./desktop.js?raw";
import { apps } from "../core/registry";

// Keep styles and keyboard handlers inside the desktop, behind the existing workspace lock.
const scripts: Record<string,string> = {icons,core,files,work,media,utilities,desktop};
const catalog = JSON.stringify(apps.map(({id,name})=>({id,name}))).replaceAll("<","\\u003c");
const source = template
  .replace('<link rel="stylesheet" href="desktop.css" />', () =>
    '<style>'+style+'</style><script>const pixelCatalog='+catalog+';</script>')
  .replace(/<script src="(\w+)\.js"><\/script>/g, (_,key:string) =>
    '<script>'+scripts[key].replace(/<\/script/gi,"<\\/script")+'</script>');

export default function Desktop(){
  return <iframe title="PixelOS Desktop" srcDoc={source}
    style={{position:"fixed",inset:0,width:"100%",height:"100%",border:0,display:"block",background:"#02080b"}} />;
}
