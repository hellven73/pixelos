export default function PixelChess() {
  return <iframe
    title="PixelChess World Circuit"
    src="./pixelchess/index.html"
    style={{display:"block",width:"100%",height:"100%",minHeight:0,border:0,background:"#100d19"}}
    sandbox="allow-scripts allow-same-origin"
    referrerPolicy="no-referrer"
    allow="fullscreen"
  />;
}
