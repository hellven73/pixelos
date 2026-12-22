import { useMemo, useState } from "react";
import { Bookmark, Gamepad2, Maximize2, Play, Search, ShieldCheck, Star } from "lucide-react";
import { useOS } from "../core/store";
import "./gameHub.css";

type Game = {
  title: string;
  url: string;
  category: "Action" | "Racing" | "Classic" | "Horror" | "Sports" | "Sandbox";
  badge?: string;
};

const games: Game[] = [
  ["GTA V (GrandV)", "https://v2.fiveplay.lol/launcher.html", "Action", "FivePlay"],
  ["Grand Theft Auto III", "https://wasmarcade.com/gta3", "Action"],
  ["Grand Theft Auto 2", "https://m1stermo.github.io/gta2/", "Classic"],
  ["GTA: Vice City", "https://gtavc.projetoescola.com/", "Action"],
  ["Minecraft 0.6.1", "https://rgc.zone/ports/minecraft061/index.html", "Sandbox", "RGC"],
  ["Minecraft 1.8.8", "https://wasmarcade.com/minecraft", "Sandbox"],
  ["Minecraft Story Mode", "https://mcsm-web.pages.dev/", "Sandbox"],
  ["DOOM I & II", "https://rgc.zone/ports/truedoom/index.html", "Classic", "RGC"],
  ["Doom", "https://raz0red.github.io/webprboom/", "Classic"],
  ["Doom 3", "https://recompiledgames.com/doom-3-recompiled", "Action"],
  ["Duke Nukem 3D", "https://digitalcybersoft.github.io/eduke32-wasm/", "Action"],
  ["Quake", "https://qwasm.m-h.org.uk/", "Action"],
  ["Quake III Arena", "https://q3js.com/", "Action"],
  ["Wolfenstein 3D", "https://wolf3d.wadcmd.com/", "Classic"],
  ["Animal Crossing", "https://rgc.zone/ports/ac-webport-main/index.html", "Classic", "RGC"],
  ["Among Us", "https://wasm.rip/files/amongus/index.html", "Action"],
  ["FNAF", "https://gn-math.github.io/web-port/fnaf/", "Horror"],
  ["FNAF 2", "https://gn-math.dev/?id=39", "Horror"],
  ["FNAF 3", "https://gn-math.dev/?id=40", "Horror"],
  ["Bendy and the Ink Machine", "https://gn-math.github.io/web-port/bendy/", "Horror"],
  ["Baldi's Basics Remastered", "https://gn-math.github.io/web-port/baldi-remaster/", "Horror"],
  ["Granny", "https://gn-math.dev/?id=460", "Horror"],
  ["Slender: The Eight Pages", "https://gn-math.github.io/web-port/slender/", "Horror"],
  ["Fears to Fathom", "https://gn-math.github.io/web-port/fears-to-fathom/", "Horror"],
  ["Cuphead", "https://gn-math.github.io/web-port/cuphead/", "Action"],
  ["Hollow Knight", "https://dezm0n.itch.io/hollow-knight-web-port", "Action"],
  ["Celeste", "https://celeste.r58playz.dev/", "Action"],
  ["Geometry Dash", "https://gd-webport.pages.dev/", "Classic"],
  ["Undertale", "https://gn-math.github.io/web-port/undertale/", "Classic"],
  ["Deltatraveler", "https://gn-math.github.io/web-port/deltatraveler/", "Classic"],
  ["OMORI", "https://gn-math.github.io/web-port/omori-fixed/", "Classic"],
  ["Sonic the Hedgehog", "https://vinmannie.github.io/Sonic-1-WASM/", "Classic"],
  ["Sonic CD", "https://tws2401.github.io/Sonic-CD-WASM/", "Classic"],
  ["Super Mario 64 Multiplayer", "https://olivers.tools/", "Classic"],
  ["Super Smash Bros.", "https://smash.fun/", "Action"],
  ["Pokemon Yellow", "https://gididaf.github.io/pokemon-yellow-typescript/", "Classic"],
  ["Pokemon Emerald", "https://tripplyons.github.io/pokeemerald-wasm/", "Classic"],
  ["The Legend of Zelda", "https://web.zquestclassic.com/", "Classic"],
  ["Portal", "https://yikes.pw/", "Action"],
  ["Fallout", "https://gn-math.dev/?id=585", "Classic"],
  ["Morrowind", "https://morrowind.virtastic.app/", "Action"],
  ["Diablo", "https://d07riv.github.io/diabloweb/", "Action"],
  ["Need for Speed III", "https://nfs3.xyz/", "Racing"],
  ["Need for Speed: Most Wanted", "https://nfsmw-web.xyz/", "Racing"],
  ["Need for Speed: Underground 2", "https://nfsu2.xyz/", "Racing"],
  ["FIFA 14", "https://fifa14.online/", "Sports"],
  ["FIFA Street", "https://fifastreet.online/", "Sports"],
  ["Burnout 3: Takedown", "https://burnout3.online/", "Racing"],
  ["Tony Hawk's Underground 2", "https://tonyhawksunderground2.online/", "Sports"],
  ["Tekken 5", "https://tekken5.online/", "Action"],
  ["Guitar Hero III", "https://gh3.thediaryofchris.net/", "Action"],
].map(([title, url, category, badge]) => ({ title, url, category: category as Game["category"], badge }));

