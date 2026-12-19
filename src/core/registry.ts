import {
  ShieldCheck,
  PanelsTopLeft,
  Timer,
  Tv,
  CloudSun,
  Globe2,
  Navigation,
  Folder,
  Globe,
  Code2,
  NotebookPen,
  Terminal,
  Music2,
  Images,
  CalendarDays,
  Calculator,
  ListTodo,
  Settings,
  Gamepad2,
  GraduationCap,
  Sparkles,
  Mail,
  Package,
  Command,
  type LucideIcon,
} from "lucide-react";
import type { AppId } from "./types";
export type AppManifest = {
  id: AppId;
  name: string;
  short: string;
  icon: LucideIcon;
  color: string;
  category: string;
  description: string;
  offline: boolean;
  permissions: string[];
  version: string;
  core?: boolean;
  launchUrl?: string;
  authentication?: string[];
  launchModes?: ("window" | "fullscreen" | "external")[];
  mobileCompatible?: boolean;
  notificationSupport?: boolean;
};
const manifests: AppManifest[] = [
  {
    id: "pixelid",
    name: "PixelID",
    short: "PixelID",
    icon: ShieldCheck,
    color: "#b99af4",
    category: "System",
    description:
      "One account. Everything Pixel. Your identity and private workspace backups.",
    offline: false,
    permissions: ["PixelID authentication", "Private workspace backups"],
    version: "0.1",
    core: true,
  },
  {
    id: "files",
    name: "PixelFiles",
    short: "Files",
    icon: Folder,
    color: "#6f9dfb",
    category: "Productivity",
    description:
      "A home for everything. Organise, preview and move your local files.",
    offline: true,
    permissions: ["Virtual files"],
    version: "1.0",
    core: true,
  },
  {
    id: "browser",
    name: "PixelBrowser",
    short: "Browser",
    icon: Globe,
    color: "#48c5b6",
    category: "Internet",
    description:
      "Your corner of the web, with tabs, bookmarks and browsing history.",
    offline: false,
    permissions: ["External websites"],
    version: "1.0",
  },
  {
    id: "code",
    name: "PixelCode",
    short: "Code",
    icon: Code2,
    color: "#8383ff",
    category: "Create",
    description:
      "Write HTML, CSS and JavaScript. Build something in a sandboxed live preview.",
    offline: true,
    permissions: ["Virtual files", "Sandboxed scripts"],
    version: "1.0",
  },
  {
    id: "notes",
    name: "PixelNotes",
    short: "Notes",
    icon: NotebookPen,
    color: "#edc36e",
    category: "Productivity",
    description:
      "Catch a thought. Markdown notes, folders and checklists, saved automatically.",
    offline: true,
    permissions: ["Notes"],
    version: "1.0",
  },
  {
    id: "terminal",
    name: "PixelTerminal",
    short: "Terminal",
    icon: Terminal,
    color: "#8a9ca3",
    category: "Developer",
    description:
      "A sandboxed command line connected to your virtual file system.",
    offline: true,
    permissions: ["Virtual files"],
    version: "1.0",
  },
  {
    id: "music",
    name: "PixelMusic",
    short: "Music",
    icon: Music2,
    color: "#e77ca6",
    category: "Entertainment",
    description:
      "Your local soundtrack. Import audio, make a queue and press play.",
    offline: true,
    permissions: ["Audio files", "Audio playback"],
    version: "1.0",
  },
  {
    id: "photos",
    name: "PixelPhotos",
    short: "Photos",
    icon: Images,
    color: "#b18af0",
    category: "Create",
    description: "A gallery for your images, with zoom, rotation and export.",
    offline: true,
    permissions: ["Image files"],
    version: "1.0",
  },
  {
    id: "calendar",
    name: "PixelCalendar",
    short: "Calendar",
    icon: CalendarDays,
    color: "#f18b82",
    category: "Productivity",
    description:
      "Make space for what matters. Events and reminders while PixelOS is open.",
    offline: true,
    permissions: ["Calendar"],
    version: "1.0",
  },
  {
    id: "calculator",
    name: "PixelCalculator",
    short: "Calculator",
    icon: Calculator,
    color: "#e7a161",
    category: "Utilities",
    description:
      "Quick arithmetic, scientific functions and useful unit conversions.",
    offline: true,
    permissions: [],
    version: "1.0",
  },
  {
    id: "tasks",
    name: "PixelTasks",
    short: "Tasks",
    icon: ListTodo,
    color: "#8cbcac",
    category: "Productivity",
    description:
      "A little clarity for your day. Tasks, due dates, priorities and progress.",
    offline: true,
    permissions: ["Tasks"],
    version: "1.0",
  },
  {
    id: "settings",
    name: "PixelSettings",
    short: "Settings",
    icon: Settings,
    color: "#9f9fb2",
    category: "System",
    description:
      "Make this space yours. Appearance, accessibility, storage and account.",
    offline: true,
    permissions: ["System preferences"],
    version: "1.0",
    core: true,
  },
  {
    id: "arcade",
    name: "PixelArcade",
    short: "Arcade",
    icon: Gamepad2,
    color: "#a885f4",
    category: "Entertainment",
    description:
      "Your existing PixelArcade, running in its own window. Internet required.",
    offline: false,
    permissions: ["hellven73.github.io/pixel-arcade"],
    version: "1.0",
  },
  {
    id: "study",
    name: "PixelStudy",
    short: "Study",
    icon: GraduationCap,
    color: "#b99af4",
    category: "Education",
    description:
      "OC and Selective preparation, reading and AI practice. Additional access password required.",
    offline: false,
    permissions: ["PixelStudy access session"],
    version: "1.0",
  },
  {
    id: "ai",
    name: "PixelAI",
    short: "AI",
    icon: Sparkles,
    color: "#b2a0fb",
    category: "Internet",
    description:
      "The original PixelAI interface and models. Availability is managed by PixelArcade.",
    offline: false,
    permissions: ["hellven73.github.io/pixel-arcade"],
    version: "1.0",
  },
  {
    id: "mail",
    name: "PixelMail",
    short: "Mail",
    icon: Mail,
    color: "#7da6ef",
    category: "Internet",
    description: "Your existing email platform. Sign in directly to PixelMail.",
    offline: false,
    permissions: ["hellven73.github.io/pixelmail"],
    version: "1.0",
  },
  {
    id: "maps",
    name: "PixelMaps",
    short: "Maps",
    icon: Globe2,
    color: "#9270ea",
    category: "Travel",
    description: "Explore real maps, scenic routes, directions and private saved places. No account required.",
    offline: false,
    permissions: ["Optional browser location for navigation"],
    version: "8.0",
  },
  {
    id: "trip",
    name: "PixelTrip",
    short: "Trip",
    icon: Navigation,
    color: "#a885f4",
    category: "Travel",
    description:
      "Plan itineraries, routes and budgets. Guest planning with optional PixelID sign-in.",
    offline: false,
    permissions: [
      "hellven73.github.io/pixeltrip",
      "Optional location and PixelID",
    ],
    version: "1.0",
  },
  {
    id: "store",
    name: "PixelStore",
    short: "Store",
    icon: Package,
    color: "#a9baee",
    category: "System",
    description: "Discover and manage the apps in your PixelOS workspace.",
    offline: true,
    permissions: ["Installed apps"],
    version: "1.0",
    core: true,
  },
  {
    id: "welcome",
    name: "Welcome",
    short: "Welcome",
    icon: Command,
    color: "#bc9cff",
    category: "System",
    description: "Get to know your new digital space.",
    offline: true,
    permissions: [],
    version: "1.0",
    core: true,
  },
  {
    id: "studio",
    name: "PixelStudio",
    short: "Studio",
    icon: PanelsTopLeft,
    color: "#bca4f5",
    category: "Create",
    description:
      "Build sandboxed desktop widgets with HTML, CSS and JavaScript. Live preview, templates and import/export.",
    offline: true,
    permissions: ["Desktop widgets", "Sandboxed scripts"],
    version: "3.0",
  },
  {
    id: "clock",
    name: "PixelClock",
    short: "Clock",
    icon: Timer,
    color: "#e7b47f",
    category: "Utilities",
    description:
      "Persistent focus timers, live activity controls and world clocks.",
    offline: true,
    permissions: ["Timer state"],
    version: "3.0",
  },
  {
    id: "websites",
    name: "Website Apps",
    short: "Web apps",
    icon: Globe2,
    color: "#80b5d6",
    category: "Internet",
    description: "Install and manage your own HTTPS website shortcuts.",
    offline: true,
    permissions: ["Website shortcuts"],
    version: "3.0",
  },
  {
    id: "entertainment",
    name: "PixelEntertainment",
    short: "Watch",
    icon: Tv,
    color: "#e083aa",
    category: "Entertainment",
    description:
      "Discover television, keep a local watchlist and explore episode information. Playback is provided by external services.",
    offline: false,
    permissions: ["Public TVMaze catalogue", "Local watchlist"],
    version: "3.0",
  },
  {
    id: "console",
    name: "PixelX",
    short: "PixelX",
    icon: Gamepad2,
    color: "#b39af5",
    category: "Entertainment",
    description:
      "A controller-friendly console launcher connected to your existing PixelArcade library.",
    offline: false,
    permissions: ["Gamepad API", "PixelArcade"],
    version: "3.0",
  },
  {
    id: "weather",
    name: "PixelWeather",
    short: "Weather",
    icon: CloudSun,
    color: "#e8c17a",
    category: "Utilities",
    description:
      "Current weather and a five-day forecast from Open-Meteo. Search a city or share your location.",
    offline: false,
    permissions: ["Open-Meteo weather", "Optional location"],
    version: "3.0",
  },
];
const services: Partial<
  Record<
    AppId,
    { url: string; authentication: string[]; notifications?: boolean }
  >
