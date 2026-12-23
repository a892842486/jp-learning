(function () {
  /* 播放間隔設定：想調整就改這裡（單位：毫秒） */
  const GAP_ALL = 500;       // 「播放對話」：每句之間的間隔
  const SHADOW_MIN = 500;    // 「影子跟讀」：每句之後至少留多久給你唸
  const SHADOW_EXTRA = 500;  // 「影子跟讀」：除了那句本身的長度，再多加的緩衝

  const lessons = (window.LESSONS || []).slice().sort((a, b) => a.id - b.id);
  const $ = id => document.getElementById(id);
  const app = $("app"), nav = $("lessons"), status = $("status"), rate = $("rate");
  const playBtn = $("play"), shadowBtn = $("shadow"), stopBtn = $("stop"), themeBtn = $("theme");
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 記住設定（瀏覽器不允許儲存時也不會壞掉） ---------- */
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 略過 */ } };

  /* ---------- 紅蘿蔔與花丸：聽完一句撿一根，整課影子跟讀完得到花丸 ---------- */
  let bag = {};
  try { bag = JSON.parse(load("jp-carrots")) || {}; } catch (e) { /* 資料壞掉就從頭撿 */ }
  const got = id => bag[id] || (bag[id] = { keys: [], done: false });
  const talk = l => l.dialogue.filter(d => !d.title);

  const CARROT = '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="#6fa35c" d="M3 0h1v2H3zM5 0h1v1H5zM4 1h1v1H4zM6 2h1v1H6z"/><path fill="#ea8a3f" d="M2 2h4v2H2zM2 4h3v1H2zM1 5h3v1H1zM1 6h2v1H1zM0 7h2v1H0z"/></svg>';
  const HANAMARU = '<svg class="hanamaru" viewBox="0 0 40 40" role="img" aria-label="花丸：影子跟讀完成" fill="none" stroke="#d0493a" stroke-width="2.4" stroke-linecap="round"><circle cx="20" cy="20" r="17.5" fill="#fffdf6" stroke="none"/><path d="M20 20c2-3 6 0 4 4s-10 3-10-4 9-11 14-5 2 15-7 15"/><path d="M12 10a5 5 0 0 1 8-3 5 5 0 0 1 9 2 5 5 0 0 1 5 8 5 5 0 0 1-1 9 5 5 0 0 1-7 6 5 5 0 0 1-10 1 5 5 0 0 1-8-5 5 5 0 0 1-2-9 5 5 0 0 1 6-9z"/></svg>';

  function drawBag(l) {
    const stop = nav.querySelector(`[data-id="${l.id}"]`), n = talk(l).filter(d => got(l.id).keys.includes(d.audio)).length;
    stop.querySelector(".got").innerHTML = CARROT + `<span>${n} / ${talk(l).length}</span>`;
    if (got(l.id).done && !stop.querySelector(".hanamaru")) stop.insertAdjacentHTML("beforeend", HANAMARU);
  }

  function pick(line) {
    const b = got(current.id);
    if (!line.talk || !line.key || b.keys.includes(line.key)) return;
    b.keys.push(line.key);
    save("jp-carrots", JSON.stringify(bag));
    drawBag(current);
  }

  /* ---------- 小工具 ---------- */
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  // 假名寫法：{漢字|かんじ}
  const plain = s => s.replace(/\{([^|}]+)\|[^}]+\}/g, "$1");

  function jpEl(tag, cls, s) {
    const n = h(tag, cls);
    n.lang = "ja";
    s.split(/(\{[^|}]+\|[^}]+\})/).forEach(part => {
      const m = part.match(/^\{([^|}]+)\|([^}]+)\}$/);
      if (!m) return n.append(part);
      const r = h("ruby", "", m[1]);
      r.append(h("rt", "", m[2]));
      n.append(r);
      n.classList.add("has-ruby");
    });
    return n;
  }

  /* ---------- 語音 ---------- */
  const player = new Audio();  // 全程共用同一個播放器，手機瀏覽器比較不會擋
  let token = 0;               // 每次播放或停止就 +1，用來中斷連續播放
  let curDone = null;
  let lines = [];              // 目前這一課的對話
  let current = null;          // 目前這一課
  const trail = Bunny.trail($("trail"));

  function setStatus(t) { if (status.textContent !== t) status.textContent = t; }

  function halt() {
    if (curDone) curDone();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    player.pause();
  }

  // 沒有錄音檔時，改用瀏覽器內建的日文語音
  function speakByBrowser(text, done) {
    if (!("speechSynthesis" in window)) return done();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith("ja"));
    if (voice) u.voice = voice;
    u.rate = parseFloat(rate.value);
    u.onend = u.onerror = done;
    speechSynthesis.speak(u);
  }

  // 播放一句，回傳這一句實際花了多少毫秒
  function speak({ text, el, key }) {
    halt();
    return new Promise(resolve => {
      const t0 = performance.now();
      let finished = false, fellBack = false;
      const done = () => {
        if (finished) return;
        finished = true;
        el.classList.remove("playing");
        if (curDone === done) curDone = null;
        resolve(performance.now() - t0);
      };
      const fallback = () => {
        if (finished || fellBack) return;
        fellBack = true;
        speakByBrowser(text, done);
      };
      curDone = done;
      el.classList.add("playing");
      if (!key) return fallback();
      player.onended = done;
      player.onerror = fallback;
      player.src = "audio/" + key + ".mp3";
      player.defaultPlaybackRate = player.playbackRate = parseFloat(rate.value);
      player.play().catch(e => e.name === "NotAllowedError" ? done() : fallback());
    });
  }

  function setMode(btn) {
    playBtn.classList.toggle("on", btn === playBtn);
    shadowBtn.classList.toggle("on", btn === shadowBtn);
    stopBtn.disabled = !btn;
  }

  function stopAll() {
    token++;
    halt();
    setMode(null);
    setStatus("");
    trail.stop();
  }

  async function playOne(line) {
    stopAll();
    const my = token;
    stopBtn.disabled = false;
    await speak(line);
    if (my !== token) return;
    pick(line);
    stopBtn.disabled = true;
  }

  // 等待 ms 毫秒；中途按停止就回傳 false
  async function wait(ms, my, label) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (my !== token) return false;
      if (label) setStatus(label + "（" + Math.ceil((end - performance.now()) / 1000) + "）");
      await new Promise(r => setTimeout(r, 100));
    }
    return my === token;
  }

  // 正在唸的句子不在畫面中間時，自動捲過去
  function follow(el) {
    const r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > innerHeight - 180) {
      el.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
    }
  }

  // shadow = true：影子跟讀（每句播完留白，讓你跟著唸）
  async function playAll(shadow) {
    stopAll();
    const my = token, list = lines;
    setMode(shadow ? shadowBtn : playBtn);
    trail.start(list.length);
    for (let i = 0; i < list.length; i++) {
      trail.to(i);
      const tag = (i + 1) + " / " + list.length;
      setStatus((shadow ? "仔細聽 " : "播放中 ") + tag);
      follow(list[i].el);
      const ms = await speak(list[i]);
      if (my !== token) return;
      pick(list[i]);
      if (shadow) {
        trail.yourTurn();
        if (!(await wait(Math.max(SHADOW_MIN, ms + SHADOW_EXTRA), my, "換你唸 " + tag))) return;
      } else if (i < list.length - 1) {
        if (!(await wait(GAP_ALL, my))) return;
      }
    }
    setMode(null);
    trail.stop();
    if (shadow) {
      got(current.id).done = true;
      save("jp-carrots", JSON.stringify(bag));
      drawBag(current);
    }
    setStatus(shadow ? "整課跟讀完成，得到花丸！" : "播放完畢，這一課的紅蘿蔔都撿到了！");
  }

  /* ---------- 畫面 ---------- */
  // 把日文、中文放進一個可以點的框；回傳播放時需要的資料
  function fill(box, d) {
    const line = { text: d.say || d.reading || plain(d.jp), el: box, key: d.audio };
    const say = h("button", "say");
    say.type = "button";
    say.append(jpEl("span", "jp", d.jp));
    if (d.reading) {
      const rd = h("span", "rd", d.reading);
      rd.lang = "ja";
      say.append(rd);
    }
    box.classList.add("box");
    box.append(say);
    if (d.zh) {
      const peek = h("button", "peek", "看中文");
      peek.type = "button";
      peek.addEventListener("click", e => {
        e.stopPropagation();
        peek.textContent = box.classList.toggle("open") ? "遮起來" : "看中文";
      });
      box.append(h("p", "zh", d.zh), peek);
    }
    box.addEventListener("click", () => playOne(line));
    return line;
  }

  function itemEl(d) {
    const li = h("li", "item" + (d.warn ? " bad" : ""));
    fill(li, d);
    return li;
  }

  function checkbox(text, checked, onChange) {
    const label = h("label");
    const box = h("input");
    box.type = "checkbox";
    box.checked = checked;
    box.addEventListener("change", () => onChange(box.checked));
    label.append(box, text);
    return label;
  }

  function setHideZh(on) {
    document.body.classList.toggle("hide-zh", on);
    save("jp-hide-zh", on);
    document.querySelectorAll(".box.open").forEach(b => {
      b.classList.remove("open");
      b.querySelector(".peek").textContent = "看中文";
    });
  }

  function setKana(on) {
    document.body.classList.toggle("no-kana", !on);
    save("jp-kana", on);
  }

  function render(lesson) {
    app.replaceChildren();
    lines = [];
    current = lesson;
    document.title = `第 ${lesson.id} 課 ${lesson.title}｜日文口說練習`;

    const scene = h("section", "scene");
    const jpt = h("p", "jpt", lesson.jpTitle);
    jpt.lang = "ja";
    scene.append(h("h2", "", lesson.title), jpt);
    if (lesson.scene) scene.append(h("p", "where", lesson.scene));
    const options = h("div", "options");
    options.append(
      checkbox("顯示假名", !document.body.classList.contains("no-kana"), setKana),
      checkbox("遮住中文（自我測驗）", document.body.classList.contains("hide-zh"), setHideZh)
    );
    scene.append(options);
    app.append(scene);

    // 對話
    const chat = h("section", "chat");
    lesson.dialogue.forEach(d => {
      if (d.title) return chat.append(h("h3", "", d.title));
      const line = h("div", "line " + d.who);
      const bubble = h("div", "bubble");
      const data = fill(bubble, d);
      data.talk = true;
      lines.push(data);
      line.append(h("div", "who", d.name), bubble);
      chat.append(line);
    });
    app.append(chat);

    // 單字
    const vocab = h("ul", "vocab");
    lesson.vocab.forEach(v => vocab.append(itemEl(v)));
    app.append(h("h2", "", "單字"), vocab);

    // 補充
    if (lesson.notes && lesson.notes.length) {
      app.append(h("h2", "", "補充"));
      let ul = null;
      lesson.notes.forEach(n => {
        if (n.title) { app.append(h("h3", "", n.title)); ul = null; return; }
        if (!ul) { ul = h("ul", "list"); app.append(ul); }
        ul.append(itemEl(n));
      });
    }

    if (lesson.tip) app.append(h("p", "tip", lesson.tip));

    const next = lessons[lessons.indexOf(lesson) + 1];
    if (next) {
      const a = h("a", "next", `帶兔兔去下一站：${next.title}`);
      a.href = "#" + next.id;
      app.append(a);
    }
  }

  /* ---------- 課程切換（網址 #3 就是第 3 課，上一頁也能用） ---------- */
  const street = Bunny.street($("street"), lessons.map(l => l.shop));
  nav.firstElementChild.style.setProperty("--n", lessons.length);
  lessons.forEach(l => {
    const a = h("a", "stop");
    a.href = "#" + l.id;
    a.dataset.id = l.id;
    a.append(h("span", "no", `第 ${l.id} 站`), h("span", "name", l.title), h("span", "got"));
    nav.firstElementChild.append(a);
    drawBag(l);
  });

  function show(first) {
    stopAll();
    const id = parseInt(location.hash.slice(1), 10) || parseInt(load("jp-lesson"), 10);
    const lesson = lessons.find(l => l.id === id) || lessons[0];
    if (!lesson) { app.textContent = "還沒有課程資料。"; return; }
    save("jp-lesson", lesson.id);
    nav.querySelectorAll(".stop").forEach(a => {
      if (a.dataset.id !== String(lesson.id)) return a.removeAttribute("aria-current");
      a.setAttribute("aria-current", "page");
      nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: first || calm.matches ? "auto" : "smooth" });
    });
    street.go(lessons.indexOf(lesson), first);
    render(lesson);
    scrollTo(0, 0);
  }

  /* ---------- 控制列 ---------- */
  for (let i = 5; i <= 15; i++) {
    const o = h("option", "", (i / 10) + "x");
    o.value = String(i / 10);
    rate.append(o);
  }
  rate.value = load("jp-rate") || "1";
  if (!rate.value) rate.value = "1";
  rate.addEventListener("change", () => {
    save("jp-rate", rate.value);
    player.playbackRate = parseFloat(rate.value);  // 播放中也馬上變速
  });

  playBtn.addEventListener("click", () => playAll(false));
  shadowBtn.addEventListener("click", () => playAll(true));
  stopBtn.addEventListener("click", stopAll);

  /* ---------- 白天／夜晚 ---------- */
  const sysDark = matchMedia("(prefers-color-scheme: dark)");
  const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : sysDark.matches;
  const labelTheme = () => {
    themeBtn.textContent = isDark() ? "切換白天" : "切換夜晚";
    street.night(isDark());
  };
  themeBtn.addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    save("jp-theme", root.dataset.theme);
    labelTheme();
  });
  sysDark.addEventListener("change", labelTheme);
  labelTheme();

  document.body.classList.toggle("hide-zh", load("jp-hide-zh") === "true");
  document.body.classList.toggle("no-kana", load("jp-kana") === "false");

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  addEventListener("hashchange", () => show(false));
  show(true);
})();
