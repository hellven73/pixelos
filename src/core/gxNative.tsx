import {useEffect,useRef} from "react";
export type NativeState={id:string;url:string;title:string;loading:boolean;back:boolean;forward:boolean;message:string};
type Bounds={x:number;y:number;width:number;height:number};
type NativeBridge={open?:(url:string)=>Promise<boolean>;sync?:(id:string,url:string,bounds:Bounds|null)=>Promise<boolean>;command?:(id:string,action:"back"|"forward"|"reload")=>Promise<boolean>;destroy?:(id:string)=>Promise<boolean>;subscribe?:(callback:(state:NativeState)=>void)=>()=>void};
declare global {interface Window{pixelGXDesktop?:NativeBridge}}
export const integratedGX=()=>Boolean(window.pixelGXDesktop?.sync&&window.pixelGXDesktop?.subscribe);
export function NativePage({id,url,state}:{id:string;url:string;state?:NativeState}){
  const ref=useRef<HTMLDivElement>(null);
  const initial=useRef(url);
  useEffect(()=>{
    const api=window.pixelGXDesktop;if(!api?.sync)return;
    let previous="",last=0,disposed=false;
    const sync=()=>{
      if(disposed)return;
      const el=ref.current,source=el?.getBoundingClientRect();
      let rect=source?{x:source.x,y:source.y,width:source.width,height:source.height,right:source.right,bottom:source.bottom}:undefined;
      if(rect){rect.x=Math.max(0,rect.x);rect.y=Math.max(0,rect.y);rect.right=Math.min(innerWidth,rect.right);rect.bottom=Math.min(innerHeight,rect.bottom);rect.width=rect.right-rect.x;rect.height=rect.bottom-rect.y;}
      const dock=document.querySelector(".dock-region");
      const d=dock?.getBoundingClientRect();
      if(rect&&d&&d.width>0&&d.height>0&&d.x<rect.right&&d.right>rect.x&&d.y<rect.bottom&&d.bottom>rect.y){
        if(dock?.classList.contains("position-left")){rect.x=Math.max(rect.x,d.right);rect.width=rect.right-rect.x;}
        else if(dock?.classList.contains("position-right")){rect.right=Math.min(rect.right,d.x);rect.width=rect.right-rect.x;}
        else{rect.bottom=Math.min(rect.bottom,d.y);rect.height=rect.bottom-rect.y;}
      }
      let bounds:Bounds|null=null;
      if(el&&rect&&document.visibilityState==="visible"&&el.closest('[data-gx-front="true"]')&&el.closest('[data-gx-native="true"]')&&rect.width>=32&&rect.height>=32&&rect.x>=0&&rect.y>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight){
        const r=rect;const points=[.04,.5,.96].flatMap(x=>[.04,.5,.96].map(y=>[r.x+r.width*x,r.y+r.height*y]));
        if(points.every(([x,y])=>el.contains(document.elementFromPoint(x,y))))bounds={x:rect.x,y:rect.y,width:rect.width,height:rect.height};
      }
      const key=JSON.stringify(bounds),now=performance.now();
      if(key!==previous||(bounds&&now-last>300)){previous=key;last=now;void api.sync?.(id,initial.current,bounds).catch(()=>{});}
    };
    const interval=window.setInterval(sync,60);sync();
    const hide=()=>{previous="";void api.sync?.(id,initial.current,null).catch(()=>{});};
    window.addEventListener("resize",hide);document.addEventListener("visibilitychange",sync);
    return()=>{disposed=true;clearInterval(interval);window.removeEventListener("resize",hide);document.removeEventListener("visibilitychange",sync);void api.destroy?.(id).catch(()=>{});};
  },[id]);
  return <div className="gx-native-surface" ref={ref} aria-label="Native website content"><div className="gx-native-placeholder"><span className="gx-native-indicator">PIXEL GX</span><p role="status">{state?.message|| (state?.loading?"Loading website…":"Native website view")}</p><small>{state?.url||url}</small>{state?.message&&<button className="gx-primary" onClick={()=>void window.pixelGXDesktop?.command?.(id,"reload")}>Retry</button>}</div></div>;
}
