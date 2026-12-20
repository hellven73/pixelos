import { spawnSync } from "node:child_process";
if (process.env.CI && process.env.PIXELOS_SKIP_TUBE_REFRESH !== "1") {
  const result = spawnSync("python3", ["scripts/refresh-tube-feed.py"], { stdio: "inherit", timeout: 65000 });
  if (result.error || result.status) console.warn("PixelTube refresh unavailable; using the bundled catalogue.");
}
