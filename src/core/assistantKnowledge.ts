import { apps } from "./registry";
import type { AppId } from "./types";

export type Guide = { id: string; title: string; keywords: string; text: string; app?: AppId; exact?: boolean };
const topic = (id: string, title: string, keywords: string, text: string, app?: AppId, exact = false): Guide => ({id,title,keywords,text,app,exact});

// Reviewed against the current app implementations. Registry descriptions are
// included automatically so installed/available apps never need a second registry.
export const guides: Guide[] = [
  topic("start", "Getting around PixelOS", "desktop home launcher dock workspace multitask switch windows navigation phone desktop", "Use the desktop icons, dock or application library to open apps. On phones, Home returns to the launcher and the app library lists installed apps. Ctrl/Cmd+K opens universal search; Ctrl/Cmd+Alt+M shows the window overview. PixelOS has four workspaces. Apps and settings are managed within PixelOS, not the device's operating system."),
  topic("voice", "Hey Pixel and voice privacy", "hey pixel voice microphone listen assistant speak wake phrase siri always on auto submit", "Open PixelAI and choose Enable Hey Pixel, then allow the browser's microphone permission. Say Hey Pixel followed by a question or command; final speech submits automatically. You can minimise the assistant and keep listening in the foreground. Listening pauses in hidden or unfocused windows, stops on lock or permission failure, and resumes only in a visible focused workspace when still enabled. Browser recognition may send audio to a speech service. Disable Hey Pixel to stop. The browser may not support voice; native wrappers retain typed commands.", undefined, true),
  topic("appearance", "Appearance and themes", "dark light oled glass accent purple theme colour color wallpaper customise customize appearance brightness", "Open Settings → Appearance to choose a theme, accent and interface mode. Settings → Wallpapers lets you choose or upload wallpaper. Control Centre has quick appearance, interface brightness and motion controls. Brightness changes the PixelOS interface only.", "settings"),
  topic("storage", "Local backup and restore", "backup back up export restore data storage reset transfer files lost download recovery", "Open Settings → Storage to export a local workspace backup. Import a valid PixelOS backup only after exporting your current data. Local browser storage can be lost if site data is cleared, and a visual lock is not account authentication.", "settings", true),
  topic("pixelid", "PixelID and continuity", "pixel id pixelid account login sign in sync backup cloud continuity another device restore password", "Open PixelID or Settings → Account to manage your account. Use Save private cloud backup to explicitly save a workspace snapshot (up to 8 MB) and Restore cloud workspace on another signed-in device. Restore replaces local workspace data after confirmation. It is not live sync. Export a local backup first. Signing in alone does not upload your workspace.", "pixelid", true),
  topic("notes", "Writing notes", "note notes markdown checklist folder formatting pin export writing create note", "Open PixelNotes, create a note, enter a title and write in the Markdown editor. Use the formatting toolbar or Markdown checklists, preview rendered content, search notes and organize them with folders or pins. Notes save locally as you edit.", "notes"),
  topic("files", "Manage files and folders", "file files folder import upload download copy move trash restore favorite favourites search", "Open PixelFiles to create folders, import local files (up to 25 MB each), search, preview files and switch between list and grid views. Move or copy files within the virtual workspace, and restore deleted items from Trash. Files are stored in the browser, not directly in your device filesystem.", "files"),
  topic("calendar", "Calendar and ICS import", "calendar event events timetable schedule ics import class school calendar recurring", "Open PixelCalendar and use Import .ics to select a local calendar file or paste ICS text. Choose a date range and colour, preview events and confirm. Duplicate occurrences are skipped. Recurring events become editable occurrences, not a live subscription. Reminders run only while PixelOS is open.", "calendar"),
  topic("tasks", "Tasks and deadlines", "task tasks todo to do homework checklist due date priority board", "Open PixelTasks, add a task and set its due date, category or priority. Mark tasks complete or reopen them. Use the list, filters or board view to organize work. Task data stays in your local workspace.", "tasks"),
  topic("clock", "Timers and live activity", "timer clock focus pomodoro countdown pause start dynamic island activity minutes", "Open PixelClock and choose a duration or enter custom minutes, then press Start. Pause or reset from PixelClock, or use the live activity island when a timer is running. You can also say Hey Pixel, set a timer for 5 minutes. The timer deadline is restored after reload; PixelOS does not promise system alarms while closed.", "clock"),
  topic("browser", "Pixel GX browsing", "gx pixelgx browser website search embed unavailable bookmarks history tabs split screen workspaces web", "Open Pixel GX and use the address bar or PixelSearch. Supported native apps, approved embeds and Wikipedia reader pages open inside PixelOS. Incompatible sites are excluded from web search results or show an unavailable message. Desktop native browsing uses Electron where permitted. Bookmarks and history remain available; PixelID bookmark transfer is explicit. Website, browser and network restrictions are respected.", "browser", true),
  topic("tube", "PixelTube videos", "youtube pixel tube pixeltube video videos shorts search watch feed", "Open PixelTube and search or browse the available video catalogue. Playback depends on YouTube's supported embedded player, provider availability and content permissions. Videos that cannot be embedded cannot be forced to play.", "tube", true),
  topic("maps", "PixelMaps directions", "maps pixelmaps map route directions transit tolls location walking cycling navigation place", "Open PixelMaps to search for places and request supported routes. Choose your travel mode and review the route options. Location is optional and needs device permission. Route coverage and live availability depend on connected mapping providers.", "maps"),
  topic("chess", "PixelChess World Circuit", "chess pixelchess elo ranking ranked rival engine chessboard leaderboard practice", "Open PixelChess to play ranked chess against eight offline computer rivals. Start at 800 Elo and climb the local World Circuit by winning games. Losses and draws also update your rating; practice and local two-player games do not. Your rank and active ranked match save on this browser or device, not to PixelID. The leaderboard is a fictional bot circuit, not a global online competition.", "pixelchess"),
  topic("calc", "Calculators and math", "calculator calculate pixelcalc maths math algebra graph equations scientific conversions", "Open PixelCalculator for quick arithmetic, scientific functions and unit conversions. Open PixelCalc for the larger maths toolkit, algebra and graphs. Its optional local math assistant needs a model download and supported hardware.", "pixelcalc"),
  topic("study", "PixelStudy practice", "study selective oc preparation reading library practice tests vocabulary learning", "Open PixelStudy for OC and Selective preparation, reading library and AI-assisted practice. The connected app manages its own features and local progress; generation depends on its available service.", "study"),
  topic("store", "Installing and removing apps", "store install uninstall app apps download launcher app library missing application", "Open PixelStore, search the catalogue, select an app and use Install or Uninstall where available. Installed apps appear in the launcher. Bundled apps are enabled in the workspace rather than downloaded as native programs; updates follow PixelOS releases.", "store"),
  topic("install", "Install PixelOS on a device", "apk android desktop electron mac windows install pixelos pwa standalone update version", "Open Settings → Install app for available PWA installation options. Native Android and desktop packages are published in the project's GitHub Releases. Hosted features update on launch or refresh; native package changes require a new signed build and normal device installation approval. Device restrictions still apply.", "settings", true),
  topic("widgets", "Widgets and PixelStudio", "widget widgets desktop pixelstudio custom widget create move resize", "Use Widgets on the desktop to add clocks, calendar, tasks, notes, photos, system status or the PixelAI launcher. Drag a widget header to move it and use its resize handle. PixelStudio creates custom sandboxed HTML/CSS/JS widgets; network access is disabled in the preview.", "studio"),
  topic("code", "PixelCode editor", "code coding html css javascript preview website zip export import developer", "Open PixelCode to edit virtual HTML, CSS and JavaScript files, run a sandboxed live preview, format code and import or export projects as ZIP. The preview is not a full Node server or package manager.", "code"),
  topic("terminal", "Virtual terminal", "terminal shell command linux command line virtual filesystem", "Open PixelTerminal and type help to see supported virtual filesystem commands. It is not a real system shell and cannot run device programs or access network or hardware controls.", "terminal", true),
  topic("music", "PixelMusic", "music songs playlist local audio queue volume shuffle repeat", "Open PixelMusic, import supported local audio and manage the playback queue or playlists. Use Control Centre for PixelMusic volume. Audio formats and background playback depend on the browser and operating system.", "music"),
  topic("photos", "PixelPhotos", "photos gallery image pictures albums slideshow rotate zoom edit", "Open PixelPhotos to browse imported images, organize albums, zoom or rotate, run a slideshow and export edited images. It operates on local workspace images.", "photos"),
  topic("chat", "PixelChat private conversations", "chat messaging messages friends invite group pixelchat", "Open PixelChat and use PixelID to access supported private conversations and invitation-only groups. The connected service controls authentication and availability. PixelAI cannot read or send private messages for you.", "chat", true),
  topic("mail", "PixelMail", "mail email inbox pixelmail messages", "Open PixelMail and sign in to the original mail service. It uses its own account and connected service. The system assistant cannot read your inbox or send messages.", "mail", true),
  topic("trip", "PixelTrip planning", "trip travel flight itinerary budget pixeltrip", "Open PixelTrip to plan trips, routes and budgets. Guest planning and optional account features depend on the connected app. Live travel results depend on provider availability.", "trip"),
  topic("weather", "PixelWeather", "weather forecast temperature city rain conditions", "Open PixelWeather and search for a city to view available forecasts. Forecasts require a connected weather provider and are not guaranteed offline.", "weather"),
  topic("search", "Universal search", "universal search find shortcut keyboard ctrl cmd k", "Press Ctrl/Cmd+K or select Search in PixelOS. Search finds installed apps, notes, files, calendar events and settings; it can also calculate an expression. PixelAI's own guide answers questions about how to use PixelOS.", undefined),
  topic("focus", "Focus and notifications", "focus do not disturb dnd notifications sound banner typing effects ambient audio", "Open Control Centre to toggle Focus, notification banners, motion and interface brightness. Settings → Sound contains audio and typing-sound preferences. Focus controls PixelOS notifications, not your device's system notifications.", "settings"),
  topic("privacy", "Privacy and restrictions", "security privacy permission permissions lock parental restriction network blocked firewall school device", "PixelOS respects browser permissions, device controls, network restrictions and website embedding policies. The visual workspace lock is not authentication. Local files and notes stay in the browser unless you explicitly export or back them up. PixelAI cannot change device restrictions or access private account data.", "settings", true),
  ...apps.map(a => topic("app-"+a.id, a.name, a.name+" "+a.short+" "+a.id+" "+a.category, a.description + (a.offline ? " This app supports offline workspace use." : " Connected features require internet and provider availability."), a.id)),
];
const stopWords = new Set("a an and are as at be can could do does for from get how i in is it me my of on or please should that the this to use want what when where which will with would you your pixelos hey pixel".split(" "));
const words = (v: string) => v.toLowerCase().replace(/pixel[ -](?=id|ai|gx|calc|chess|maps|tube|store|study|mail|chat|trip)/g,"pixel").match(/[a-z0-9]+/g)?.filter(w=>!stopWords.has(w)) ?? [];
export function findGuides(query: string, previous?: string): Guide[] {
  const terms = [...new Set(words(query))];
  if (!terms.length || /^(how (?:do|can) i (?:do|use) (?:that|it)|tell me more|what about it|show me how)[?!. ]*$/i.test(query.trim())) {
    const last = guides.find(g=>g.id===previous);
    return last ? [last] : [];
  }
  const ranks = guides.map(g => {
    const title = new Set(words(g.title)), keys = new Set(words(g.keywords)), body = new Set(words(g.text));
    const score = terms.reduce((n,w)=>n+(title.has(w)?5:keys.has(w)?4:body.has(w)?1:0),0);
    const direct = terms.some(w=>title.has(w)||keys.has(w));
    return {g, score: score + (g.id.startsWith("app-") ? 0 : 1), direct};
  }).filter(r=>r.direct&&r.score>=4).sort((a,b)=>b.score-a.score);
  return ranks.slice(0,3).map(r=>r.g);
}
export const guideRefusal = "I can explain PixelOS features and its supported controls, but I can't help bypass device, website, school or network restrictions.";
export function restrictedGuide(query:string) {
  return /\b(bypass|circumvent|unblock|override|evade|disable|remove|hide)\b/i.test(query) &&
    /\b(parental|parent|school|firewall|restrictions?|filter|filters|blocked|screen\s*time|device\s*controls?|network\s*controls?|permissions|monitoring)\b/i.test(query);
}

// Only verified sentences may be presented as model-selected instructions.
// The model chooses indices, not executable actions or free-form factual claims.
export function guideSteps(matches: Guide[]): string[] {
  return [...new Set(matches.flatMap(g=>g.text.split(/(?<=[.!?])\s+/)))].slice(0,12);
}
export function selectedGuideSteps(steps: string[], indices: unknown): string {
  if (!Array.isArray(indices) || indices.length<1 || indices.length>3 ||
      indices.some(i=>!Number.isInteger(i) || i<1 || i>steps.length)) return "";
  return [...new Set(indices)].map(i=>steps[i-1]).join(" ");
}
export function parseGuideSelection(text: string): number[] {
  const m=text.trim().match(/^\[?(\d{1,2}(?:\s*,\s*\d{1,2}){0,2})\]?[.!]?$/);
  return m ? m[1].split(",").map(Number) : [];
}