> = {
  maps: {
    url: "https://hellven73.github.io/pixelmaps/",
    authentication: ["Guest access"],
  },
  trip: {
    url: "https://hellven73.github.io/pixeltrip/",
    authentication: ["Guest access", "Optional PixelID OAuth"],
  },
  arcade: {
    url: "https://hellven73.github.io/pixel-arcade/",
    authentication: ["Optional PixelArcade account"],
  },
  study: {
    url: "https://hellven73.github.io/pixelstudy/",
    authentication: ["Existing PixelStudy account", "Shared access password"],
  },
  mail: {
    url: "https://hellven73.github.io/pixelmail/",
    authentication: ["PixelMail account"],
    notifications: true,
  },
  ai: {
    url: "https://hellven73.github.io/pixel-arcade/ai/",
    authentication: ["Existing AI service access"],
  },
  pixelid: {
    url: "https://hellven73.github.io/pixelid/",
    authentication: ["PixelID account"],
  },
};
export const apps: AppManifest[] = manifests.map((app) => ({
  ...app,
  launchUrl: services[app.id]?.url || "?app=" + app.id,
  authentication: services[app.id]?.authentication || [],
  launchModes: [
    "window",
    "fullscreen",
    ...(services[app.id] ? ["external" as const] : []),
  ],
  mobileCompatible: true,
  notificationSupport: services[app.id]?.notifications || false,
}));
export const appById = (id: AppId) => apps.find((a) => a.id === id)!;
