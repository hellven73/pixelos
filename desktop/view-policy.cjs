function viewId(id){return typeof id==="string"&&/^[a-zA-Z0-9:_-]{1,128}$/.test(id);}
function viewBounds(value,width,height,zoom=1){
  if(!value||![value.x,value.y,value.width,value.height,width,height,zoom].every(Number.isFinite)||zoom<=0)return null;
  const x=Math.ceil(value.x*zoom),y=Math.ceil(value.y*zoom),right=Math.floor((value.x+value.width)*zoom),bottom=Math.floor((value.y+value.height)*zoom);
  if(x<0||y<0||right>width||bottom>height||right-x<32||bottom-y<32)return null;
  return {x,y,width:right-x,height:bottom-y};
}
module.exports={viewId,viewBounds};
