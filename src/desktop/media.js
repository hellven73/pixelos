apps.Safari = (p) => {
  let tabs = [],
    current,
    marks = (data.marks ??= []);
  p.classList.add("stack");
  let bar = el("div", p, "tools"),
    strip = el("div", p, "tools"),
    content = el("div", p, "fill");
  function go(url) {
    if (!url) return;
    if (!url.includes(".") && !url.includes("://"))
      url = "https://www.google.com/search?q=" + encodeURIComponent(url);
    try {
      let u = new URL(url.includes("://") ? url : "https://" + url);
      if (!["https:", "http:"].includes(u.protocol)) throw Error();
      url = u.href;
    } catch {
      return toast("Enter a valid web address");
    }
    current.urls.splice(++current.i, Infinity, url);
    draw();
  }
  function add() {
    current = { urls: [""], i: 0 };
    tabs.push(current);
    draw();
  }
  function draw() {
    strip.replaceChildren();
    bar.replaceChildren();
    content.replaceChildren();
    for (let t of tabs) {
      let u = t.urls[t.i];
      btn(
        strip,
        u ? new URL(u).hostname.slice(0, 18) : "Start Page",
        () => {
          current = t;
          draw();
        },
        current === t ? "selected" : "",
      );
      btn(strip, "×", () => {
        tabs.splice(tabs.indexOf(t), 1);
        if (!tabs.length) return add();
        if (t === current) current = tabs.at(-1);
        draw();
      });
    }
    btn(strip, "+", add);
    let t = current,
      u = t.urls[t.i];
    btn(bar, "‹", () => {
      if (t.i) {
        t.i--;
        draw();
      }
    });
    btn(bar, "›", () => {
      if (t.i + 1 < t.urls.length) {
        t.i++;
        draw();
      }
    });
    btn(bar, "↻", draw);
    let address = field(bar, "Search or enter website", u, "text", "spacer");
    address.onkeydown = (e) => {
      if (e.key === "Enter") go(address.value.trim());
    };
    btn(bar, "Go", () => go(address.value.trim()));
    btn(bar, "Home", add);
    if (u) {
      btn(bar, marks.includes(u) ? "★" : "☆", () => {
        if (marks.includes(u)) marks.splice(marks.indexOf(u), 1);
        else marks.push(u);
        save();
        draw();
      });
      content.className = "fill stack";
      let msg = el("small", content, "tools");
      msg.textContent = "Some sites block embedding.";
      let link = el("a", msg);
      link.href = u;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open externally";
      let frame = el("iframe", content, "fill");
      frame.sandbox = "allow-forms allow-scripts";
      frame.referrerPolicy = "no-referrer";
      frame.src = u;
    } else {
      content.className = "fill pad list";
      title(content, "Favourites");
      for (let url of [
        ...new Set([
          ...marks,
          "https://example.org/",
          "https://en.wikipedia.org/",
        ]),
      ])
        btn(content, url, () => go(url));
      address.focus();
    }
  }
  add();
};
function mediaFile(f) {
  return { name: f.name, url: URL.createObjectURL(f) };
}
function release(list) {
  for (let f of list)
    if (f.url?.startsWith("blob:")) URL.revokeObjectURL(f.url);
}
for (let kind of ["Music", "Movies", "Photos"]) {
  apps[kind] = (p, id, w) => {
    let type = { Music: "audio", Movies: "video", Photos: "image" }[kind],
      list = data.files.filter(
        (f) => f.type?.startsWith(type + "/") && !within(f.id, "Trash"),
      ),
      index = Math.max(0, list.indexOf(file(id)));
    if (kind === "Photos") list.push({ name: "Alpine dusk", url: alpine });
    let box = el("div", p, "stack"),
      bar = el("div", box, "tools"),
      view = el("div", box, "fill pad"),
      tray = el("div", box, "tools");
    tray.style.cssText = "max-height:110px;overflow:auto";
    btn(
      bar,
      "Add " + kind,
      () =>
        pick(
          type + "/*",
          (f) => {
            list.push(mediaFile(f));
            index = list.length - 1;
            draw();
          },
          true,
        ),
      "primary",
    );
    btn(bar, "Previous", () => step(-1));
    btn(bar, "Next", () => step(1));
    function step(n, play = false) {
      if (list.length) {
        index = (index + n + list.length) % list.length;
        draw(play);
      }
    }
    function draw(play = false) {
      $("audio,video", view)?.pause();
      view.replaceChildren();
      tray.replaceChildren();
      let f = list[index];
      if (!f) {
        view.innerHTML =
          '<div style="width:92px;margin:50px auto 10px">' +
          icon(kind) +
          "</div>";
        title(view, "Your library");
        para(
          view,
          "Choose local " +
            type +
            " files to start. Large files play directly from your device for this session.",
        );
        return;
      }
      title(view, f.name);
      let m = el(type === "image" ? "img" : type, view);
      m.src = f.url;
      m.style.cssText =
        "width:100%;max-height:calc(100% - 65px);object-fit:contain";
      m.controls = true;
      m.volume = prefs.volume / 100;
      if (type !== "image") {
        m.onended = () => {
          if (index + 1 < list.length) step(1, true);
        };
        if (play) m.play().catch(() => {});
      } else m.onclick = () => launch("Preview", { url: f.url });
      for (let [i, t] of list.entries()) {
        let b = btn(
          tray,
          t.name,
          () => {
            index = i;
            draw();
          },
          i === index ? "selected" : "",
        );
        if (type === "image") {
          let img = new Image();
          img.src = t.url;
          img.width = 45;
          b.prepend(img);
        }
      }
    }
    draw();
    w.cleanup = () => {
      $("audio,video", p)?.pause();
      release(list);
    };
  };
}
apps.Preview = (p, arg, w) => {
  let bar = el("div", p, "tools"),
    img = el("img", p),
    urls = [],
    scale = 1,
    rot = 0;
  img.style.cssText =
    "display:block;margin:30px auto;max-height:65%;transition:transform .15s";
  img.src = arg?.url || file(arg)?.url || alpine;
  function apply() {
    img.style.transform = "rotate(" + rot + "deg) scale(" + scale + ")";
  }
  btn(bar, "Open", () =>
    pick("image/*", (f) => {
      let t = mediaFile(f);
      urls.push(t);
      img.src = t.url;
      rot = 0;
      scale = 1;
      apply();
    }),
  );
  btn(bar, "−", () => {
    scale = Math.max(0.2, scale - 0.2);
    apply();
  });
  btn(bar, "+", () => {
    scale += 0.2;
    apply();
  });
  btn(bar, "Rotate", () => {
    rot += 90;
    apply();
  });
  btn(bar, "Export PNG", () => {
    let c = document.createElement("canvas"),
      flip = rot % 180;
    c.width = flip ? img.naturalHeight : img.naturalWidth;
    c.height = flip ? img.naturalWidth : img.naturalHeight;
    let ctx = c.getContext("2d");
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    download("Preview.png", c.toDataURL());
  });
  w.cleanup = () => release(urls);
};
apps.Sketch = (p) => {
  let tools = el("div", p, "tools"),
    color = field(tools, "Brush", "#057ff5", "color"),
    size = field(tools, "Size", "7", "range");
  size.max = 45;
  size.min = 1;
  let c = el("canvas", p);
  c.width = 960;
  c.height = 520;
  c.style.cssText = "width:100%;touch-action:none;background:white";
  let ctx = c.getContext("2d");
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  function clear() {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
  }
  clear();
  let undo = [];
  function point(e) {
    let r = c.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * 960) / r.width,
      ((e.clientY - r.top) * 520) / r.height,
    ];
  }
  c.onpointerdown = (e) => {
    undo.push(ctx.getImageData(0, 0, 960, 520));
    if (undo.length > 8) undo.shift();
    c.setPointerCapture(e.pointerId);
    ctx.strokeStyle = color.value;
    ctx.lineWidth = +size.value;
    ctx.beginPath();
    ctx.moveTo(...point(e));
    ctx.lineTo(...point(e));
    ctx.stroke();
    c.onpointermove = (v) => {
      ctx.lineTo(...point(v));
      ctx.stroke();
    };
  };
  c.onlostpointercapture = () => (c.onpointermove = null);
  btn(tools, "Undo", () => {
    if (undo.length) ctx.putImageData(undo.pop(), 0, 0);
  });
  btn(tools, "Clear", clear);
  btn(tools, "Save", () => {
    create("Sketch.png", "Pictures", { url: c.toDataURL(), type: "image/png" });
    toast("Saved in Pictures");
  });
  btn(tools, "Export", () => download("Sketch.png", c.toDataURL()));
};
for (let kind of ["Camera", "Voice Memos"])
  apps[kind] = (p, arg, w) => {
    let stream,
      rec,
      urls = [],
      video = kind === "Camera",
      bar = el("div", p, "tools"),
      list = el("div", p, "pad"),
      feed = video ? el("video", list) : null;
    if (feed) {
      feed.muted = true;
      feed.autoplay = true;
      feed.playsInline = true;
      feed.style.maxHeight = "260px";
    }
    function stop() {
      if (rec?.state === "recording") rec.stop();
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      start.disabled = false;
    }
    let start = btn(
      bar,
      video ? "Start Camera" : "Record",
      async () => {
        try {
          start.disabled = true;
          stream = await navigator.mediaDevices.getUserMedia({
            video,
            audio: !video,
          });
          if (!w.isConnected) return stop();
          if (feed) {
            feed.srcObject = stream;
            return;
          }
          rec = new MediaRecorder(stream);
          let chunks = [];
          rec.ondataavailable = (e) => chunks.push(e.data);
          rec.onstop = () => {
            if (!w.isConnected) return;
            let a = el("audio", list);
            a.controls = true;
            let f = mediaFile(new Blob(chunks, { type: chunks[0]?.type }));
            urls.push(f);
            a.src = f.url;
            btn(list, "Download", () =>
              download(
                chunks[0]?.type.includes("mp4") ? "Memo.m4a" : "Memo.webm",
                f.url,
              ),
            );
            el("hr", list);
          };
          rec.start();
        } catch {
          stop();
          toast("Device unavailable. Check browser permissions and HTTPS.");
        }
      },
      "primary",
    );
    if (video)
      btn(bar, "Take Photo", () => {
        if (!feed.videoWidth) return toast("Start Camera first");
        let c = document.createElement("canvas");
        c.width = feed.videoWidth;
        c.height = feed.videoHeight;
        c.getContext("2d").drawImage(feed, 0, 0);
        create("Photo.jpg", "Pictures", {
          url: c.toDataURL("image/jpeg", 0.78),
          type: "image/jpeg",
        });
        toast("Added to Pictures");
      });
    btn(bar, "Stop", stop);
    para(list, "Requires device permission. Stop to finish.");
    w.cleanup = () => {
      stop();
      release(urls);
    };
  };
