(function () {
  /* 播放間隔設定：想調整就改這裡（單位：毫秒） */
  const GAP_ALL = 500;       // 整段播放：每句之間的間隔
  const SHADOW_MIN = 500;    // 「影子跟讀」：每句之後至少留多久給你唸
  const HEARD_MIN = 200;     // 播不到這麼久就是沒播出來，不算聽過
  const SHADOW_EXTRA = 500;  // 「影子跟讀」：除了那句本身的長度，再多加的緩衝

  const lessons = (window.LESSONS || []).slice();  // 順序照 index.html 載入的先後，id 只用來記錄進度
  const stopNo = l => lessons.indexOf(l) + 1;
  const $ = id => document.getElementById(id);
  const app = $("app"), nav = $("lessons"), status = $("status"), rate = $("rate");
  const playBtn = $("play"), shadowBtn = $("shadow"), themeBtn = $("theme");
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 記住設定（瀏覽器不允許儲存時也不會壞掉） ---------- */
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 略過 */ } };

  /* ---------- 紅蘿蔔與花丸：角色扮演自己說出來一句撿一根，每一關都過了得到花丸 ---------- */
  const CARROT = '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="#6fa35c" d="M3 0h1v2H3zM5 0h1v1H5zM4 1h1v1H4zM6 2h1v1H6z"/><path fill="#ea8a3f" d="M2 2h4v2H2zM2 4h3v1H2zM1 5h3v1H1zM1 6h2v1H1zM0 7h2v1H0z"/></svg>';

  function drawBag(l) {
    const stop = nav.querySelector(`[data-id="${l.id}"]`), left = roleplay.lessonStamp(l);
    stop.querySelector(".hanamaru")?.remove();
    if (left !== null) stop.insertAdjacentHTML("beforeend", Bunny.HANAMARU);
    stop.classList.toggle("faded", left !== null && left <= 0);
    drawStreak();
  }

  // 在那一站說得越多次，店就越熱鬧
  function drawFestival() { street.festival(lessons.map(decor.stage)); }

  const STATE = { done: "打卡了", ticket: "用了午睡券", nap: "午睡", "": "沒有打卡" };
  function drawStreak() {
    const v = roleplay.streak(), box = $("streak");
    const btn = h("button", "streak-main");
    btn.type = "button";
    btn.title = `讓${Bunny.name()}跳舞`;
    btn.innerHTML = Bunny.face(v.done ? "done" : v.asleep ? "nap" : "wait");
    const text = h("span");
    text.append(h("strong", "", `連勝 ${v.count} 天`), h("span", "sub", v.done
      ? `今天說了 ${v.said} 句`
      : v.asleep ? `${Bunny.name()}睡著了，說 ${v.left} 句叫醒牠` : `再說 ${v.left} 句就打卡`));
    btn.append(text);
    btn.addEventListener("click", () => street.dance());

    const week = h("ol", "week");
    v.week.forEach(d => {
      const li = h("li", d.today ? "now" : "");
      li.innerHTML = d.state === "ticket" ? Bunny.stub() : Bunny.face(d.state);
      li.firstElementChild.setAttribute("role", "img");
      li.firstElementChild.setAttribute("aria-label", STATE[d.state] || STATE[""]);
      li.append(h("span", "", d.today ? "今" : d.name));
      week.append(li);
    });

    const naps = h("div", "naps"), row = h("div", "tickets");
    row.setAttribute("role", "img");
    row.setAttribute("aria-label", `午睡券還有 ${v.naps} 張，最多 ${v.max} 張`);
    for (let i = 0; i < v.max; i++) row.insertAdjacentHTML("beforeend", Bunny.ticket(i < v.naps));
    naps.title = "午睡券：漏一天自動用一張，打卡一天補一張";
    const purse = h("span", "purse");
    purse.innerHTML = CARROT;
    purse.append(h("span", "", String(closet.wallet())));
    purse.title = "可以用的紅蘿蔔";
    naps.append(row, purse);
    const head = h("div", "streak-head");
    head.append(btn, naps);
    box.replaceChildren(head, week);
    centered($("me"));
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
  let lines = {};              // 目前這一課各分頁的句子
  const trail = Bunny.trail($("trail"));

  function setStatus(t) { if (status.textContent !== t) status.textContent = t; }

  const synth = window.speechSynthesis;
  const missing = new Set();   // 還沒錄音的句子，記住就不用每次都等下載失敗
  let talking = null;          // 留住正在唸的語音，不然手機可能中途回收，就收不到唸完的通知
  let cancelled = 0;           // 上次打斷語音的時間

  // iPhone 開靜音時也要出聲
  function loud() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { }
  }

  function halt() {
    if (curDone) curDone();
    // 沒在唸就不要 cancel：iPhone 上 cancel 完馬上 speak，後面那句常常會不見
    if (synth && (synth.speaking || synth.pending)) { synth.cancel(); cancelled = performance.now(); }
    player.pause();
  }

  // 沒有錄音檔時，改用瀏覽器內建的語音
  function speakByBrowser(text, lang, done, isOver) {
    if (!synth) return done();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "en" ? "en-US" : "ja-JP";
    const voice = synth.getVoices().find(v => v.lang.toLowerCase().startsWith(lang || "ja"));
    if (voice) u.voice = voice;
    u.rate = parseFloat(rate.value);
    u.onend = u.onerror = done;
    let started = false;
    u.onstart = () => { started = true; };
    talking = u;
    const go = () => {
      if (isOver()) return;
      synth.speak(u);
      setTimeout(() => { if (!started) done(); }, 5000);  // 手機沒有回應時不要卡在這一句
    };
    // 剛打斷上一句就隔一下再唸，其他時候要在點擊當下馬上唸，iPhone 才會放行
    if (performance.now() - cancelled < 80) setTimeout(go, 80); else go();
  }

  // iPhone 要在點擊時唸過一次，之後自動接下去的句子才能出聲，所以第一次點擊先唸一個無聲的空白
  function unlock() {
    if (!synth || synth.speaking || synth.pending || talking) return;
    talking = new SpeechSynthesisUtterance(" ");
    talking.volume = 0;
    synth.speak(talking);
  }

  // 播放一句，回傳這一句實際花了多少毫秒
  function speak({ text, lang, el, key }) {
    halt();
    loud();
    music.hush(true);
    ambience.hush(true);
    return new Promise(resolve => {
      const t0 = performance.now();
      let finished = false, fellBack = false;
      const done = () => {
        if (finished) return;
        finished = true;
        el.classList.remove("playing");
        if (curDone === done) curDone = null;
        music.hush(false);
        ambience.hush(false);
        resolve(performance.now() - t0);
      };
      const fallback = () => {
        if (finished || fellBack) return;
        fellBack = true;
        if (key && player.error && navigator.onLine) missing.add(key);
        speakByBrowser(text, lang, done, () => finished);
      };
      curDone = done;
      el.classList.add("playing");
      if (!key || missing.has(key)) return fallback();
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
  }

  function stopAll() {
    token++;
    halt();
    setMode(null);
    setStatus("");
    trail.stop();
  }

  // 聽和跟讀也撿紅蘿蔔：播放列上緣的線慢慢變長，滿了就跳出一根
  function reward(shadow) {
    const got = roleplay.hear(shadow);
    drawGrow();
    if (!got) return 0;
    const pop = h("span", "pop");
    pop.innerHTML = CARROT + "<span>+1</span>";
    $("player").append(pop);
    setTimeout(() => pop.remove(), 1600);
    drawStreak();
    return got;
  }
  function drawGrow() { $("grow").style.transform = `scaleX(${roleplay.heard()})`; }

  // 點一句就播放，還沒唸完再點一次就從頭重播
  async function playOne(line) {
    stopAll();
    const my = token, ms = await speak(line);
    if (my === token && ms > HEARD_MIN) reward(false);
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
    const box = el.closest("details");
    if (box && !box.open) {
      box.parentElement.querySelectorAll("details").forEach(d => { d.open = d === box; });
    }
    const r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > innerHeight - 180) {
      el.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
    }
  }

  // shadow = true：影子跟讀（每句播完留白，讓你跟著唸）
  async function playAll(shadow) {
    stopAll();
    const my = token, list = lines[tab];
    let got = 0;
    setMode(shadow ? shadowBtn : playBtn);
    trail.start(list.length);
    for (let i = 0; i < list.length; i++) {
      trail.to(i);
      const tag = (i + 1) + " / " + list.length;
      setStatus((shadow ? "仔細聽 " : "播放中 ") + tag);
      follow(list[i].el);
      const ms = await speak(list[i]);
      if (my !== token) return;
      if (shadow) {
        trail.yourTurn();
        if (!(await wait(Math.max(SHADOW_MIN, ms + SHADOW_EXTRA), my, "換你唸 " + tag))) return;
      }
      if (ms > HEARD_MIN) got += reward(shadow);
      if (!shadow && i < list.length - 1 && !(await wait(GAP_ALL, my))) return;
    }
    setMode(null);
    trail.stop();
    setStatus((shadow ? "跟讀完成！" : "聽完了！") + (got ? `撿到 ${got} 根紅蘿蔔` : "到「開口說」試試看"));
  }

  /* ---------- 畫面 ---------- */
  // 把日文、中文放進一個可以點的框；回傳播放時需要的資料
  const toLine = (d, el) => ({ text: d.say || d.reading || plain(d.jp), lang: d.lang, el, key: d.audio });

  function fill(box, d) {
    const line = toLine(d, box);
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

  function itemEl(d, list) {
    const li = h("li", "item" + (d.warn ? " bad" : ""));
    list.push(fill(li, d));
    return li;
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

  /* ---------- 分頁：一次只看一種內容 ---------- */
  const TABS = [["speak", "開口說"], ["talk", "對話"], ["words", "單字"], ["more", "補充"]];
  let tab = TABS.some(t => t[0] === load("jp-tab")) ? load("jp-tab") : "speak";

  function setTab(id) {
    if (id !== tab) stopAll();
    tab = id;
    // 播放列只在有句子可以聽的分頁出現；「開口說」的聲音由關卡自己播
    $("player").hidden = id === "speak";
    $("play-name").textContent = TABS.find(t => t[0] === id)[1];
    save("jp-tab", id);
    app.querySelectorAll(".pages button").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === id));
    app.querySelectorAll(".page").forEach(p => { p.hidden = p.dataset.tab !== id; });
  }

  // 可以收合的一段；open 是一開始就打開
  function part(title, body, open) {
    const box = h("details", "part");
    box.open = open;
    box.append(h("summary", "", title), body);
    return box;
  }

  function render(lesson) {
    app.replaceChildren();
    lines = { talk: [], words: [], more: [] };
    document.title = `第 ${stopNo(lesson)} 站 ${lesson.title}｜日文口說練習`;

    const scene = h("section", "scene");
    const jpt = h("p", "jpt", lesson.jpTitle);
    jpt.lang = "ja";
    scene.append(h("h2", "", lesson.title), jpt);
    if (lesson.scene) scene.append(h("p", "where", lesson.scene));
    app.append(scene);

    const bar = h("div", "tabs pages"), page = {};
    app.append(bar);
    TABS.forEach(([id, name]) => {
      const b = h("button", "", name);
      b.type = "button";
      b.dataset.tab = id;
      b.addEventListener("click", () => {
        setTab(id);
        if (bar.getBoundingClientRect().top <= 0) scene.scrollIntoView();  // 往下滑過才需要回到開頭
      });
      bar.append(b);
      page[id] = h("section", "page");
      page[id].dataset.tab = id;
      page[id].setAttribute("aria-label", name);
      app.append(page[id]);
    });

    // 開口練習
    page.speak.append(roleplay.list(lesson));

    // 對話
    let chat = null, speaker = "";
    lesson.dialogue.forEach(d => {
      if (d.title || !chat) {
        chat = h("div", "chat");
        speaker = "";
        page.talk.append(part(d.title || lesson.title, chat, !page.talk.firstChild));
      }
      if (d.title) return;
      const line = h("div", "line " + d.who);
      const bubble = h("div", "bubble");
      lines.talk.push(fill(bubble, d));
      // 左右和顏色已經分得出是誰；只有換了一個對象說話才標名字
      if (d.who !== "me" && d.name !== speaker) {
        speaker = d.name;
        line.append(h("div", "who", d.name));
      }
      line.append(bubble);
      chat.append(line);
    });

    // 單字
    const vocab = h("ul", "vocab");
    lesson.vocab.forEach(v => vocab.append(itemEl(v, lines.words)));
    page.words.append(vocab);

    // 補充
    if (lesson.tip) page.more.append(h("p", "tip", lesson.tip));
    let ul = null;
    (lesson.notes || []).forEach(n => {
      if (n.title || !ul) {
        ul = h("ul", "list");
        page.more.append(part(n.title || "補充句子", ul, !page.more.querySelector("details")));
      }
      if (n.title) return;
      ul.append(itemEl(n, lines.more));
    });
    setTab(tab);

    const next = lessons[lessons.indexOf(lesson) + 1];
    if (next) {
      const a = h("a", "next", `帶${Bunny.name()}去下一站：${next.title}`);
      a.href = "#" + next.id;
      app.append(a);
    }
  }

  const roleplay = Roleplay({
    h, jpEl, toLine, speak, stopAll, load, save, carrot: CARROT, onLeave: () => sound.back(), festival: () => decor,
    onChange(lesson) {
      drawBag(lesson);
      drawFestival();
      app.querySelector(".levels").replaceWith(roleplay.list(lesson));
    },
    // 打卡或叫醒兔兔（一天最多一次）：街道不在畫面上才滑過去，看兔兔跳舞
    onCheckin() {
      nav.scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
      street.dance();
    }
  });

  // 衣櫃按鈕上的兔兔：不管穿什麼、尾巴多長，都放在格子正中間
  function centered(canvas) {
    const c = h("canvas");
    Bunny.portrait(c);
    const { width: W, height: H } = c, px = c.getContext("2d").getImageData(0, 0, W, H).data;
    let sum = 0, count = 0, top = H, bottom = 0;
    for (let i = 3; i < px.length; i += 4) {
      if (!px[i]) continue;
      const y = Math.floor((i >> 2) / W);
      sum += (i >> 2) % W + .5; count++;
      top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
    }
    // 左右看重心（尾巴、背包很輕，不該把身體推到旁邊），上下看頭尾
    canvas.width = W; canvas.height = H;
    canvas.getContext("2d").drawImage(c, Math.round(W / 2 - sum / count), Math.round((H - top - bottom) / 2));
  }

  /* ---------- 控制板上的小圖 ---------- */
  const ICONS = {
    speaker: '<path fill="#8d99a5" d="M1 6h3v4H1z"/><path fill="currentColor" d="M4 5h1v6H4zM5 4h1v8H5zM6 3h1v10H6zM7 2h1v12H7z"/>',
    note: '<path fill="currentColor" d="M5 2h8v2H7v7H5zM11 4h2v6h-2z"/><path fill="#e58aa5" d="M3 10h4v3H6v1H3v-1H2v-2h1zM9 9h4v3h-1v1H9v-1H8v-2h1z"/>',
    shuffle: '<path fill="currentColor" d="M1 4h4v2H1zM5 6h2v2H5zM7 8h2v2H7zM9 10h2v2H9z"/><path fill="#e58aa5" d="M1 10h4v2H1zM5 8h2v2H5zM7 6h2v2H7zM9 4h2v2H9z"/><path fill="#f0c04a" d="M11 2h2v2h2v2h-2v2h-2zM11 8h2v2h2v2h-2v2h-2z"/>',
    rest: '<path fill="currentColor" d="M4 3h5v2H6v6H4z"/><path fill="#8d99a5" d="M2 10h4v3H5v1H2v-1H1v-2h1z"/>',
    fireworks: '<path fill="#f0c04a" d="M7 1h2v3H7zM7 10h2v3H7zM2 6h3v2H2zM11 6h3v2h-3z"/><path fill="#e2574c" d="M3 2h2v2H3zM11 2h2v2h-2zM3 10h2v2H3zM11 10h2v2h-2z"/><path fill="#fffbe0" d="M7 6h2v2H7z"/><path fill="#8d99a5" d="M7 14h2v1H7z"/>',
    matsuri: '<path fill="#e2574c" d="M3 4h10v8H3z"/><path fill="#8a5a3c" d="M3 3h10v1H3zM3 12h10v1H3zM2 14h3v1H2zM11 14h3v1h-3zM4 13h1v1H4zM11 13h1v1h-1z"/><path fill="#fffbe0" d="M6 5h4v1h1v4h-1v1H6v-1H5V6h1z"/><path fill="#e8c48a" d="M1 1h1v1h1v1H2V2H1zM14 1h1v1h-1v1h-1V2h1z"/>',
    cafe: '<path fill="#fffbe0" d="M3 7h8v5h-1v1H4v-1H3zM11 8h2v3h-2v-1h1V9h-1z"/><path fill="#8a5a3c" d="M4 7h6v1H4z"/><path fill="#b9c4d6" d="M2 14h10v1H2zM5 3h1v2H5zM8 2h1v3H8z"/>',
    library: '<path fill="#fffbe0" d="M2 4h5v8H2zM9 4h5v8H9z"/><path fill="#8a5a3c" d="M1 5h1v8h12V5h1v9H1zM7 5h2v8H7z"/><path fill="#8d99a5" d="M3 6h3v1H3zM3 8h3v1H3zM10 6h3v1h-3zM10 8h3v1h-3z"/>',
    rain: '<path fill="#b9c4d6" d="M5 2h5v1h2v1h2v3H2V5h1V4h2z"/><path fill="#6fa8e0" d="M3 9h1v2H3zM7 9h1v2H7zM11 9h1v2h-1zM5 12h1v2H5zM9 12h1v2H9z"/>',
    sea: '<path fill="#6fa8e0" d="M2 9h1V6h1V5h1V4h4v1h1v1H8v1H7v2h1v1h3V9h2V8h1v5H2z"/><path fill="#fffbe0" d="M5 3h4v1H5zM9 4h1v1H9zM11 8h2v1h-2z"/>',
    bugs: '<path fill="#6fae5c" d="M2 8h1v6H2zM4 10h1v4H4zM12 9h1v5h-1zM14 7h1v7h-1zM1 14h14v1H1z"/><path fill="#8a5a3c" d="M6 9h5v3H6zM5 10h1v1H5z"/><path fill="#f0c04a" d="M4 4h1v2H4zM7 3h1v3H7zM10 4h1v2h-1z"/>',
    calm: '<path fill="#8d99a5" d="M1 7h2v2H1zM4 5h2v6H4zM7 7h2v2H7z"/>',
    wave: '<path fill="#f0c04a" d="M10 6h1v4h-1zM12 4h1v1h1v6h-1v1h-1v-1h1V5h-1z"/>',
    mute: '<path fill="#e2574c" d="M10 5h1v1h-1zM14 5h1v1h-1zM11 6h1v1h-1zM13 6h1v1h-1zM12 7h1v2h-1zM11 9h1v1h-1zM13 9h1v1h-1zM10 10h1v1h-1zM14 10h1v1h-1z"/>',
    dark: '<path fill="#f0c04a" d="M6 1h4v1H8v1H7v2H6v5h1v2h1v1h2v1h3v1h-1v1H6v-1H4v-1H3v-2H2V5h1V3h1V2h2z"/><path fill="#fffbe0" d="M11 4h1v1h1v1h-1v1h-1V6h-1V5h1zM13 9h1v1h-1z"/>',
    light: '<path fill="#f0a93c" d="M7 0h2v2H7zM7 14h2v2H7zM0 7h2v2H0zM14 7h2v2h-2zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2z"/><path fill="#f7c843" d="M6 3h4v1h2v2h1v4h-1v2h-2v1H6v-1H4v-2H3V6h1V4h2z"/>',
    auto: '<path fill="#f7c843" d="M8 2H5v1H3v2H2v6h1v2h2v1h3z"/><path fill="#5b6ba8" d="M8 2h3v1h2v2h1v6h-1v2h-2v1H8z"/><path fill="#fffbe0" d="M10 5h1v1h-1zM11 9h1v1h-1z"/><path fill="#45364c" d="M7 4h1v4h3v1H7z"/>'
  };
  const pixel = inner => `<span class="icon"><svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${inner}</svg></span>`;

  /* ---------- 小音效：走路聲、點擊聲 ---------- */
  let soundOn = load("jp-sound") !== "off";
  const sound = Sound(soundOn), soundBtn = $("sound");
  const drawSound = () => {
    soundBtn.innerHTML = pixel(ICONS.speaker + (soundOn ? ICONS.wave : ICONS.mute)) + "音效";
    soundBtn.setAttribute("aria-label", soundOn ? "音效：開" : "音效：關");
    soundBtn.classList.toggle("off", !soundOn);
  };
  soundBtn.addEventListener("click", () => { soundOn = !soundOn; save("jp-sound", soundOn ? "on" : "off"); sound.set(soundOn); drawSound(); });
  drawSound();
  Bunny.onStep(sound.step);

  /* ---------- 背景音樂：一陣一陣的，跟音效分開開關 ---------- */
  // 點一下換一首：主題曲、其他小曲、隨機、靜音。預設隨機（以前存的 on 也算隨機）
  const SONGS = [...Music.TUNES.filter(t => t.theme), ...Music.TUNES.filter(t => !t.theme)].map(t => t.name).concat("random", "");
  let song = load("jp-music") === "off" ? "" : SONGS.includes(load("jp-music")) ? load("jp-music") : "random";
  const music = Music(song, () => isDark()), musicBtn = $("music");
  const drawMusic = () => {
    const name = song === "random" ? "隨機" : song || "靜音";
    musicBtn.innerHTML = pixel(song === "random" ? ICONS.shuffle : song ? ICONS.note : ICONS.rest + ICONS.mute) + name;
    musicBtn.setAttribute("aria-label", "音樂：" + name);
    musicBtn.classList.toggle("off", !song);
  };
  musicBtn.addEventListener("click", () => { song = SONGS[(SONGS.indexOf(song) + 1) % SONGS.length]; save("jp-music", song || "off"); music.set(song); drawMusic(); drawVolume(); });
  drawMusic();
  document.addEventListener("click", music.wake);

  /* ---------- 白噪音：點一下換一種，最後一下關掉 ---------- */
  const NOISES = ["", ...Ambience.KINDS.map(k => k[0])];
  let noise = NOISES.includes(load("jp-noise")) ? load("jp-noise") : "";
  const ambience = Ambience(noise), noiseBtn = $("noise");
  const drawNoise = () => {
    const name = noise ? Ambience.KINDS.find(k => k[0] === noise)[1] : "";
    noiseBtn.innerHTML = pixel(noise ? ICONS[noise] : ICONS.calm + ICONS.mute) + (name || "白噪音");
    noiseBtn.setAttribute("aria-label", "白噪音：" + (name || "關"));
    noiseBtn.classList.toggle("off", !noise);
  };
  noiseBtn.addEventListener("click", () => { noise = NOISES[(NOISES.indexOf(noise) + 1) % NOISES.length]; save("jp-noise", noise); ambience.set(noise); drawNoise(); drawVolume(); });
  drawNoise();
  document.addEventListener("click", ambience.wake);

  /* ---------- 大小聲：正在放的才出現拉桿，50 是原本的音量 ---------- */
  const volumes = [["music", "音樂", ICONS.note, music, () => song], ["noise", "白噪音", ICONS.calm, ambience, () => noise]].map(([id, name, icon, player, playing]) => {
    const label = h("label", "volume"), input = h("input"), key = "jp-" + id + "-volume", saved = load(key);
    input.type = "range";
    input.min = 5; input.max = 100;
    input.value = saved || 50;
    input.setAttribute("aria-label", name + "大小聲");
    label.innerHTML = pixel(icon);
    label.append(input);
    const apply = () => { player.volume(input.value / 50); input.style.setProperty("--at", (input.value - 5) / .95 + "%"); };
    input.addEventListener("input", () => { apply(); save(key, input.value); });
    apply();
    $("volumes").append(label);
    return () => { label.hidden = !playing(); };
  });
  const drawVolume = () => { volumes.forEach(draw => draw()); $("volumes").hidden = !song && !noise; };
  drawVolume();
  // 所有按鈕和連結共用；own-sound 有自己的聲音
  document.addEventListener("click", unlock);
  document.addEventListener("click", e => { const b = e.target.closest("button, a, summary, input[type=checkbox]"); if (!b || b.classList.contains("own-sound")) return;
    if (b.dataset.sound === "back") sound.back();
    else if (b.matches(".main, .level, .closet-open, .decor-open, .next, .stop")) sound.go();
    else sound.tap();
  }, true);

  const closet = Closet({
    h, load, save, sound, carrot: CARROT,
    earned: () => roleplay.totals().all,
    onChange() { street.refresh(); drawStreak(); }
  });
  $("closet").addEventListener("click", closet.open);

  const decor = Decor({ h, load, save, sound, lessons, stopNo, spoken: roleplay.spoken, isDark: () => isDark(), onChange: drawFestival });
  Festival.icon($("lamp"));
  $("decor").addEventListener("click", decor.open);

  /* ---------- 課程切換（網址 # 後面是課程的 id，上一頁也能用） ---------- */
  const street = Bunny.street(nav, lessons.map(l => l.shop));
  lessons.forEach((l, i) => {
    const a = h("a", "stop");
    a.href = "#" + l.id;
    a.dataset.id = l.id;
    a.append(street.views[i], h("span", "no", `第 ${stopNo(l)} 站`), h("span", "name", l.short || l.title));
    nav.firstElementChild.append(a);
    drawBag(l);
  });
  drawFestival();
  drawGrow();

  // 站牌超出畫面時，用左右箭頭看其他站
  const arrows = [["prev", -1], ["next-stops", 1]].map(([id, dir]) => {
    const b = $(id);
    b.addEventListener("click", () => nav.scrollBy({ left: dir * Math.max(176, nav.clientWidth - 176), behavior: calm.matches ? "auto" : "smooth" }));
    return b;
  });
  const drawArrows = () => {
    arrows[0].disabled = nav.scrollLeft < 4;
    arrows[1].disabled = nav.scrollLeft > nav.scrollWidth - nav.clientWidth - 4;
  };
  nav.addEventListener("scroll", drawArrows, { passive: true });

  // 滑鼠按住也能左右拖；手指和觸控板用瀏覽器原本的滑動
  let drag = null;
  nav.addEventListener("dragstart", e => e.preventDefault());
  nav.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button === 0) drag = { x: e.clientX, left: nav.scrollLeft, moved: false };
  });
  addEventListener("pointermove", e => {
    if (!drag) return;
    if (!e.buttons) { drag = null; nav.classList.remove("dragging"); return; }
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) { drag.moved = true; nav.classList.add("dragging"); }
    if (drag.moved) nav.scrollLeft = drag.left - dx;
  });
  addEventListener("pointerup", () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    nav.classList.remove("dragging");
    // 拖完放開時不要算成點了那一站
    if (moved) {
      const block = e => { e.preventDefault(); e.stopPropagation(); };
      addEventListener("click", block, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", block, { capture: true }), 0);
    }
  });
  new ResizeObserver(drawArrows).observe(nav);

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
    const at = scrollY;
    render(lesson);
    if (first) return scrollTo(0, 0);
    // 點站牌時畫面停在原地；街道已經滑出畫面（從最下面按「去下一站」）才回到街道
    const box = nav.parentElement;
    scrollTo(0, at);
    if (box.getBoundingClientRect().bottom < 80) scrollTo({ top: box.offsetTop - 8, behavior: calm.matches ? "auto" : "smooth" });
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

  // 播放中，同一顆按鈕會變成「停止」
  [[playBtn, false], [shadowBtn, true]].forEach(([b, shadow]) =>
    b.addEventListener("click", () => b.classList.contains("on") ? stopAll() : playAll(shadow)));

  /* ---------- 白天／夜晚 ---------- */
  // 夜晚（預設）→ 白天 → 自動（跟著時間）輪流換
  const MODES = [["dark", "夜晚"], ["light", "白天"], ["auto", "自動"]];
  let mode = Math.max(0, MODES.findIndex(m => m[0] === load("jp-theme")));
  const isDark = () => root.dataset.theme === "dark";
  function drawTheme() {
    const [id, name] = MODES[mode];
    root.dataset.theme = themeNow(id);
    themeBtn.innerHTML = pixel(ICONS[id]) + name;
    themeBtn.setAttribute("aria-label", `背景：${name}${id === "auto" ? "，跟著時間換" : ""}`);
    street.night(isDark());
  }
  themeBtn.addEventListener("click", () => {
    mode = (mode + 1) % MODES.length;
    save("jp-theme", MODES[mode][0]);
    drawTheme();
  });
  // 自動的時候，開著網頁到了早上或傍晚也會換
  const checkTime = () => { if (themeNow(MODES[mode][0]) !== root.dataset.theme) drawTheme(); };
  setInterval(checkTime, 60000);
  document.addEventListener("visibilitychange", checkTime);
  drawTheme();

  document.body.classList.toggle("hide-zh", load("jp-hide-zh") === "true");
  document.body.classList.toggle("no-kana", load("jp-kana") === "false");
  // 播放列上的兩個勾選框
  $("kana").checked = !document.body.classList.contains("no-kana");
  $("hide-zh").checked = document.body.classList.contains("hide-zh");
  $("kana").addEventListener("change", e => setKana(e.target.checked));
  $("hide-zh").addEventListener("change", e => setHideZh(e.target.checked));

  // iPhone 不讓網頁自己安裝，所以在瀏覽器裡提示怎麼加到主畫面；從主畫面打開時不顯示，關掉後也不再出現
  if (/iPhone|iPod/.test(navigator.userAgent) && !navigator.standalone && !load("jp-install-tip")) {
    const tip = h("aside", "install-tip"), close = h("button", "ghost", "知道了");
    close.type = "button";
    close.addEventListener("click", () => { save("jp-install-tip", "off"); tip.remove(); });
    tip.append(h("p", "", "想當成 App 用？按瀏覽器的「分享」，再選「加入主畫面」"), close);
    document.body.append(tip);
  }

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  // 隔天回到還開著的分頁時，換成今天的紅蘿蔔
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || document.querySelector("dialog[open]")) return;
    lessons.forEach(drawBag);
    const list = app.querySelector(".levels"), now = lessons.find(l => String(l.id) === load("jp-lesson"));
    if (list && now) list.replaceWith(roleplay.list(now));
  });
  addEventListener("hashchange", () => show(false));
  show(true);
})();
