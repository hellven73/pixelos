const address=document.getElementById("url"),status=document.getElementById("status");
const back=document.getElementById("back"),forward=document.getElementById("forward");
window.gxNative.onState(state=>{
  if(document.activeElement!==address)address.value=state.url;
  back.disabled=!state.back;forward.disabled=!state.forward;
  status.textContent=state.message||(state.loading?"Loading…":state.title||"Ready");
});
document.querySelector("form").addEventListener("submit",async e=>{
  e.preventDefault();let url=address.value.trim();
  if(!/^[a-z][a-z0-9+.-]*:/i.test(url))url="https://"+url;
  address.blur();
  if(!await window.gxNative.command("go",url))status.textContent="Enter a valid public HTTPS address.";
});
for(const name of ["back","forward","reload"])document.getElementById(name).addEventListener("click",()=>window.gxNative.command(name));
