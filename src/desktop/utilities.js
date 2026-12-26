apps.Calculator = (p) => {
  p.style.cssText = "background:#262628;color:white;padding:15px";
  let screen = el("div", p),
    a = null,
    op = "",
    fresh = true;
  screen.style.cssText =
    "font:300 43px Arial;text-align:right;overflow:auto;padding:10px";
  screen.textContent = "0";
  let keys = el("div", p);
  keys.style.cssText =
    "display:grid;grid-template-columns:repeat(4,1fr);gap:8px";
  function press(k) {
    let n = Number(screen.textContent);
    if (k === "AC") {
      a = null;
      op = "";
      screen.textContent = "0";
      fresh = true;
    } else if (k === "±" || k === "%")
      screen.textContent = String(k === "±" ? -n : n / 100);
    else if (/[0-9.]/.test(k)) {
      if (fresh) {
        screen.textContent = "0";
        fresh = false;
      }
      if (k === "." && screen.textContent.includes(".")) return;
      screen.textContent =
        (screen.textContent === "0" && k !== "." ? "" : screen.textContent) + k;
    } else {
      if (op && !fresh) {
        let z = { "+": a + n, "−": a - n, "×": a * n, "÷": a / n }[op];
        screen.textContent = Number.isFinite(z)
          ? String(+z.toPrecision(12))
          : "Error";
      }
      a = Number(screen.textContent);
      fresh = true;
      op = k === "=" ? "" : k;
    }
  }
  for (let k of "AC ± % ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 . =".split(" ")) {
    let b = btn(keys, k, () => press(k));
    b.style.cssText =
      "font-size:22px;border-radius:35px;height:54px;background:" +
      ("÷×−+=".includes(k) ? "#f89413" : "#565659");
    if (k === "0") b.style.gridColumn = "span 2";
  }
};
apps.Calculator.size = [326, 466];
apps.Clock = (p, arg, w) => {
  p.classList.add("pad");
  let now = el("h1", p),
    zone = "Australia/Sydney";
  select(
    p,
    [
      "Australia/Sydney",
      "Asia/Shanghai",
      "Europe/London",
      "America/New_York",
      "UTC",
    ],
    zone,
    (x) => {
      zone = x;
      tick();
    },
  );
  title(p, "Stopwatch");
  let output = el("h1", p),
    start = 0,
    total = 0;
  btn(
    p,
    "Start / Pause",
    () => {
      if (start) {
        total += Date.now() - start;
        start = 0;
      } else start = Date.now();
    },
    "primary",
  );
  btn(p, "Reset", () => {
    start = total = 0;
  });
  title(p, "Timer");
  let min = field(p, "Minutes", "5", "number"),
    end = 0,
    count = el("p", p);
  btn(
    p,
    "Start timer",
    () => {
      if (+min.value > 0) end = Date.now() + min.value * 60000;
    },
    "primary",
  );
  btn(p, "Cancel", () => (end = 0));
  function tick() {
    now.textContent = new Date().toLocaleTimeString("en", { timeZone: zone });
    output.textContent =
      ((total + (start ? Date.now() - start : 0)) / 1000).toFixed(1) + " s";
    if (end && end <= Date.now()) {
      end = 0;
      notify("Your timer has finished.");
    }
    count.textContent = end
      ? Math.ceil((end - Date.now()) / 1000) + " seconds left"
      : "";
  }
  tick();
  let t = setInterval(tick, 200);
  w.cleanup = () => clearInterval(t);
};
apps.Converter = (p) => {
  p.classList.add("pad");
  title(p, "Unit Converter");
  const groups = {
    Length: { metres: 1, kilometres: 1000, miles: 1609.344, feet: 0.3048 },
    Weight: { grams: 1, kilograms: 1000, pounds: 453.59237 },
    Time: { seconds: 1, minutes: 60, hours: 3600, days: 86400 },
    Storage: { bytes: 1, KiB: 1024, MiB: 1048576, GiB: 1073741824 },
  };
  let group = select(p, Object.keys(groups), "Length", draw),
    area = el("div", p, "pad");
  function draw() {
    area.replaceChildren();
    let obj = groups[group.value],
      units = Object.keys(obj),
      q = field(area, "Value", "1", "number"),
      a = select(area, units, units[0], calc),
      b = select(area, units, units[1], calc),
      out = el("h2", area);
    function calc() {
      out.textContent =
        +((+q.value * obj[a.value]) / obj[b.value]).toPrecision(10) +
        " " +
        b.value;
    }
    q.oninput = calc;
    calc();
  }
  draw();
};
apps["Color Meter"] = (p) => {
  p.classList.add("pad");
  let picker = field(p, "Colour", "#0a84ff", "color");
  picker.style.cssText = "width:100%;height:170px";
  let hex = field(p, "Hex"),
    rgb = el("p", p),
    saved = (data.colors ??= []),
    tray = el("div", p, "row");
  function draw() {
    hex.value = picker.value;
    rgb.textContent =
      "rgb(" +
      picker.value
        .slice(1)
        .match(/../g)
        .map((v) => parseInt(v, 16))
        .join(", ") +
      ")";
    tray.replaceChildren();
    for (let v of saved) {
      let b = btn(tray, v, () => {
        picker.value = v;
        draw();
      });
      b.style.borderBottom = "9px solid " + v;
    }
  }
  picker.oninput = draw;
  hex.onchange = () => {
    picker.value = hex.value;
    draw();
  };
  btn(p, "Save swatch", () => {
    saved.push(picker.value);
    save();
    draw();
  });
  draw();
};
apps["Activity Monitor"] = (p, arg, w) => {
  p.classList.add("pad");
  function draw() {
    if (w.hidden) return;
    p.replaceChildren();
    title(p, "PixelOS processes");
    para(
      p,
      running.size +
        " windows • " +
        (new Blob([JSON.stringify(data)]).size / 1024).toFixed(1) +
        " KiB profile data",
    );
    for (let [n, other] of running) {
      let r = el("div", p, "row");
      el("b", r, "spacer").textContent = n;
      el("small", r).textContent =
        (other.hidden ? "Minimized" : "Visible") +
        " · " +
        other.querySelectorAll("*").length +
        " elements";
      btn(r, "Show", () => focusApp(n));
      if (n !== "Activity Monitor")
        btn(r, "Quit", () => {
          closeApp(n);
          draw();
        });
    }
  }
  draw();
  let t = setInterval(draw, 2500);
  w.cleanup = () => clearInterval(t);
};
apps.Dictionary = (p) => {
  p.classList.add("pad");
  title(p, "English Dictionary");
  let form = el("form", p, "row"),
    q = field(form, "Search a word");
  btn(form, "Look up", null, "primary");
  let out = el("div", p);
  para(
    out,
    "Online lookup via dictionaryapi.dev. Try “pixel”, “desktop” or “window” offline.",
  );
  form.onsubmit = async (e) => {
    e.preventDefault();
    let term = q.value.toLowerCase().trim();
    if (!term) return;
    let fallback = {
      pixel: "One picture element in a digital image.",
      desktop: "The main workspace of a graphical interface.",
      window: "A rectangular area in which an application displays content.",
    };
    out.textContent = "Looking up…";
    try {
      let r = await fetch(
        "https://api.dictionaryapi.dev/api/v2/entries/en/" +
          encodeURIComponent(term),
        { signal: AbortSignal.timeout(6000) },
      );
      let [d] = await r.json();
      out.replaceChildren();
      title(out, d.word);
      for (let m of d.meanings) {
        el("b", out).textContent = m.partOfSpeech;
        for (let a of m.definitions.slice(0, 3)) para(out, a.definition);
      }
    } catch {
      out.textContent = Object.hasOwn(fallback, term)
        ? fallback[term]
        : "No entry found or network unavailable.";
    }
  };
};
apps.Weather = (p) => {
  p.classList.add("pad");
  let form = el("form", p, "row"),
    q = field(form, "City", data.weather?.city || "Sydney");
  btn(form, "Update", null, "primary");
  let box = el("div", p);
  function draw() {
    box.replaceChildren();
    let a = data.weather;
    title(box, (a?.city || "Sydney") + "   " + (a?.temp ?? 17) + "°");
    para(
      box,
      a
        ? new Date(a.at).toLocaleString() + " · Open-Meteo"
        : "Sample weather. Update to request a forecast from Open-Meteo.",
    );
    for (let row of a?.days || []) para(box, row);
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    box.textContent = "Updating…";
    try {
      let r = await fetch(
        "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" +
          encodeURIComponent(q.value),
        { signal: AbortSignal.timeout(8000) },
      );
      let [c] = (await r.json()).results;
      let res = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=" +
          c.latitude +
          "&longitude=" +
          c.longitude +
          "&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto",
        { signal: AbortSignal.timeout(8000) },
      );
      let { current, daily } = await res.json(),
        code = current.weather_code;
      data.weather = {
        city: c.name,
        temp: Math.round(current.temperature_2m),
        at: Date.now(),
        label:
          code === 0
            ? "Clear"
            : code < 4
              ? "Cloudy"
              : code < 50
                ? "Fog"
                : code < 70
                  ? "Rain"
                  : code < 80
                    ? "Snow"
                    : code < 95
                      ? "Showers"
                      : "Storms",
        days: daily.time.map(
          (t, i) =>
            t +
            "      " +
            daily.temperature_2m_min[i] +
            "° – " +
            daily.temperature_2m_max[i] +
            "°",
        ),
      };
      save();
      draw();
      widgets();
    } catch {
      draw();
      para(box, "Unable to update. Check your connection and city name.");
    }
  };
  draw();
};
