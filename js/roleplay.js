// 角色扮演：對方用語音問，你先開口，再對答案。app.js 會把共用的工具傳進來。
window.Roleplay = function ({ h, jpEl, toLine, speak, stopAll, load, save, carrot, onChange, onCheckin, onLeave, festival }) {
  const TIMES = 3;     // 同一關建議練幾次，練滿才推薦下一關
  const LISTEN = 5;    // 對話、單字、補充：聽幾句拿一根紅蘿蔔
  const SHADOW = 2;    // 影子跟讀：跟幾句拿一根
  const DOUBLE = 2;    // 同一關第二次起，每句拿幾根紅蘿蔔（第一次是 1 根）
  const SLOW = 30000;  // 超過 30 秒多半是離開了，不列入平均

  /* ---------- 紀錄：said 是每一句，runs 是每一關 ---------- */
  let data = {};
  try { data = JSON.parse(load("jp-roleplay")) || {}; } catch (e) { /* 資料壞掉就重新記 */ }
  data.said = data.said || {};
  data.runs = data.runs || {};
  // 紅蘿蔔總數；舊紀錄沒有這一欄，就從已經說出來的句子算起
  if (!data.total) data.total = Object.values(data.said).filter(s => s.ok).length;
  Object.values(data.said).forEach(s => { if (s.ok && !s.n) s.n = 1; });  // n 是這一句說過幾次
  const store = () => save("jp-roleplay", JSON.stringify(data));

  /* ---------- 日期：花丸過幾天會淡掉 ---------- */
  const KEEP = [1, 3, 7, 14, 30];  // 第 1 次拿到花丸保持 1 天，隔天以後再拿到就保持 3 天，依此類推
  const day = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const today = () => day(Date.now());

  /* ---------- 連勝 ---------- */
  const streak = Streak(data.streak);
  if (!data.streak) {
    // 這個功能上線前練過的日子也算
    const days = new Set(Object.values(data.runs).flat().map(r => day(r.at)));
    [...days].filter(d => d <= today()).sort((a, b) => a - b).forEach(d => streak.pick(streak.GOAL, d));
  } else {
    // 舊版重新整理後沒把打卡存起來，從練習紀錄把漏掉的日子補回來
    const said = {};
    Object.values(data.runs).flat().forEach(r => { const d = day(r.at); said[d] = (said[d] || 0) + r.ok; });
    Object.keys(said).map(Number).filter(d => d > (streak.data.last ?? -1) && d <= today() && said[d] >= streak.GOAL)
      .sort((a, b) => a - b).forEach(d => streak.pick(said[d], d));
  }
  data.streak = streak.data;  // 之後打卡都直接改在這份紀錄上
  store();
  // 今天說了幾句，同一句重複說也算
  if (!data.now) data.now = { day: today(), n: Object.values(data.said).filter(s => s.day === today()).length };
  const pickedToday = () => data.now.day === today() ? data.now.n : 0;
  let party = "";  // 剛叫醒兔兔（woke）或打完卡（done），等關卡結束再慶祝

  /* ---------- 關卡：小段練習（對話的小標題）、隨機抽問（drills）、整課一次走完 ---------- */
  function levels(lesson) {
    const parts = [];
    lesson.dialogue.forEach(d => {
      if (d.title || !parts.length) parts.push({ title: d.title || lesson.title, lines: [] });
      if (!d.title) parts[parts.length - 1].lines.push(d);
    });
    const all = [...lesson.dialogue, ...lesson.vocab, ...(lesson.notes || [])];
    const find = key => all.find(d => d.audio === key);
    const drills = (lesson.drills || []).map(l => ({
      title: l.title, kind: "隨機抽問",
      rounds: l.rounds.map(r => [
        ...(r.ask ? [{ ...find(r.ask), who: "clerk", name: find(r.ask).name || lesson.clerk || "店員", zh: r.askZh || find(r.ask).zh }] : []),
        { ...find(r.say), who: "me", zh: r.hint }
      ])
    }));
    const whole = { title: "整課一次走完", kind: "整課一次走完", lines: lesson.dialogue.filter(d => !d.title) };
    return [...parts.map(l => ({ ...l, kind: "小段練習" })), ...drills, whole]
      .map(l => ({ ...l, lines: l.lines || l.rounds.flat() }))
      .filter(l => l.lines.some(d => d.who === "me"))
      .map((l, i) => ({ ...l, i, id: lesson.id + ":" + l.title, mine: l.lines.filter(d => d.who === "me") }));
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const runs = level => data.runs[level.id] || [];
  const last = level => runs(level)[runs(level).length - 1];
  const times = level => { const r = last(level); return r ? r.n || runs(level).length : 0; };  // 練過幾次

  // 花丸還剩幾天；0 以下是淡掉了，null 是還沒拿到
  function stamp(level) {
    const days = [...new Set(runs(level).filter(r => r.ok === r.total).map(r => day(r.at)))];
    if (!days.length) return null;
    return days[days.length - 1] + KEEP[Math.min(days.length, KEEP.length) - 1] - today();
  }
  // 整課的花丸：每一關都拿到才有；有任何一關淡掉就一起變淡
  function lessonStamp(lesson) {
    const all = levels(lesson).map(stamp);
    return all.includes(null) ? null : Math.min(...all);
  }

  // 這一站一共開口說了幾次，重複說同一句也算；街上的祭典靠這個變熱鬧
  function spoken(lesson) {
    const keys = [...new Set(levels(lesson).flatMap(l => l.mine.map(d => d.audio)))];
    return keys.reduce((sum, k) => sum + ((data.said[k] || {}).n || 0), 0);
  }
  const sec = ms => (ms / 1000).toFixed(1) + " 秒";
  function compare(now, before) {
    const diff = before - now;
    if (Math.abs(diff) < 50) return "和上次一樣";
    return (diff > 0 ? "比上次快 " : "比上次慢 ") + sec(Math.abs(diff));
  }

  /* ---------- 畫面 ---------- */
  const dialog = h("dialog", "stage");
  document.body.append(dialog);
  tapOutside(dialog, onLeave);
  let run = 0;  // 每次開始或離開就 +1，用來中斷上一輪
  const leave = () => { run++; stopAll(); if (scene) scene.stop(); };
  let scene = null;
  dialog.addEventListener("close", () => {
    leave();
    if (party) onCheckin();
    party = "";
  });

  function button(text, cls, onClick) {
    const b = h("button", "big " + cls, text);
    b.type = "button";
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }

  // 顯示幾顆按鈕，等你按其中一顆，回傳是第幾顆
  function choose(foot, labels) {
    return new Promise(resolve => {
      foot.replaceChildren(...labels.map((t, i) => button(t, i ? "plain" : "main", () => { foot.replaceChildren(); resolve(i); })));
      foot.firstElementChild.focus({ preventScroll: true });
    });
  }

  async function open(lesson, level) {
    leave();
    const before = data.total, worth = times(level) ? DOUBLE : 1;
    const stageBefore = festival().unlocked(lesson);
    const my = ++run, live = () => my === run;

    const top = h("div", "stage-top");
    const close = button("離開", "plain small", () => dialog.close());
    const count = h("span", "count");
    const name = h("h2", "", level.title);
    close.dataset.sound = "back";
    const bag = h("span", "bag");
    const drawEarned = () => { bag.innerHTML = carrot + `<span>${data.total - before}</span>`; };
    drawEarned();
    top.append(name, count, bag, close);
    const canvas = h("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const talk = h("div", "stage-talk"), foot = h("div", "stage-foot");
    dialog.replaceChildren(top, canvas, talk, foot);
    dialog.setAttribute("aria-label", "角色扮演：" + level.title);
    if (!dialog.open) dialog.showModal();
    scene = Bunny.counter(canvas, lesson.shop, festival().stage(lesson));

    // 店員說話：先只給聲音，聽不懂再看字幕
    async function clerk(d) {
      const line = h("div", "stage-line");
      const box = h("div", "cue");
      const text = h("div", "cue-text");
      text.hidden = true;
      text.append(jpEl("div", "jp", d.jp), h("div", "sub", d.zh));
      const again = button("再聽一次", "plain small", () => play());
      const show = button("看字幕", "plain small", () => { text.hidden = false; show.remove(); });
      const tools = h("div", "tools");
      tools.append(again, show);
      box.append(h("div", "who", d.name), text, tools);
      line.append(box);
      talk.replaceChildren(line);
      const play = async () => {
        scene.talk(true);
        await speak(toLine(d, box));
        if (live()) scene.talk(false);
      };
      await play();
    }

    // 輪到你：給中文提示，說完按鈕，再對答案
    async function me(d) {
      const old = data.said[d.audio];
      const box = h("div", "cue mine");
      const clock = h("span", "clock", "0.0 秒");
      box.append(h("div", "who", d.lang === "en" ? "輪到你，試著用英文說" : "輪到你，試著用日文說"), h("p", "hint", d.zh), clock);
      if (!talk.querySelector(".stage-line") || talk.querySelector(".mine")) talk.replaceChildren();
      talk.append(box);
      box.scrollIntoView({ block: "nearest" });
      scene.think(true);
      const t0 = performance.now();
      const timer = setInterval(() => {
        if (!live()) return clearInterval(timer);
        clock.textContent = sec(performance.now() - t0);
      }, 100);
      const picked = await choose(foot, ["我說完了，對答案", "想不起來"]);
      clearInterval(timer);
      if (!live()) return null;
      const ms = performance.now() - t0;
      scene.think(false);

      clock.textContent = picked ? "" : sec(ms) + (old && old.ms && ms < SLOW ? "，" + compare(ms, old.ms) : "");
      const answer = h("div", "answer");
      answer.append(jpEl("div", "jp", d.jp));
      box.append(answer);
      const again = button("再聽一次", "plain small", () => speak(toLine(d, box)));
      box.append(again);
      box.scrollIntoView({ block: "nearest" });
      speak(toLine(d, box));
      let ok = false;
      if (picked) await choose(foot, ["跟著唸一次，繼續"]);
      else ok = (await choose(foot, ["說出來了", "卡住了"])) === 0;
      if (!live()) return null;
      stopAll();
      if (ok) {
        data.total += worth;
        data.now = { day: today(), n: pickedToday() + 1 };
        const rec = data.said[d.audio] = { ok: true, n: ((old && old.n) || 0) + 1, day: today(), ms: ms < SLOW ? Math.round(ms) : (old && old.ms) || 0 };
        if (!rec.ms) delete rec.ms;
        party = streak.pick(pickedToday(), today()) || party;
        store();
        onChange(lesson);
        scene.cheer();
        drawEarned();
        bag.append(h("i", "plus", "+" + worth));
      }
      return { d, ok, ms, old: old && old.ms };
    }

    const results = [];
    const lines = level.rounds ? shuffle(level.rounds).flat() : level.lines;
    for (const d of lines) {
      if (d.who !== "me") { await clerk(d); if (!live()) return; continue; }
      count.textContent = (results.length + 1) + " / " + level.mine.length;
      const r = await me(d);
      if (!r) return;
      results.push(r);
    }

    // 卡住的句子，連同店員的問題再練一次，直到說出來
    const queue = results.filter(r => !r.ok).map(r => r.d);
    while (queue.length) {
      count.textContent = "卡住的還有 " + queue.length + " 句";
      const d = queue.shift(), ask = lines[lines.indexOf(d) - 1];
      talk.replaceChildren();
      if (ask && ask.who !== "me") { await clerk(ask); if (!live()) return; }
      const r = await me(d);
      if (!r) return;
      if (!r.ok) queue.push(d);
    }

    finish(lesson, level, results, data.total - before, stageBefore);
  }

  function finish(lesson, level, results, picked, stageBefore) {
    const before = last(level);
    const timed = results.filter(r => r.ok && r.ms < SLOW);
    const avg = timed.length ? timed.reduce((a, r) => a + r.ms, 0) / timed.length : 0;
    const rec = { ok: results.filter(r => r.ok).length, total: results.length, ms: Math.round(avg), at: Date.now(), n: times(level) + 1 };
    data.runs[level.id] = runs(level).concat(rec).slice(-20);
    store();
    onChange(lesson);

    const perfect = rec.ok === rec.total;
    const talk = dialog.querySelector(".stage-talk"), foot = dialog.querySelector(".stage-foot");
    dialog.querySelector(".count").textContent = "";
    const sum = h("div", "summary");
    sum.append(h("h3", "", perfect ? "過關！得到花丸" : "這一關走完了"));
    const st = streak.view(today());
    if (party) {
      const box = h("div", "checkin");
      box.insertAdjacentHTML("beforeend", Bunny.face("done"));
      const text = h("div");
      text.append(h("strong", "", party === "done" ? `今天打卡成功！連勝 ${st.count} 天` : `${Bunny.name()}醒了！連勝 ${st.count} 天都還在`));
      text.append(h("span", "sub", st.done ? st.naps < streak.MAX_NAPS ? `午睡券補一張，現在有 ${st.naps} 張` : "午睡券是滿的，安心睡" : `今天再說出 ${streak.GOAL - pickedToday()} 句就打卡`));
      box.append(text);
      if (party === "done") box.insertAdjacentHTML("beforeend", Bunny.ticket(true));
      sum.append(box);
      scene.dance();
    } else if (st.asleep) {
      sum.append(h("p", "sub", `再說出 ${streak.WAKE - pickedToday()} 句就能叫醒${Bunny.name()}`));
    } else if (!st.done) {
      sum.append(h("p", "sub", `今天再說出 ${streak.GOAL - pickedToday()} 句就能打卡`));
    }
    if (perfect) sum.append(h("p", "sub", `花丸會保持 ${stamp(level)} 天，之後再來練一次`));
    if (perfect) sum.insertAdjacentHTML("afterbegin", Bunny.HANAMARU);
    // 這一輪讓店升級了
    const grown = festival().unlocked(lesson);
    if (grown > stageBefore) {
      const box = h("div", "checkin"), icon = h("canvas", "lamp"), text = h("div");
      Festival.icon(icon);
      text.append(h("strong", "", `解鎖「${festival().name(grown)}」！`), h("span", "sub", festival().stage(lesson) < grown ? "到「夏日祭典」就能換上" : "這間店變熱鬧了，回街上看看"));
      box.append(icon, text);
      sum.querySelector("h3").after(box);
    }
    sum.append(h("p", "", `第一次就說出來：${rec.ok} / ${rec.total} 句` + (before ? `（上次 ${before.ok} 句）` : "")));
    if (avg) sum.append(h("p", "", `平均 ${sec(avg)}` + (before && before.ms ? "，" + compare(avg, before.ms) : "，下次再來就能比較有沒有變快")));
    if (picked) sum.append(h("p", "", `撿到 ${picked} 根紅蘿蔔` + (rec.n > 1 ? "（重複練習，每句兩根）" : "")));
    const ul = h("ul");
    results.forEach(r => {
      const li = h("li");
      li.append(jpEl("span", "jp", r.d.jp), h("span", r.ok ? "" : "miss", !r.ok ? "卡住了" : r.ms < SLOW ? sec(r.ms) : "說出來了"));
      ul.append(li);
    });
    sum.append(ul);
    talk.replaceChildren(sum);
    dialog.scrollTop = 0;
    scene.cheer();

    // 大按鈕就是建議的下一步：同一關先練滿 TIMES 次，再往下一關。一直按大按鈕就好
    const next = levels(lesson)[level.i + 1], onward = next && rec.n >= TIMES;
    const again = button(onward ? "再來一次" : "再來一次，紅蘿蔔兩倍", onward ? "plain" : "main", () => open(lesson, level));
    foot.replaceChildren(again);
    if (next) foot[onward ? "prepend" : "append"](button("下一關：" + next.title, onward ? "main" : "plain", () => open(lesson, next)));
    foot.firstElementChild.focus({ preventScroll: true });
  }

  // 課程頁上的關卡清單
  const NOTE = {
    "小段練習": "對方先開口，你先自己說，再對答案。",
    "隨機抽問": "把補充的句子也排進來，順序每次都不一樣，練臨場反應。",
    "整課一次走完": "從頭到尾不中斷，像真的走進店裡。"
  };
  function list(lesson) {
    const box = h("div", "levels");
    let kind = "", ol;
    const all = levels(lesson);
    // 下一個該練的：還沒練滿或還沒過的第一關，都好了就挑花丸淡掉的
    const next = all.find(l => stamp(l) === null || times(l) < TIMES) || all.find(l => stamp(l) <= 0);
    all.forEach(l => {
      if (l.kind !== kind) {
        kind = l.kind;
        ol = h("ol");
        box.append(h("h3", "", kind), h("p", "lead", NOTE[kind]), ol);
      }
      const li = h("li"), b = h("button", "level"), r = last(l), left = stamp(l);
      b.type = "button";
      const text = h("span", "level-text");
      text.append(h("strong", "", l.title.replace("隨機抽問：", "")), h("span", "sub", `你要說 ${l.mine.length} 句` + (r
        ? `，練了 ${times(l)} 次` + (r.ms ? `，平均 ${sec(r.ms)}` : "")
        : "")));
      if (left !== null) text.append(h("span", "sub", left > 0 ? `花丸還能保持 ${left} 天` : "花丸淡掉了，該複習囉"));
      b.append(h("span", "num", String(l.i + 1)), text);
      if (l === next) {
        b.classList.add("up-next");
        b.append(h("span", "tag", times(l) >= TIMES ? stamp(l) === null ? "再試一次" : "該複習了" : r ? `再練 ${TIMES - times(l)} 次` : l.i ? "接著這關" : "從這裡開始"));
      }
      if (left !== null) b.insertAdjacentHTML("beforeend", Bunny.HANAMARU);
      b.classList.toggle("faded", left !== null && left <= 0);
      b.addEventListener("click", () => open(lesson, l));
      li.append(b);
      ol.append(li);
    });
    return box;
  }

  return {
    list, spoken, lessonStamp,
    // 聽完或跟讀完一句：累積到一根就放進總數。不算進連勝和祭典，那兩個只看自己開口說的
    hear(shadow) {
      const sum = (data.heard || 0) + 1 / (shadow ? SHADOW : LISTEN), got = sum > .999 ? 1 : 0;
      data.heard = Math.max(0, sum - got);
      if (data.heard < .001) data.heard = 0;
      data.total += got;
      store();
      return got;
    },
    heard: () => data.heard || 0,
    totals: () => ({ today: pickedToday(), all: data.total }),
    streak() {
      const v = streak.view(today());
      store();
      return { ...v, said: pickedToday(), left: Math.max(0, (v.asleep ? streak.WAKE : streak.GOAL) - pickedToday()), max: streak.MAX_NAPS };
    }
  };
};
