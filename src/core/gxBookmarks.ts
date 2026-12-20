// Bookmark-only transfers reuse the owner's existing workspace backup.
export function validGXBookmarks(value:unknown):string[]{
  if(!Array.isArray(value))return [];
  const out=new Set<string>();
  for(const entry of value){
    if(typeof entry!=="string"||entry.length>4096)continue;
    try{const u=new URL(entry);if(u.protocol==="https:"&&!u.username&&!u.password&&!u.port)out.add(u.href);}catch{}
    if(out.size>=2000)break;
  }
  return [...out];
}
export function mergeGXBookmarks(local:unknown,remote:unknown):string[]{
  return validGXBookmarks([...validGXBookmarks(local),...validGXBookmarks(remote)]);
}
export function withGXBookmarks(payload:unknown,bookmarks:unknown){
  if(!payload||typeof payload!=="object"||Array.isArray(payload)||!Array.isArray((payload as {bookmarks?:unknown}).bookmarks))throw Error("No compatible cloud workspace. Save a private backup in PixelID first.");
  return {...payload,bookmarks:validGXBookmarks(bookmarks)};
}
