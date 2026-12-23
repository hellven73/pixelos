export type AppId =
  | "wallpapers"
  | "studio"
  | "clock"
  | "websites"
  | "tube"
  | "chat"
  | "entertainment"
  | "console"
  | "weather"
  | "files"
  | "browser"
  | "gamehub"
  | "lens"
  | "wrapped"
  | "code"
  | "notes"
  | "terminal"
  | "music"
  | "photos"
  | "calendar"
  | "calculator"
  | "pixelcalc"
  | "pixelchess"
  | "tasks"
  | "pixelid"
  | "settings"
  | "arcade"
  | "study"
  | "ai"
  | "trip"
  | "maps"
  | "mail"
  | "store"
  | "welcome";
export type VFile = {
  id: string;
  name: string;
  parent: string | null;
  kind: "folder" | "file";
  content: string;
  mime: string;
  modified: number;
  trash?: boolean;
  star?: boolean;
};
export type Win = {
  id: string;
  app: AppId;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  min: boolean;
  max: boolean;
  desk: number;
  payload?: string;
};
export type Note = {
  id: string;
  title: string;
  body: string;
  folder: string;
  pinned: boolean;
  modified: number;
};
export type Task = {
  id: string;
  title: string;
  done: boolean;
  priority: "low" | "medium" | "high";
  due: string;
  category: string;
};
export type CalEvent = {
  allDay?: boolean;
  endDate?: string;
  endTime?: string;
  description?: string;
  location?: string;
  sourceUid?: string;
  occurrenceKey?: string;
  timeZone?: string;
  startUtc?: string;
  endUtc?: string;
  id: string;
  title: string;
  date: string;
  time: string;
  color: string;
  reminded?: boolean;
};
export type Notice = {
  id: string;
  app: string;
  title: string;
  body: string;
  time: number;
  action?: AppId;
  read?: boolean;
};
export type WorkspaceSnapshot = {
  id: string;
  name: string;
  desktop: number;
  windows: Win[];
  icons: Record<string, { x: number; y: number }>;
  dock: AppId[];
  createdAt: number;
};
export type Settings = {
  theme: "dark" | "light" | "oled" | "glass";
  accent: string;
  wallpaper: string;
  customWallpaper: string;
  lockWallpaper: string;
  customLockWallpaper: string;
  wallpaperFavorites: string[];
  motion: boolean;
  blur: number;
  transparency: number;
  dockSize: number;
  dockPosition: "bottom" | "left" | "right";
  autoHide: boolean;
  iconSize: number;
  dnd: boolean;
  notifications: boolean;
  volume: number;
  ambientSounds: boolean;
  ambientVolume: number;
  keyboardSounds: boolean;
  keyboardVolume: number;
  name: string;
  widgets: boolean;
  iconPack?: "glass" | "mono" | "neon";
  fontPack?: "system" | "editorial" | "mono";
  soundPack?: "ambient" | "minimal" | "arcade";
  usageTracking?: boolean;
  lowPowerMode?: boolean;
  memorySaver?: boolean;
};
