const paths = {
  Folder:
    "M4 17Q4 11 10 11H24L31 17H55Q60 17 60 22V51Q60 55 55 55H9Q4 55 4 50Z",
  search: "M14 14L21 21M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10",
  wifi: "M2 8Q12 0 22 8M5 12Q12 6 19 12M8 16Q12 12 16 16M11 19H13",
  control:
    "M6 4H18A3 3 0 0 1 18 10H6A3 3 0 0 1 6 4ZM6 14H18A3 3 0 0 1 18 20H6A3 3 0 0 1 6 14ZM6 7H7M17 17H18",
  battery: "M2 6H19V18H2ZM22 11V13M5 9H15V15H5ZM5 12H15",
  pixel: "M4 20V4H16V7H20V14H16V17H10V20ZM10 9V12H14V9Z",
};
function symbol(k) {
  return (
    '<svg viewBox="0 0 24 24" fill="' +
    (k === "pixel" ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
const rect = (x, y, w, h, c, r = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const circle = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const line = (d, c = "white", w = 3, f = "none") =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="${f}"/>`;
const glyph = (t, s = 34, c = "white", y = 44) =>
  `<text x="32" y="${y}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="600" font-size="${s}" fill="${c}">${t}</text>`;
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const palette = [
  "#fe504a",
  "#ffae00",
  "#ffdc00",
  "#45d354",
  "#0acab9",
  "#129afa",
  "#7549dc",
  "#ee479e",
];
const sheet =
  rect(12, 6, 40, 52, "white", 4) +
  times(5, (i) => rect(19, 17 + i * 8, 26, 2, "#abc"));
const lens =
  circle(32, 32, 19, "#444a54") +
  circle(32, 32, 15, "#121932") +
  circle(32, 32, 10, "#223d68") +
  circle(27, 26, 4, "#81c8ff");
const stripes = times(5, (i) =>
  rect(
    12 + i * 9,
    31 - [6, 14, 22, 11, 5][i],
    4,
    2 * [6, 14, 22, 11, 5][i],
    "white",
  ),
);
const art = {
  Finder: [
    "00adff",
    "0061e9",
    line(
      "M35 2H50Q62 2 62 15V49Q62 62 49 62H42L38 36H26Z",
      "none",
      0,
      "#effbff",
    ) + line("M17 17v6M46 17v6M13 40Q31 54 51 39", "#152e44", 2.4),
  ],
  Apps: [
    "fff",
    "cdd4de",
    times(9, (i) =>
      rect(
        11 + (i % 3) * 15,
        11 + Math.floor(i / 3) * 15,
        12,
        12,
        palette[(i * 3) % 8],
        3,
      ),
    ),
  ],
  Safari: [
    "fff",
    "e9edf3",
    circle(32, 32, 26, "#008eff") +
      times(
        32,
        (i) =>
          `<path transform="rotate(${i * 11.25} 32 32)" d="M32 8v${i % 4 ? 3 : 5}" stroke="white"/>`,
      ) +
      line("M50 12L36 36L28 28Z", "none", 0, "#ff302f") +
      line("M14 52L36 36L28 28Z", "none", 0, "white"),
  ],
  Mail: [
    "1266ff",
    "52caff",
    rect(9, 16, 46, 33, "white", 5) +
      line("M10 18L32 35L54 18M10 48L25 31M54 48L39 31", "#318efe", 2),
  ],
  Messages: [
    "70f97c",
    "08bc38",
    line(
      "M16 47C-4 29 14 11 32 12C64 12 63 51 30 51L23 50L12 55Z",
      "none",
      0,
      "white",
    ),
  ],
  Photos: [
    "fff",
    "fff",
    times(
      8,
      (i) =>
        `<ellipse cx="32" cy="18" rx="8" ry="14" fill="${palette[i]}" opacity=".86" transform="rotate(${i * 45} 32 32)"/>`,
    ),
  ],
  Calendar: [
    "fff",
    "f5f5f5",
    glyph(
      new Date().toLocaleDateString("en", { weekday: "short" }).toUpperCase(),
      12,
      "#f33",
      17,
    ) + glyph(new Date().getDate(), 34, "#222", 51),
  ],
  Notes: [
    "ffdb37",
    "ffc800",
    rect(2, 19, 60, 43, "white", 10) +
      rect(2, 18, 60, 14, "white", 0) +
      times(4, (i) => rect(3, 24 + 9 * i, 58, 1, "#ccc")),
  ],
  Reminders: [
    "fff",
    "eee",
    times(
      3,
      (i) =>
        circle(14, 16 + i * 16, 5, palette[i * 3]) +
        rect(24, 16 + i * 16, 30, 2, "#bbb"),
    ),
  ],
  Music: [
    "ff647d",
    "fa0035",
    line("M25 44V19L47 14V40", "white", 4) +
      line("M26 24L46 19", "white", 5) +
      circle(19, 45, 7, "white") +
      circle(41, 41, 7, "white"),
  ],
  Terminal: ["36363b", "08090a", line("M12 17L25 30L12 43M30 44H48")],
  Settings: [
    "ddd",
    "757985",
    circle(32, 32, 26, "#343740") +
      times(
        18,
        (i) =>
          `<path d="M32 7V17" transform="rotate(${20 * i} 32 32)" stroke="#ddd" stroke-width="3"/>`,
      ) +
      circle(32, 32, 17, "#bbb") +
      circle(32, 32, 12, "#444") +
      circle(32, 32, 8, "#999"),
  ],
  Clock: [
    "222",
    "000",
    circle(32, 32, 27, "white") +
      times(
        12,
        (i) =>
          `<path transform="rotate(${i * 30} 32 32)" d="M32 7v4" stroke="black"/>`,
      ) +
      line("M20 21L32 32L46 17", "#222") +
      line("M32 32V53", "orange", 2),
  ],
  Contacts: [
    "e7d8b7",
    "b2976b",
    circle(30, 24, 11, "white") +
      line("M13 51Q30 19 47 51Z", "none", 0, "white") +
      times(3, (i) => rect(54, 9 + i * 15, 7, 14, palette[i * 3])),
  ],
  Calculator: [
    "555",
    "161616",
    rect(10, 9, 44, 11, "#aaa") +
      times(12, (i) =>
        circle(
          14 + (i % 4) * 12,
          28 + Math.floor(i / 4) * 12,
          4.8,
          i % 4 === 3 ? "orange" : "#ddd",
        ),
      ),
  ],
  Weather: [
    "1258e7",
    "57b8ff",
    circle(24, 25, 13, "#ffcf09") +
      circle(37, 35, 13, "white") +
      rect(11, 34, 44, 14, "white", 8),
  ],
  Preview: [
    "82eaff",
    "1456be",
    line("M6 51L23 25L34 42L42 32L58 51Z", "none", 0, "white") +
      circle(40, 24, 12, "#224658aa") +
      line("M47 33L57 48", "#222", 6),
  ],
  "Voice Memos": ["353539", "080808", stripes + rect(30, 8, 4, 46, "red")],
  Camera: ["ddd", "888", lens],
  Movies: ["30296e", "10132e", line("M23 14L51 32L23 50Z", "none", 0, "white")],
  TextEdit: ["eee", "98aabb", sheet + line("M21 51L53 11", "#1c8aff", 6)],
  Sketch: ["ffb655", "ff494c", glyph("✎", 46)],
  Stickies: [
    "ffffab",
    "ffdb35",
    line("M13 22H51M13 32H51M13 42H38", "#cba518"),
  ],
  "Activity Monitor": [
    "333",
    "111",
    line("M5 34H16L23 44L31 12L39 52L44 34H59", "#41ef94"),
  ],
  "Color Meter": [
    "eee",
    "bbb",
    times(
      24,
      (i) =>
        `<path transform="rotate(${15 * i} 32 32)" d="M32 32L28 7H36Z" fill="hsl(${15 * i},90%,55%)"/>`,
    ) + circle(32, 32, 8, "white"),
  ],
  Dictionary: ["d05353", "921722", glyph("Aa", 30)],
  Converter: ["67d7fa", "4750ca", glyph("⇄")],
  "System Guide": ["ffb553", "f16800", glyph("?")],
  Wallpaper: ["5ed9ff", "303a9e", line("M8 49L24 20L48 49M35 37L44 25L57 49")],
  Trash: [
    "ddd",
    "9aa5ac",
    rect(12, 14, 40, 42, "#fff9", 6) +
      times(4, (i) => rect(18 + i * 8, 18, 3, 33, "#999")) +
      rect(9, 10, 46, 5, "white"),
  ],
  Folder: [
    "",
    "",
    line(paths.Folder, "#58bded", 1, "#5dc2f9") +
      rect(6, 19, 52, 31, "white", 3) +
      rect(3, 22, 58, 34, "#55bff3", 4) +
      rect(4, 22, 56, 3, "#98e1ff"),
  ],
  Document: ["", "", sheet],
};
let serial = 0;
function icon(name) {
  const [a, b, s] = art[name] || art.Document,
    id = "g" + serial++;
  return `<svg aria-hidden="true" class="ico" viewBox="0 0 64 64">${a ? `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#${a}"/><stop offset="1" stop-color="#${b}"/></linearGradient></defs>${rect(2, 2, 60, 60, "url(#" + id + ")", 14)}` : ""}${s}${a ? '<rect x="2" y="2" width="60" height="60" rx="14" stroke="#ffffff66" fill="none"/>' : ""}</svg>`;
}
