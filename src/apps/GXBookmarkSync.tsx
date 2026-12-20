import {useState} from "react";
import {pixelID} from "../core/pixelid";
import {useOS} from "../core/store";
import {mergeGXBookmarks,validGXBookmarks,withGXBookmarks} from "../core/gxBookmarks";
export default function GXBookmarkSync(){
  const [busy,setBusy]=useState(false),[status,setStatus]=useState("");
  async function transfer(direction:"merge"|"save"){
    if(busy)return;
    if(direction==="save"&&!confirm("Replace the bookmark list in your existing private PixelID backup with the bookmarks on this device? Other backup data is unchanged."))return;
    setBusy(true);setStatus("");
    try{
      const auth=await pixelID.auth.getUser();if(auth.error||!auth.data.user)throw Error("Sign in to PixelID to transfer bookmarks.");
      const id=auth.data.user.id;
      const assurance=await pixelID.auth.mfa.getAuthenticatorAssuranceLevel();
      if(assurance.error||assurance.data.nextLevel==="aal2"&&assurance.data.currentLevel!=="aal2")throw Error("Complete PixelID verification first.");
      const row=await pixelID.from("pixelos_workspaces").select("payload,updated_at").eq("user_id",id).maybeSingle();
      if(row.error)throw row.error;
      if(!row.data)throw Error("Create a private workspace backup in PixelID first.");
      const verify=await pixelID.auth.getUser();if(verify.error||verify.data.user?.id!==id)throw Error("Your session changed. Try again.");
      const payload=withGXBookmarks(row.data.payload,(row.data.payload as {bookmarks?:unknown}).bookmarks);
      if(direction==="merge"){
        useOS.setState(st=>({bookmarks:[...new Set([...st.bookmarks,...mergeGXBookmarks(st.bookmarks,payload.bookmarks)])]}));
        setStatus("Cloud bookmarks merged on this device.");
      }else{
        const updated=withGXBookmarks(row.data.payload,validGXBookmarks(useOS.getState().bookmarks));
        if(new Blob([JSON.stringify(updated)]).size>8*1024*1024)throw Error("Private backup exceeds 8 MB.");
        const res=await pixelID.from("pixelos_workspaces").update({payload:updated,updated_at:new Date().toISOString()}).eq("user_id",id).eq("updated_at",row.data.updated_at).select("updated_at").maybeSingle();
        if(res.error)throw res.error;if(!res.data)throw Error("The cloud backup changed. Try again.");
        setStatus("Bookmark list saved. Other cloud data was preserved.");
      }
    }catch(e){setStatus(e instanceof Error?e.message:e&&typeof e==="object"&&"message" in e?String(e.message):"Bookmark transfer failed.");}
    finally{setBusy(false);}
  }
  return <section className="gx-sync"><h3>PixelID bookmarks</h3><small>Manually transfer bookmarks between devices using your existing private backup. No browsing history is uploaded.</small><button className="gx-primary" disabled={busy} onClick={()=>void transfer("merge")}>Merge cloud bookmarks</button><button disabled={busy} onClick={()=>void transfer("save")}>Save bookmarks to cloud</button><button disabled={busy} onClick={()=>useOS.getState().open("pixelid")}>Open PixelID</button>{status&&<p role="status">{status}</p>}</section>;
}
