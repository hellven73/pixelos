import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, CircleHelp, Copy, Inbox, LockKeyhole, LogOut, MessageCircle, MessagesSquare, Plus, RefreshCw, Search, Send, ShieldCheck, Users, UserPlus, X, Flag, Ban } from "lucide-react";
import { pixelID } from "../core/pixelid";
import { useOS } from "../core/store";
import "./chat.css";

type Room = {id:string; title:string; owner:boolean; count:number};
type Invitation = {id:string; room:string; sender:string; senderId:string};
type Message = {id:string; body:string; created_at:string; sender_id:string; sender:string; mine:boolean};
type Snapshot = {code:string; rooms:Room[]; invites:Invitation[]; messages:Message[]};
const empty: Snapshot = {code:"",rooms:[],invites:[],messages:[]};
type Panel = "create"|"invite"|"contact"|"inbox"|"details"|null;
async function chatAction<T>(operation:string,payload:Record<string,string>={}):Promise<T> {
  const {data,error}=await pixelID.rpc("pixelchat_action",{operation,payload});
  if(error) throw Error(error.code==="PGRST202" ? "PixelChat messaging is not connected yet. The database setup is still pending." : error.message);
  return data as T;
}
const initials=(s:string)=>s.trim().split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase() || "P";
const time=(s:string)=>new Date(s).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
const date=(s:string)=>new Date(s).toLocaleDateString("en-AU",{day:"numeric",month:"long",year:"numeric"});
function Avatar({name,small=false}:{name:string;small?:boolean}) {const hue=Array.from(name).reduce((n,c)=>n+c.charCodeAt(0),0)%360;return <span className={"pc-avatar"+(small?" pc-avatar-small":"")} style={{"--pc-hue":hue} as React.CSSProperties}>{initials(name)}</span>;}
export default function PixelChat(){
  const openOS=useOS(s=>s.open);
  const [account,setAccount]=useState<"loading"|"signed-out"|"signed-in">("loading");
  const [accountId,setAccountId]=useState("");
  const [userName,setUserName]=useState("PixelID");
  const [data,setData]=useState<Snapshot>(empty);
  const [roomId,setRoomId]=useState("");
  const [panel,setPanel]=useState<Panel>(null);
  const [value,setValue]=useState("");
  const [draft,setDraft]=useState("");
  const [roomSearch,setRoomSearch]=useState("");
  const [query,setQuery]=useState("");
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  const [connected,setConnected]=useState(false);
  const [mobileChat,setMobileChat]=useState(false);
  const [messageAction,setMessageAction]=useState<Message|null>(null);
  const [reportReason,setReportReason]=useState("");
  const selectedRef=useRef("");
  const accountRef=useRef("");
  const requestRef=useRef(0);
  const scroll=useRef<HTMLDivElement>(null);
  const scrollBottom=useRef(true);
  const room=data.rooms.find(r=>r.id===roomId);
  const messages=room?data.messages:[];
  const filtered=messages.filter(m=>!query||m.body.toLowerCase().includes(query.toLowerCase())||m.sender.toLowerCase().includes(query.toLowerCase()));
  const selectRoom=(id:string)=>{selectedRef.current=id;setRoomId(id);setData(d=>({...d,messages:[]}));setDraft("");setQuery("");setMobileChat(true);setPanel(null);setMessageAction(null);scrollBottom.current=true;};
  const refresh=useCallback(async(silent=false)=>{
    const id=selectedRef.current, req=++requestRef.current;
    try {
      const next=await chatAction<Snapshot>("snapshot",{room:id});
      if(req!==requestRef.current||id!==selectedRef.current)return;
      setData(next);setConnected(true);
      if(id&&!next.rooms.some(r=>r.id===id)){selectedRef.current="";setRoomId("");setMobileChat(false);}
      if(!silent)setStatus("");
    } catch(e) {if(req===requestRef.current){setConnected(false);if(!silent)setStatus(e instanceof Error?e.message:"Couldn't connect to PixelChat.");}}
  },[]);
  useEffect(()=>{
    let active=true;
    const update=async()=>{
      const {data}=await pixelID.auth.getUser();
      if(!active)return;
      if(!data.user){accountRef.current="";setAccountId("");setAccount("signed-out");setData(empty);selectedRef.current="";setRoomId("");setPanel(null);setMobileChat(false);requestRef.current++;return;}
      if(accountRef.current!==data.user.id){accountRef.current=data.user.id;requestRef.current++;setData(empty);selectedRef.current="";setRoomId("");setPanel(null);setMobileChat(false);setConnected(false);setDraft("");setMessageAction(null);setStatus("");setAccountId(data.user.id);}
      setAccount("signed-in");
      const profile=await pixelID.from("pixelid_profiles").select("display_name").eq("id",data.user.id).maybeSingle();
      if(active&&accountRef.current===data.user.id)setUserName(profile.data?.display_name||"PixelID member");
    };
    void update();
    const sub=pixelID.auth.onAuthStateChange(()=>{setTimeout(()=>{if(active)void update()},0)});
    return()=>{active=false;sub.data.subscription.unsubscribe();requestRef.current++};
  },[]);
  useEffect(()=>{
    if(account!=="signed-in")return;
    void refresh();
    const timer=setInterval(()=>{if(document.visibilityState==="visible")void refresh(true)},3000);
    return()=>{clearInterval(timer);requestRef.current++};
  },[account,accountId,roomId,refresh]);
  useEffect(()=>{if(scrollBottom.current&&scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight},[messages.length,roomId]);
  const run=async(operation:string,payload:Record<string,string>,success?:string)=>{
    if(busy)return false;const senderAccount=accountRef.current;setBusy(true);setStatus("");
    try{
      const result=await chatAction<{room?:string}>(operation,payload);
      if(senderAccount!==accountRef.current)return false;
      if(result?.room)selectRoom(result.room);
      if(operation==="leave"){selectRoom("");setMobileChat(false);}
      if(operation==="send"){setDraft("");scrollBottom.current=true;}
      if(operation==="create"||operation==="invite"){setPanel(null);setValue("");}
      if(operation==="report"||operation==="block"){setMessageAction(null);setReportReason("");}
      await refresh(true);
      if(success)setStatus(success);
      return true;
    }catch(e){if(senderAccount===accountRef.current)setStatus(e instanceof Error?e.message:"Something went wrong.");return false;}
    finally{setBusy(false);}
  };
  function show(p:Panel){setPanel(p);setValue("");setStatus("");}
  async function submit(e:FormEvent){e.preventDefault();if(panel==="create")await run("create",{title:value.trim()});else if(panel==="invite"&&room)await run("invite",{room:room.id,code:value.trim()},"Invitation sent. They must accept before joining.");}
  function send(){if(room&&draft.trim()&&!busy)void run("send",{room:room.id,body:draft.trim()});}
  const copyCode=async()=>{try{await navigator.clipboard.writeText(data.code);setStatus("Invitation code copied.");}catch{setStatus("Select and copy the invitation code.");}};
  if(account==="loading")return <div className="pc-gate"><MessagesSquare size={38}/><h2>Opening PixelChat…</h2></div>;
  if(account==="signed-out")return <section className="pc-gate"><div className="pc-gate-art"><MessagesSquare size={50}/><span className="pc-orbit pc-orbit-one"/><span className="pc-orbit pc-orbit-two"/></div><h1>Good conversations start here.</h1><p>Sign in with PixelID to message people you know and join private groups.</p><button className="pc-primary" onClick={()=>openOS("pixelid")}><ShieldCheck size={18}/> Open PixelID <ArrowRight size={17}/></button><div className="pc-gate-note"><LockKeyhole size={14}/> Invitation-only. No public directory.</div></section>;
  return <section className={"pixelchat"+(mobileChat?" pc-mobile-chat":"")}>
    <header className="pc-top"><div className="pc-brand"><span className="pc-logo"><MessagesSquare size={23}/></span><strong>pixel<span>chat</span>.</strong></div><div className="pc-connection"><span className={connected?"pc-connected":"pc-disconnected"}/>{connected?"Connected":"Reconnecting"}</div><button className="pc-icon" title="Refresh" aria-label="Refresh conversations" onClick={()=>void refresh()}><RefreshCw size={17}/></button><button className="pc-profile" onClick={()=>show("contact")} aria-label="Your invitation code"><Avatar name={userName} small/><span>{userName}</span></button></header>
    <div className="pc-layout">
      <aside className="pc-sidebar"><div className="pc-side-title"><div><h2>Messages</h2><p>Your conversations</p></div><button className="pc-icon pc-add" title="New conversation" aria-label="New conversation" onClick={()=>show("create")}><Plus size={21}/></button></div>
        <label className="pc-search"><Search size={16}/><input placeholder="Find a conversation" aria-label="Find a conversation" value={roomSearch} onChange={e=>setRoomSearch(e.target.value)}/></label>
        <div className="pc-tools"><button onClick={()=>show("inbox")}><Inbox size={18}/> Invitations {data.invites.length>0&&<span>{data.invites.length}</span>}</button><button onClick={()=>show("contact")}><UserPlus size={18}/> My invite code</button></div>
        <div className="pc-room-list">{data.rooms.filter(r=>r.title.toLowerCase().includes(roomSearch.toLowerCase())).map(r=><button key={r.id} className={"pc-room"+(r.id===roomId?" pc-room-active":"")} onClick={()=>selectRoom(r.id)}><Avatar name={r.title}/><span><strong>{r.title}</strong><small>{r.count} {r.count===1?"member":"members"}</small></span><ChevronRight size={15}/></button>)}{data.rooms.length===0&&<p className="pc-no-rooms">No conversations yet.</p>}</div>
        <footer className="pc-side-footer"><LockKeyhole size={15}/> Private rooms · PixelID</footer>
      </aside>
      <main className="pc-main">{room?<><header className="pc-room-header"><button className="pc-icon pc-back" aria-label="Back to conversations" onClick={()=>setMobileChat(false)}><ArrowLeft size={20}/></button><Avatar name={room.title}/><div className="pc-room-heading"><h2>{room.title}</h2><p><LockKeyhole size={12}/> {room.count} {room.count===1?"member":"members"} · Private</p></div>{room.owner&&<button className="pc-icon" aria-label="Invite a member" title="Invite a member" onClick={()=>show("invite")}><UserPlus size={19}/></button>}<button className="pc-icon" aria-label="Conversation details" title="Conversation details" onClick={()=>show("details")}><Users size={20}/></button></header>
        <label className="pc-search pc-message-search"><Search size={15}/><input placeholder="Search recent messages" aria-label="Search recent messages" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Clear message search" className="pc-icon" onClick={()=>setQuery("")}><X size={14}/></button>}</label>
        <div ref={scroll} className="pc-messages" onScroll={e=>{const el=e.currentTarget;scrollBottom.current=el.scrollHeight-el.scrollTop-el.clientHeight<100}}>
          {filtered.length===0&&<div className="pc-message-empty"><MessageCircle size={32}/><h3>{query?"No matching messages":"Start the conversation"}</h3><p>{query?"Try a different search.":"Send your first message when you're ready."}</p>{!query&&room.owner&&room.count===1&&<button className="pc-secondary" onClick={()=>show("invite")}><UserPlus size={16}/> Invite someone you know</button>}</div>}
          {filtered.map((m,i)=><div key={m.id}>{(i===0||date(filtered[i-1].created_at)!==date(m.created_at))&&<div className="pc-date"><span/>{date(m.created_at)}<span/></div>}<article className={"pc-message"+(m.mine?" pc-mine":"")}><Avatar name={m.sender} small/><div className="pc-bubble-wrap"><div className="pc-author"><strong>{m.mine?"You":m.sender}</strong><time dateTime={m.created_at}>{time(m.created_at)}</time></div><div className="pc-bubble">{m.body}</div></div>{!m.mine&&<button className="pc-icon pc-message-more" aria-label={"Message actions from "+m.sender} title="Message actions" onClick={()=>{setMessageAction(m);setReportReason("");}}><CircleHelp size={16}/></button>}</article></div>)}
        </div>
        <div className="pc-composer"><textarea aria-label="Write a message" placeholder={"Message "+room.title} maxLength={2000} rows={2} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send();}}}/><button className="pc-send" disabled={!draft.trim()||busy||!connected} onClick={send} aria-label="Send message"><Send size={19}/></button></div><p className="pc-composer-hint">Enter to send · Shift + Enter for a new line</p>
      </>:<div className="pc-welcome"><div className="pc-welcome-icon"><MessagesSquare size={49}/></div><h1>Make space for conversation.</h1><p>Create a private room for a friend or a group. Share invitation codes only with people you know.</p><button className="pc-primary" onClick={()=>show("create")}><Plus size={19}/> New conversation</button><button className="pc-link" onClick={()=>show("contact")}>Get my invite code <ArrowRight size={15}/></button></div>}</main>
    </div>
    {status&&<div className="pc-status" role="status"><span>{status}</span><button className="pc-icon" aria-label="Dismiss message" onClick={()=>setStatus("")}><X size={16}/></button></div>}
    {(panel||messageAction)&&<div className="pc-overlay" onClick={()=>{setPanel(null);setMessageAction(null)}}><section className="pc-dialog" role="dialog" aria-modal="true" aria-label={messageAction?"Message actions":panel==="create"?"New conversation":panel==="invite"?"Invite a member":panel==="contact"?"Your invite code":panel==="inbox"?"Invitations":"Conversation details"} onClick={e=>e.stopPropagation()}><button className="pc-icon pc-close" aria-label="Close dialog" onClick={()=>{setPanel(null);setMessageAction(null)}}><X size={20}/></button>
      {messageAction?<><h2>Message actions</h2><p>From {messageAction.sender}</p><button className="pc-secondary" disabled={busy} onClick={()=>void run("block",{id:messageAction.id},"User blocked. Their messages and invitations are hidden.")}><Ban size={17}/> Block user</button><label className="pc-label">Report reason<textarea value={reportReason} maxLength={300} onChange={e=>setReportReason(e.target.value)} placeholder="Describe the concern"/></label><button className="pc-secondary" disabled={busy||!reportReason.trim()} onClick={()=>void run("report",{id:messageAction.id,reason:reportReason},"Report submitted to PixelID.")}><Flag size={16}/> Submit report</button></>:panel==="create"||panel==="invite"?<form onSubmit={submit}><h2>{panel==="create"?"New conversation":"Invite a member"}</h2><p>{panel==="create"?"Start a private room for one friend or a group.":"Ask someone you know for their one-time PixelChat invitation code. They must accept your invitation."}</p><label className="pc-label">{panel==="create"?"Conversation name":"Invitation code"}<input required value={value} onChange={e=>setValue(e.target.value)} maxLength={panel==="create"?60:36} placeholder={panel==="create"?"Weekend plans":"Paste their code"}/></label><button className="pc-primary" disabled={busy||!value.trim()} type="submit">{panel==="create"?"Create conversation":"Send invitation"} <ArrowRight size={17}/></button></form>:panel==="contact"?<><h2>Your invite code</h2><p>Share this one-time code only with someone you know. It rotates when used, and you decide whether to accept any invitation.</p><input className="pc-code" readOnly value={data.code} aria-label="Your one-time invite code" onFocus={e=>e.target.select()}/><div className="pc-dialog-actions"><button className="pc-primary" disabled={!data.code} onClick={copyCode}><Copy size={16}/> Copy code</button><button className="pc-secondary" disabled={busy} onClick={()=>void run("rotate",{},"New code generated.")}><RefreshCw size={16}/> New code</button></div></>:panel==="inbox"?<><h2>Invitations</h2><p>Only accept invitations from people you know. New members can see recent room history.</p>{data.invites.length===0?<p className="pc-inbox-empty"><Inbox size={25}/> No pending invitations.</p>:data.invites.map(i=><article className="pc-invite" key={i.id}><Avatar name={i.sender}/><div><strong>{i.room}</strong><p>From {i.sender}</p><div className="pc-dialog-actions"><button className="pc-primary" disabled={busy} onClick={()=>void run("accept",{id:i.id})}><Check size={16}/> Accept</button><button className="pc-secondary" disabled={busy} onClick={()=>void run("decline",{id:i.id})}>Decline</button></div></div></article>)}</>:room?<><h2>{room.title}</h2><p>{room.count} members · invitation-only room</p>{room.owner&&<button className="pc-secondary" onClick={()=>show("invite")}><UserPlus size={17}/> Invite someone</button>}<p>Messages are stored in PixelID's database, not end-to-end encrypted. New members can see the recent history.</p><button className="pc-secondary pc-danger" disabled={busy} onClick={()=>void run("leave",{room:room.id},"You left the conversation.")}><LogOut size={17}/> Leave conversation</button></>:null}
    </section></div>}
  </section>;
}
