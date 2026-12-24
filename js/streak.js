// 兔兔連勝：每天說出 GOAL 句就打卡。漏掉的日子自動用午睡券；券不夠時兔兔會睡著，
// 但連勝不會歸零，回來說 WAKE 句就能叫醒牠，從原本的天數接下去。
window.Streak = function (saved) {
  const GOAL = 5;         // 一天說出幾句算打卡
  const WAKE = 2;         // 兔兔睡著時，說出幾句叫醒牠
  const MAX_NAPS = 2;     // 午睡券最多幾張，每打卡一天補一張

  // last 是最後結算到哪一天，日期都是「第幾天」的整數
  const s = Object.assign({ count: 0, best: 0, last: null, naps: MAX_NAPS, asleep: false, days: [], napped: [] }, saved);
  // used 是用午睡券抵掉的日子；舊紀錄沒有這一欄，醒著就代表漏掉的都抵掉了
  if (!s.used) s.used = s.asleep ? [] : s.napped.slice();
  if (s.best > s.count) { s.count = s.best; s.asleep = true; }  // 舊版歸零過的連勝，也能叫醒

  // 把上次到昨天之間漏掉的日子結算掉
  function settle(today) {
    if (s.last === null) return;
    const missed = today - s.last - 1;
    if (missed <= 0) return;
    for (let d = Math.max(s.last + 1, today - 7); d < today; d++) {
      s.napped.push(d);
      if (d - s.last <= s.naps) s.used.push(d);  // 先漏的先用券，券用完的日子兔兔就睡著了
    }
    s.napped = s.napped.slice(-60);
    s.used = s.used.slice(-60);
    if (missed > s.naps) s.asleep = true;
    s.naps = Math.max(0, s.naps - missed);
    s.last = today - 1;
  }

  // 說出一句後呼叫，said 是今天一共說出幾句。回傳 "woke"（叫醒）、"done"（打卡）或 ""
  function pick(said, today) {
    settle(today);
    if (said >= GOAL && !s.days.includes(today)) {
      s.asleep = false;
      s.last = today;
      s.best = ++s.count;
      s.naps = Math.min(MAX_NAPS, s.naps + 1);
      s.days = s.days.concat(today).slice(-60);
      return "done";
    }
    if (said >= WAKE && s.asleep) {
      s.asleep = false;
      return "woke";
    }
    return "";
  }

  function view(today) {
    settle(today);
    const week = [];
    for (let d = today - 6; d <= today; d++) {
      week.push({ name: "四五六日一二三"[d % 7], today: d === today, state: s.days.includes(d) ? "done" : s.used.includes(d) ? "ticket" : s.napped.includes(d) ? "nap" : "" });
    }
    return { count: s.count, naps: s.naps, asleep: s.asleep, done: s.days.includes(today), week };
  }

  return { GOAL, WAKE, MAX_NAPS, data: s, pick, view };
};
