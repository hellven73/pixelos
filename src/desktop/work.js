function monthGrid(p, d, onPick, chosen) {
  let first = new Date(d.getFullYear(), d.getMonth(), 1),
    num = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
    offset = (first.getDay() + 6) % 7;
  let g = el("div", p, "month");
  for (let c of "MTWTFSS") el("small", g).textContent = c;
  for (let i = 0; i < offset; i++) el("div", g);
  for (let i = 1; i <= num; i++) {
    let key = day(new Date(d.getFullYear(), d.getMonth(), i)),
      b = onPick ? btn(g, i, () => onPick(key)) : el("span", g);
    b.textContent = i;
    if (key === day()) b.className = "today";
    if (key === chosen) b.classList.add("selected");
    if (data.events?.some((e) => e.date === key))
      b.style.boxShadow = "inset 0 -3px #ff7935";
  }
}
apps.Calendar = (p, date = day()) => {
  let d = new Date(date + "T12:00:00"),
    events = (data.events ??= []);
  p.classList.add("pad");
  function draw() {
    p.replaceChildren();
    let row = el("div", p, "row");
    title(row, d.toLocaleDateString("en", { month: "long", year: "numeric" }));
    function change(n) {
      d = new Date(d.getFullYear(), d.getMonth() + n, 1);
      date = day(d);
      draw();
    }
    btn(row, "‹", () => change(-1));
    btn(row, "Today", () => {
      d = new Date();
      date = day(d);
      draw();
    });
    btn(row, "›", () => change(1));
    monthGrid(
      p,
      d,
      (key) => {
        date = key;
        draw();
      },
      date,
    );
    el("hr", p);
    title(
      p,
      new Date(date + "T12:00:00").toLocaleDateString("en", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
    );
    let form = el("form", p, "row"),
      input = field(form, "New event", "", "text", "spacer"),
      time = field(form, "Time", "09:00", "time");
    btn(form, "Add", null, "primary");
    form.onsubmit = (e) => {
      e.preventDefault();
      if (input.value.trim()) {
        events.push({ date, time: time.value, text: input.value });
        save();
        draw();
        widgets();
      }
    };
    for (let a of events
      .filter((a) => a.date === date)
      .sort((a, b) => a.time.localeCompare(b.time))) {
      let r = el("div", p, "row");
      para(r, a.time + "   " + a.text);
      btn(r, "Remove", () => {
        events.splice(events.indexOf(a), 1);
        save();
        draw();
        widgets();
      });
    }
  }
  draw();
};
for (let kind of ["Notes", "Contacts", "Stickies"]) {
  apps[kind] = (p) => {
    let contacts = kind === "Contacts",
      arr = (data[kind] ??= [
        {
          title: contacts ? "Alex Morgan" : "Welcome",
          body: contacts
            ? "alex@example.com"
            : "Your changes save automatically on this device.",
        },
      ]),
      selected = arr[0];
    let [side, right] = split(p);
    right.className = "stack";
    btn(
      side,
      contacts ? "＋ Contact" : "＋ Note",
      () => {
        selected = { title: "", body: "" };
        arr.unshift(selected);
        save();
        draw();
        $("input", right).focus();
      },
      "primary",
    );
    let search = field(side, "Search");
    search.style.width = "100%";
    let list = el("div", side);
    function rows() {
      list.replaceChildren();
      for (let a of arr.filter((x) =>
        (x.title + x.body).toLowerCase().includes(search.value.toLowerCase()),
      ))
        btn(
          list,
          a.title || "Untitled",
          () => {
            selected = a;
            draw();
          },
          a === selected ? "selected" : "",
        );
    }
    search.oninput = rows;
    function draw() {
      rows();
      right.replaceChildren();
      let a = selected;
      if (!a) return para(right, "Create an entry to begin.");
      let bar = el("div", right, "tools"),
        name = field(
          bar,
          contacts ? "Name" : "Title",
          a.title,
          "text",
          "spacer",
        );
      btn(bar, "Delete", () => {
        arr.splice(arr.indexOf(a), 1);
        selected = arr[0];
        save();
        draw();
      });
      let t = el("textarea", right, "fill");
      t.value = a.body;
      t.placeholder = contacts ? "Email address" : "Write something…";
      if (kind === "Stickies") {
        t.style.cssText =
          "background:" +
          (a.color || "#fff29b") +
          ";color:#252525;font-size:20px";
        let c = field(bar, "Paper", a.color || "#fff29b", "color");
        c.oninput = () => {
          t.style.background = a.color = c.value;
          save();
        };
      }
      if (contacts) {
        let tel = field(right, "Phone", a.tel || "", "tel");
        tel.oninput = () => {
          a.tel = tel.value;
          save();
        };
        btn(right, "Compose Mail", () => launch("Mail", { to: a.body }));
      } else
        btn(right, "Copy to Documents", () => {
          create((a.title || "Note") + ".txt", "Documents", { text: a.body });
          toast("Copied to Documents");
        });
      name.oninput = t.oninput = () => {
        a.title = name.value;
        a.body = t.value;
        saveSoon();
        if (search.value || document.activeElement === name) rows();
      };
    }
    draw();
  };
}
apps.Reminders = (p) => {
  let arr = (data.tasks ??= []);
  p.classList.add("pad");
  title(p, "Reminders");
  let form = el("form", p, "row"),
    name = field(form, "New reminder", "", "text", "spacer"),
    due = field(form, "Due", day(), "date");
  btn(form, "Add", null, "primary");
  let list = el("div", p);
  form.onsubmit = (e) => {
    e.preventDefault();
    if (name.value.trim()) {
      arr.push({ name: name.value, due: due.value });
      name.value = "";
      draw();
    }
  };
  function draw() {
    save();
    list.replaceChildren();
    for (let a of arr.sort((a, b) => Number(!!a.done) - Number(!!b.done))) {
      let r = el("div", list, "row"),
        check = field(r, "Complete", "", "checkbox");
      check.checked = !!a.done;
      check.onchange = () => {
        a.done = check.checked;
        draw();
      };
      let text = el("p", r, "spacer");
      text.textContent = a.name;
      text.style.textDecoration = a.done ? "line-through" : "";
      el("small", r).textContent = a.due;
      btn(r, "×", () => {
        arr.splice(arr.indexOf(a), 1);
        draw();
      });
    }
  }
  draw();
};
apps.Mail = (p, arg) => {
  let mail = (data.mail ??= [
      {
        from: "PixelOS",
        subject: "Welcome to Mail",
        body: "Organise your inbox, archive messages or write a reply. This mailbox is a local demo. Outgoing messages are stored in Sent.",
        folder: "Inbox",
      },
      {
        from: "Alex",
        subject: "Weekend plans",
        body: "Should we take the coastal walk on Saturday?",
        folder: "Inbox",
      },
    ]),
    folder = "Inbox";
  let [side, right] = split(p);
  right.className = "pad";
  function compose(to = "", subject = "") {
    right.replaceChildren();
    let draft = data.mailDraft ?? {};
    title(right, "New Message");
    let a = field(right, "To", to || draft.to || ""),
      s = field(right, "Subject", subject || draft.subject || ""),
      t = el("textarea", right);
    t.value = to ? "" : draft.body || "";
    t.placeholder = "Message";
    t.rows = 10;
    for (let e of [a, s, t]) {
      e.style.cssText = "width:100%;margin-bottom:10px";
      e.oninput = () => {
        data.mailDraft = { to: a.value, subject: s.value, body: t.value };
        save();
      };
    }
    btn(
      right,
      "Send locally",
      () => {
        if (!a.value.trim()) return toast("Add a recipient");
        mail.unshift({
          from: a.value,
          subject: s.value || "(No subject)",
          body: t.value,
          folder: "Sent",
        });
        delete data.mailDraft;
        folder = "Sent";
        save();
        draw();
      },
      "primary",
    );
  }
  function draw() {
    side.replaceChildren();
    right.replaceChildren();
    btn(side, "Compose", () => compose(), "primary");
    for (let label of ["Inbox", "Sent", "Archive", "Trash"])
      btn(
        side,
        label,
        () => {
          folder = label;
          draw();
        },
        folder === label ? "selected" : "",
      );
    title(right, folder);
    let q = field(right, "Search mailbox"),
      list = el("div", right, "list");
    function rows() {
      list.replaceChildren();
      for (let m of mail.filter(
        (x) =>
          x.folder === folder &&
          (x.subject + x.body + x.from)
            .toLowerCase()
            .includes(q.value.toLowerCase()),
      )) {
        btn(
          list,
          (!m.read && folder === "Inbox" ? "🔵  " : "") +
            m.from +
            "   ·   " +
            m.subject,
          () => {
            m.read = true;
            save();
            right.replaceChildren();
            btn(right, "‹ " + folder, draw);
            title(right, m.subject);
            para(right, (folder === "Sent" ? "To " : "From ") + m.from);
            para(right, m.body);
            btn(right, "Reply", () => compose(m.from, "Re: " + m.subject));
            for (let dest of ["Inbox", "Archive", "Trash"].filter(
              (a) => a !== folder,
            ))
              btn(right, "Move to " + dest, () => {
                m.folder = dest;
                save();
                draw();
              });
          },
        );
      }
      if (!list.children.length) para(list, "No messages");
    }
    q.oninput = rows;
    rows();
  }
  draw();
  if (arg) compose(arg.to);
};
apps.Messages = (p) => {
  let threads = (data.chats ??= [
      {
        name: "Alex",
        items: [{ text: "Hey! This is a local demo conversation." }],
      },
    ]),
    cur = threads[0];
  let [side, right] = split(p);
  right.className = "stack";
  function draw() {
    side.replaceChildren();
    right.replaceChildren();
    btn(
      side,
      "New Chat",
      () => {
        let name = prompt("Contact")?.trim();
        if (name) {
          cur = { name, items: [] };
          threads.unshift(cur);
          save();
          draw();
        }
      },
      "primary",
    );
    for (let a of threads)
      btn(
        side,
        a.name,
        () => {
          cur = a;
          draw();
        },
        a === cur ? "selected" : "",
      );
    let bar = el("div", right, "tools");
    el("b", bar).textContent = cur.name + " · Local";
    btn(bar, "Clear", () => {
      cur.items = [];
      save();
      draw();
    });
    let list = el("div", right, "fill pad");
    for (let m of cur.items) {
      let b = el("p", list);
      b.textContent = m.text;
      b.style.cssText =
        "width:fit-content;max-width:78%;padding:8px 14px;border-radius:20px;background:var(--tint);" +
        (m.me ? "background:var(--blue);color:white;margin-left:auto" : "");
    }
    let form = el("form", right, "tools"),
      q = field(form, "Message", "", "text", "spacer");
    btn(form, "Send", null, "primary");
    form.onsubmit = (e) => {
      e.preventDefault();
      if (q.value.trim()) {
        cur.items.push({ me: true, text: q.value });
        save();
        draw();
      }
    };
    list.scrollTop = list.scrollHeight;
    q.focus();
  }
  draw();
};
