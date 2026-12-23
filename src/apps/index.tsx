import { lazy, Suspense, memo } from "react";
import type { Win } from "../core/types";
import { ErrorBoundary } from "../core/ErrorBoundary";
const WallpaperGallery = lazy(() => import("./WallpaperGallery"));
const Studio = lazy(() => import("./Studio"));
const Clock = lazy(() => import("./Clock"));
const Websites = lazy(() => import("./Websites"));
const PixelChat = lazy(() => import("./PixelChat"));
const PixelTube = lazy(() => import("./PixelTube"));
const Entertainment = lazy(() => import("./Entertainment"));
const Console = lazy(() => import("./Console"));
const Weather = lazy(() => import("./Weather"));
const Welcome = lazy(() => import("./Welcome"));
const Files = lazy(() => import("./Files"));
const Notes = lazy(() => import("./Notes"));
const Code = lazy(() => import("./Code"));
const Settings = lazy(() => import("./Settings"));
const Browser = lazy(() => import("./Browser"));
const GameHub = lazy(() => import("./GameHub"));
const PixelLens = lazy(() => import("./PixelLens"));
const PixelWrapped = lazy(() => import("./PixelWrapped"));
const Terminal = lazy(() => import("./Terminal"));
const PixelChess = lazy(() => import("./PixelChess"));
const PixelCalc = lazy(() => import("./PixelCalc"));
const Calculator = lazy(() => import("./Calculator"));
const Tasks = lazy(() => import("./Tasks"));
const Calendar = lazy(() => import("./Calendar"));
const Media = lazy(() => import("./Media"));
const Store = lazy(() => import("./Store"));
const Ecosystem = lazy(() => import("./Ecosystem"));
export const Application = memo(function Application({ win }: { win: Win }) {
  const app = win.app;
  return (
    <ErrorBoundary>
      <Suspense
        fallback={
          <div className="skeleton">
            <span />
            <span />
            <span />
          </div>
        }
      >
        {app === "wallpapers" ? (
          <WallpaperGallery />
        ) : app === "studio" ? (
          <Studio />
        ) : app === "clock" ? (
          <Clock />
        ) : app === "websites" ? (
          <Websites />
        ) : app === "chat" ? (
          <PixelChat />
        ) : app === "tube" ? (
          <PixelTube payload={win.payload} />
        ) : app === "entertainment" ? (
          <Entertainment />
        ) : app === "console" ? (
          <Console />
        ) : app === "weather" ? (
          <Weather />
        ) : app === "welcome" ? (
          <Welcome />
        ) : app === "files" ? (
          <Files payload={win.payload} />
        ) : app === "notes" ? (
          <Notes payload={win.payload} />
        ) : app === "code" ? (
          <Code />
        ) : app === "pixelid" ? (
          <Settings initial="Account" />
        ) : app === "settings" ? (
          <Settings initial={win.payload} />
        ) : app === "browser" ? (
          <Browser initialUrl={win.payload} />
        ) : app === "gamehub" ? (
          <GameHub />
        ) : app === "lens" ? (
          <PixelLens />
        ) : app === "wrapped" ? (
          <PixelWrapped />
        ) : app === "terminal" ? (
          <Terminal />
        ) : app === "pixelchess" ? (
          <PixelChess />
        ) : app === "pixelcalc" ? (
          <PixelCalc />
        ) : app === "calculator" ? (
          <Calculator />
        ) : app === "tasks" ? (
          <Tasks />
        ) : app === "calendar" ? (
          <Calendar />
        ) : app === "music" || app === "photos" ? (
          <Media kind={app} />
        ) : app === "store" ? (
          <Store />
        ) : (
          <Ecosystem app={app} />
        )}
      </Suspense>
    </ErrorBoundary>
  );
}, (prev, next) => prev.win === next.win);