const categories = ["All", "Action", "Classic", "Racing", "Horror", "Sports", "Sandbox"] as const;

export default function GameHub() {
  const s = useOS();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("pixelos-gamehub-favorites") || "[]"); }
    catch { return []; }
  });
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const filtered = useMemo(() => games.filter((game) => {
    const matchesQuery = game.title.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === "All" || game.category === category;
    const matchesFavorites = !onlyFavorites || favorites.includes(game.title);
    return matchesQuery && matchesCategory && matchesFavorites;
  }), [category, favorites, onlyFavorites, query]);

  function toggleFavorite(title: string) {
    const next = favorites.includes(title) ? favorites.filter((x) => x !== title) : [...favorites, title];
    setFavorites(next);
    localStorage.setItem("pixelos-gamehub-favorites", JSON.stringify(next));
  }

  function launch(game: Game) {
    s.open("browser", game.url, true);
    useOS.setState((state) => ({ history: [game.url, ...state.history.filter((url) => url !== game.url)].slice(0, 200) }));
  }

  return (
    <div className="gamehub">
      <header className="gamehub-hero">
        <div className="gamehub-hero-glow" />
        <div className="gamehub-brand"><span className="gamehub-mark"><Gamepad2 /></span><span><small>PIXEL</small> GAME HUB</span></div>
        <div className="gamehub-hero-copy">
          <p className="gamehub-eyebrow"><ShieldCheck size={15} /> CURATED WEB PORTS</p>
          <h1>Big games.<br /><em>One launcher.</em></h1>
          <p>50 famous browser-playable games, opened directly inside PixelOS through Pixel GX.</p>
        </div>
        <div className="gamehub-stats"><strong>{games.length}</strong><span>curated games</span><strong>1 click</strong><span>to launch</span></div>
      </header>

      <div className="gamehub-toolbar">
        <label className="gamehub-search"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the game library..." aria-label="Search the game library" /></label>
        <button className={onlyFavorites ? "gamehub-filter active" : "gamehub-filter"} onClick={() => setOnlyFavorites((value) => !value)}><Star size={16} fill={onlyFavorites ? "currentColor" : "none"} /> Favourites</button>
      </div>
      <nav className="gamehub-categories" aria-label="Game categories">
        {categories.map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}
      </nav>

      <div className="gamehub-notice"><ShieldCheck size={17} /><span>PixelOS links to the original project pages. Some ports may require original game files and may have their own controls or availability.</span><a href="https://rgc.zone/decomplist/index.html" target="_blank" rel="noreferrer">View RGC catalogue</a></div>
      <section className="gamehub-grid" aria-label="Game library">
        {filtered.map((game, index) => (
          <article className="game-card" key={game.title}>
            <div className={"game-art art-" + (index % 8)}><span className="game-rank">#{String(index + 1).padStart(2, "0")}</span><Gamepad2 size={42} /><span className="game-art-label">{game.category}</span></div>
            <div className="game-card-body"><div className="game-card-title"><div><h2>{game.title}</h2><small>{game.badge || "Web port"} · opens in Pixel GX</small></div><button className="game-star" aria-label={"Favourite " + game.title} onClick={() => toggleFavorite(game.title)}><Star size={17} fill={favorites.includes(game.title) ? "currentColor" : "none"} /></button></div><button className="game-launch" onClick={() => launch(game)}><Play size={15} fill="currentColor" /> Play in PixelOS <Maximize2 size={14} /></button></div>
          </article>
        ))}
      </section>
      {!filtered.length && <div className="gamehub-empty"><Gamepad2 size={32} /><h2>No games found</h2><p>Try another search or category.</p></div>}
    </div>
  );
}
