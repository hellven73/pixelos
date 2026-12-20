import {useState} from "react";
import {RotateCw} from "lucide-react";
export default function PixelCalc(){
 const [revision,setRevision]=useState(0);
 return <div style={{display:"flex",flexDirection:"column",height:"100%",minHeight:0}}>
  <div className="app-toolbar"><strong>PixelCalc</strong><span className="spacer"/><button aria-label="Reload PixelCalc" title="Reload PixelCalc" onClick={()=>setRevision(n=>n+1)}><RotateCw size={16}/></button></div>
  <iframe key={revision} title="PixelCalc maths workspace" src="https://hellven73.github.io/pixelcalc/" style={{flex:1,width:"100%",minHeight:0,border:0,background:"#0b0911"}} sandbox="allow-scripts allow-same-origin allow-forms allow-downloads" allow="clipboard-write" referrerPolicy="strict-origin-when-cross-origin"/>
 </div>;
}
