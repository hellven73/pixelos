function scenery() {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 480" width="960" height="480"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#5078bf"/><stop offset=".38" stop-color="#feaea1"/><stop offset=".61" stop-color="#ffe7ad"/><stop offset="1" stop-color="#3067ac"/></linearGradient></defs><rect width="960" height="480" fill="url(#sky)"/>' +
    circle(658, 194, 50, "#ffefc1");
  for (let j = 0; j < 5; j++) {
    let points = [];
    for (let i = 0; i <= 320; i++) {
      let x = i * 3,
        h =
          230 +
          j * 28 +
          Math.sin(i * 0.051 + j) * 24 +
          Math.sin(i * 0.13) * 7 +
          rand() * 7 -
          Math.abs(i - 195) * 0.55;
      if (j < 2) h -= Math.max(0, 120 - Math.abs(i - 122 + j * 21) * 3);
      points.push(x + "," + h.toFixed());
    }
    svg +=
      '<polygon fill="' +
      ["#b47993", "#805c84", "#484775", "#243857", "#132c47"][j] +
      '" points="0,480 ' +
      points.join(" ") +
      ' 960,480"/>';
  }
  svg += '<path fill="#6787af" d="M233 351H745L960 480H0Z"/>';
  for (let i = 0; i < 200; i++)
    svg += rect(
      260 + rand() * 470,
      352 + rand() * 125,
      rand() * 65,
      rand() * 3,
      rand() > 0.5 ? "#ffcfb373" : "#25476b77",
    );
  for (let i = 0; i < 160; i++) {
    let x = rand() * 960,
      h = Math.max(0, (Math.abs(x - 493) - 180) * rand() * 0.84);
    if (h > 0)
      svg +=
        '<path fill="#091c32" d="M' +
        x +
        " " +
        (480 - h) +
        "l-" +
        h * 0.14 +
        " " +
        h +
        "h" +
        h * 0.28 +
        'Z"/>';
  }
  return (
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg + "</svg>")
  );
}
const alpine = scenery();
const walls = ["Emerald glass", "Alpine dusk", "Aurora", "Blue hour"];
const backgrounds = [
  "",
  'url("' + alpine + '") center/cover',
  "radial-gradient(ellipse at 80% 90%,#1affab,transparent 59%),linear-gradient(155deg,#2c0443,#4933af,#051233)",
  "radial-gradient(ellipse at 30% 95%,#6adaff,transparent 47%),linear-gradient(132deg,#11297c,#218cff,#090c33)",
];
function apply() {
  document.body.classList.toggle("dark", !!prefs.dark);
  document.body.classList.toggle("still", !!prefs.still);
  let wall = $("#wall");
  wall.classList.toggle("alt", !!prefs.wall);
  wall.style.background = backgrounds[prefs.wall] || "";
  $("#shade").style.opacity = 1 - prefs.brightness / 100;
  dock.style.setProperty("--size", prefs.size + "px");
  all("audio,video").forEach((m) => (m.volume = prefs.volume / 100));
  $("#widgets").hidden = !!prefs.noWidgets;
  save();
}
function widgets() {
  let grid = $("#widgets");
  grid.replaceChildren();
  let d = new Date(),
    cal = btn(grid, "", () => launch("Calendar"), "widget glass");
  el("strong", cal).textContent = d
    .toLocaleDateString("en", { month: "long" })
    .toUpperCase();
  monthGrid(cal, d);
  let weather = btn(grid, "", () => launch("Weather"), "widget weather"),
    a = data.weather;
  weather.innerHTML =
    "<span>" +
    esc(a?.city || "Sydney") +
    " ➤</span><b>" +
    (a?.temp ?? 17) +
    '°</b><div class="spacer"></div><span style="font-size:1.7em;color:#ffdc37">' +
    (!a || a.label === "Clear" ? "☀" : "☁") +
    "</span><span>" +
    (a?.label || "Clear · Sample") +
    "</span>";
  let photo = btn(grid, "", () => launch("Photos"), "widget");
  photo.id = "landscape";
  photo.style.backgroundImage =
    'linear-gradient(transparent 58%,#07121d8c),url("' + alpine + '")';
  photo.innerHTML =
    '<small>PHOTOS</small><b style="font-size:1.36em;margin-top:4px">Alpine dusk</b>';
}
function toggle(p, label, key) {
  let b = btn(p, "", () => {
    prefs[key] = !prefs[key];
    apply();
    draw();
  });
  function draw() {
    b.textContent = label + "   " + (prefs[key] ? "On" : "Off");
    b.classList.toggle("selected", !!prefs[key]);
  }
  draw();
}
function slider(p, label, key, min, max) {
  let row = el("label", p, "row");
  row.textContent = label;
  let e = field(row, label, prefs[key], "range", "spacer");
  e.min = min;
  e.max = max;
  e.value = prefs[key];
  e.oninput = () => {
    prefs[key] = +e.value;
    apply();
  };
}
function controls(p) {
  let r = el("div", p, "row");
  toggle(r, "Dark mode", "dark");
  toggle(r, "Focus", "focus");
  el("hr", p);
  slider(p, "Brightness", "brightness", 25, 100);
  slider(p, "Volume", "volume", 0, 100);
}
function switches(p) {
  title(p, "Local profiles");
  for (let name of people)
    btn(
      p,
      name,
      () => {
        if (name !== profile) switchUser(name);
      },
      name === profile ? "selected" : "",
    );
  let form = el("form", p, "tools"),
    name = field(form, "New profile", "", "text", "spacer");
  btn(form, "Add", null, "primary");
  form.onsubmit = (e) => {
    e.preventDefault();
    if (name.value.trim()) switchUser(name.value.trim());
  };
  para(
    p,
    "Switching closes all windows. Profiles share a browser and are not password protected.",
  );
}
apps.Settings = (p) => {
  let [side, right] = split(p);
  right.className = "pad";
  function page(k) {
    right.replaceChildren();
    title(right, k);
    if (k === "Appearance") {
      controls(right);
      slider(right, "Dock size", "size", 33, 67);
      toggle(right, "Reduce motion", "still");
      toggle(right, "Hide widgets", "noWidgets");
      btn(right, "Choose wallpaper…", () => launch("Wallpaper"));
    }
    if (k === "Profiles") switches(right);
    if (k === "Storage") {
      para(
        right,
        "Profile size " +
          (new Blob([JSON.stringify(data)]).size / 1024).toFixed(1) +
          " KiB. Browser data may be cleared by your browser.",
      );
      btn(
        right,
        "Export profile JSON",
        () => exportText(profile + ".json", JSON.stringify(data, null, 2)),
        "primary",
      );
    }
    if (k === "About") {
      para(
        right,
        "PixelOS Desktop\nA local-first browser workspace for personal use.",
      );
      btn(right, "Open System Guide", () => launch("System Guide"));
    }
  }
  for (let k of ["Appearance", "Profiles", "Storage", "About"])
    btn(side, k, () => page(k));
  page("Appearance");
};
apps.Wallpaper = (p) => {
  p.classList.add("pad");
  title(p, "Wallpapers");
  let grid = el("div", p);
  grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:12px";
  walls.forEach((name, i) => {
    let b = btn(grid, name, () => {
      prefs.wall = i;
      apply();
      toast(name);
    });
    b.style.cssText =
      "height:145px;color:white;font-weight:bold;text-shadow:0 1px 5px black;background:" +
      (backgrounds[i] ||
        "linear-gradient(90deg,#051326,#08e7c6 32%,#072357 35%,black)");
  });
};
apps["System Guide"] = (p) => {
  p.classList.add("pad");
  title(p, "Welcome to PixelOS");
  para(
    p,
    "Click the coloured grid in the Dock to browse apps. Click a title bar and drag to move a window. Resize at the lower right. Double-click the title bar to zoom. Use Window to restore any minimized app.\n\nRight-click a file for actions. Drop desktop files onto folders or Finder locations. Import text and small files with Finder. Large media plays directly in its app.\n\nCommand or Control with M minimizes, S saves in TextEdit, K opens search, and comma opens Settings. Alt + Space opens Apps. Escape dismisses menus. Browser shortcuts may take priority.\n\nProfiles are local. Mail and Messages are simulations. Safari can only embed sites that allow it. Click the date for notifications.",
  );
  btn(p, "Browse Apps", () => launcher(true), "primary");
};
function launcher(large = false) {
  let p = popup(
    innerWidth / 2 - Math.min(large ? 380 : 230, innerWidth * 0.48),
    Math.max(37, innerHeight * 0.105),
    large ? "launch" : "",
  );
  if (!large) {
    p.style.width = "460px";
    p.style.left = Math.max(6, (innerWidth - 460) / 2) + "px";
  }
  let q = field(p, "Search apps and files", "", "search"),
    list = el("div", p, large ? "grid" : "");
  q.oninput = draw;
  function draw() {
    list.replaceChildren();
    function result(name, ico, fn) {
      let b = btn(list, "", () => {
        hide();
        fn();
      });
      b.innerHTML = icon(ico) + "<span>" + esc(name) + "</span>";
    }
    let term = q.value.trim().toLowerCase();
    for (let n of Object.keys(apps).sort())
      if (n.toLowerCase().includes(term)) result(n, n, () => launch(n));
    if (term)
      for (let f of data.files)
        if (!within(f.id, "Trash") && f.name.toLowerCase().includes(term))
          result(f.name, f.folder ? "Folder" : "Document", () => view(f));
    if (!list.children.length) para(list, "No results");
  }
  draw();
  q.focus();
  q.onkeydown = (e) => {
    if (e.key === "Enter") $("button", list)?.click();
  };
}
function menu(x, entries, y) {
  let p = popup(x, y);
  for (let [label, fn] of entries)
    btn(p, label, () => {
      hide();
      fn();
    });
}
function center() {
  let p = popup();
  title(p, "Control Center");
  controls(p);
  btn(p, "System Settings…", () => launch("Settings"));
}
function notifications() {
  let p = popup(innerWidth - 350);
  title(p, "Notifications");
  if (!data.alerts.length) para(p, "No notifications");
  data.alerts.forEach((t) => para(p, t));
  btn(p, "Clear All", () => {
    data.alerts = [];
    save();
    hide();
  });
}
function bar() {
  let p = $("#bar");
  function action(label, fn, cls = "") {
    let b = btn(p, "", () => fn(b.offsetLeft), cls);
    b.innerHTML = label;
    return b;
  }
  action(symbol("pixel"), (x) =>
    menu(x, [
      ["About PixelOS", () => launch("System Guide")],
      ["System Settings…", () => launch("Settings")],
      ["All Apps", () => launcher(true)],
      ["PixelOS Classic", () => classic()],
      ["Switch Profile…", () => switches(popup(12))],
      ["Show Desktop", showDesktop],
    ]),
  ).ariaLabel = "PixelOS menu";
  action('<b id="current">PixelOS</b>', (x) =>
    menu(
      x,
      active
        ? [
            ["About " + active, () => launch("System Guide")],
            ["Quit " + active, () => closeApp()],
          ]
        : [
            ["Open Finder", () => launch("Finder")],
            ["Applications", () => launcher(true)],
          ],
    ),
  );
  action(
    "File",
    (x) =>
      menu(x, [
        ["New Text Document", () => launch("TextEdit")],
        [
          "New Folder",
          () => create(prompt("Folder name"), "Desktop", { folder: true }),
        ],
        [
          "Import to Desktop",
          () => pick("", (f) => importFile(f, "Desktop"), true),
        ],
        ["Close Window", () => closeApp()],
      ]),
    "wide",
  );
  action(
    "Edit",
    (x) =>
      menu(
        x,
        ["Undo", "Redo", "Cut", "Copy", "SelectAll"].map((t) => [
          t,
          () => {
            editing?.focus();
            document.execCommand(t);
          },
        ]),
      ),
    "wide",
  );
  action(
    "View",
    (x) =>
      menu(x, [
        ["Show Desktop", showDesktop],
        ["Change Wallpaper", () => launch("Wallpaper")],
        [
          "Toggle Dark Mode",
          () => {
            prefs.dark = !prefs.dark;
            apply();
          },
        ],
      ]),
    "wide",
  );
  action(
    "Go",
    (x) =>
      menu(
        x,
        ["Home", "Desktop", "Documents", "Downloads", "Pictures"].map((n) => [
          n,
          () => launch("Finder", n),
        ]),
      ),
    "wide",
  );
  action(
    "Window",
    (x) =>
      menu(x, [
        ["Minimize", () => mini()],
        ["Zoom", () => zoom()],
        ...Array.from(running, ([n, w]) => [
          (w.hidden ? "◇ " : "") + n,
          () => launch(n),
        ]),
      ]),
    "wide",
  );
  action("Help", () => launch("System Guide"), "wide");
  el("div", p, "spacer");
  action(
    symbol("wifi"),
    () => toast(navigator.onLine ? "Browser reports online" : "Offline"),
    "wide",
  ).ariaLabel = "Connection";
  let bat = action(
    symbol("battery"),
    () => toast("Battery status unavailable"),
    "wide",
  );
  bat.ariaLabel = "Battery";
  bat.hidden = true;
  navigator
    .getBattery?.()
    .then((a) => {
      bat.hidden = false;
      bat.onclick = () =>
        toast(
          Math.round(a.level * 100) + "%" + (a.charging ? " · Charging" : ""),
        );
    })
    .catch(() => {});
  action(symbol("search"), () => launcher()).ariaLabel = "Search";
  action(symbol("control"), center).ariaLabel = "Control Center";
  let clock = action("", notifications);
  clock.ariaLabel = "Notifications";
  let last = "";
  function tick() {
    let d = new Date();
    clock.textContent = d
      .toLocaleString("en-AU", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
      .replaceAll(",", "");
    if (day() !== last) {
      last = day();
      widgets();
    }
  }
  tick();
  setInterval(tick, 15000);
}
function showDesktop() {
  running.forEach((w) => (w.hidden = true));
  focusApp("");
}
function classic(app) {
  const target = new URL(parent.location.href);
  target.search = "?view=classic";
  target.hash = "";
  if (app) target.searchParams.set("app",app);
  parent.location.assign(target.href);
}
art["Pixel Apps"]=["1b4054","081221",line("M18 51V13H40L49 22V34L41 41H29V51ZM29 23V31H38V23Z","none",0,"#3ee8e8")];
apps["Pixel Apps"]=p=>{
  const box=el("div",p,"pad");
  title(box,"Pixel Apps");
  para(box,"Open your original PixelOS apps and saved workspace in Classic. Use the Classic system menu to return.");
  btn(box,"Open PixelOS Classic",()=>classic(),"primary");
  const q=field(box,"Find an app","","search");
  const list=el("div",box,"list");
  function draw(){
    list.replaceChildren();
    for(const a of pixelCatalog)if(a.name.toLowerCase().includes(q.value.toLowerCase()))
      btn(list,a.name,()=>classic(a.id));
  }
  q.oninput=draw;
  draw();
};
function dockBar() {
  for (let name of [
    "Finder",
    "Apps",
    "Safari",
    "Messages",
    "Mail",
    "Photos",
    "Calendar",
    "Contacts",
    "Reminders",
    "Notes",
    "Music",
    "Movies",
    "Clock",
    "Calculator",
    "Terminal",
    "Settings",
    "Pixel Apps",
    "|",
    "Folder",
    "Trash",
  ]) {
    if (name === "|") {
      el("hr", dock);
      continue;
    }
    let b = btn(
      dock,
      "",
      () =>
        name === "Apps"
          ? launcher(true)
          : name === "Folder"
            ? launch("Finder", "Downloads")
            : launch(name),
      [
        "Finder",
        "Apps",
        "Safari",
        "Mail",
        "Photos",
        "Notes",
        "Pixel Apps",
        "Trash",
      ].includes(name)
        ? ""
        : "wide",
    );
    b.ariaLabel = name === "Folder" ? "Downloads" : name;
    b.innerHTML = icon(name);
    if (name === "Trash" || name === "Folder") dropZone(b, b.ariaLabel);
  }
}
let editing;
document.addEventListener("focusin", (e) => {
  if (e.target.matches("textarea,input")) editing = e.target;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    hide();
    return;
  }
  if (e.altKey && e.code === "Space") {
    e.preventDefault();
    launcher(true);
    return;
  }
  if (!e.metaKey && !e.ctrlKey) return;
  let fn = {
    m: () => mini(),
    k: () => launcher(),
    ",": () => launch("Settings"),
    s: () => running.get(active)?.save?.(),
    w: () => closeApp(),
  }[e.key.toLowerCase()];
  if (fn) {
    e.preventDefault();
    fn();
  }
});
$("#desk").oncontextmenu = (e) => {
  e.preventDefault();
  menu(
    e.clientX,
    [
      ["New Folder", () => create(prompt("Name"), "Desktop", { folder: true })],
      ["Change Wallpaper…", () => launch("Wallpaper")],
      ["Desktop Settings…", () => launch("Settings")],
    ],
    Math.min(e.clientY, innerHeight - 148),
  );
};
$("#desk").onpointerdown = (e) => {
  if (!e.target.closest("button")) focusApp("");
};
dropZone($("#desk"), "Desktop");
bar();
if(data.release!=="desktop-1"){
  data.release="desktop-1";
  notify("PixelOS Desktop • New Dock, Finder, widgets and 29 apps. Open Pixel Apps for your original workspace.");
}
dockBar();
desktopFiles();
apply();
if (volatile)
  toast("Browser storage unavailable. This session may be temporary.");
