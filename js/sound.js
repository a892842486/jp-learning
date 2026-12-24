// 小音效：全部用程式合成，不需要音檔。想調大小聲改 VOLUME 就好。
window.Sound = function (on, makeContext) {
  const VOLUME = { pop: .34, step: .26 };
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, out = null;
  // 瀏覽器規定要先點過頁面才能出聲，所以第一次點擊才建立
  function ready() {
    if (!on || !AC) return null;
    if (!ctx) {
      // iPhone 開靜音時預設不放網頁音效；標成「播放」類型就會出聲
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { }
      ctx = makeContext ? makeContext() : new AC();
      out = ctx.createBiquadFilter();  // 濾掉尖銳的高音，聽起來比較圓
      out.type = "lowpass";
      out.frequency.value = 3200;
      out.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume();  // iPhone 接完電話、切走再回來會變成 interrupted
    return ctx;
  }
  // 一個音：音高從 from 滑到 to（花 slide 毫秒），總長 ms，wait 是延後幾毫秒
  function note(from, to, slide, ms, vol, type, wait) {
    const t = ctx.currentTime + wait / 1000, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + slide / 1000);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .005);  // 柔柔地開始，才不會有「喀」一聲
    g.gain.exponentialRampToValueAtTime(.0001, t + ms / 1000);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + ms / 1000 + .01);
  }
  // 啵：低低圓圓的泡泡聲。f 是音高，往上翹一點點才像泡泡，翹太多會太 Q
  function pop(f, wait = 0, vol = VOLUME.pop) {
    note(f * .78, f, 35, 170, vol, "sine", wait);
    note(f * .5, f * .42, 60, 140, vol * .7, "triangle", wait);
    note(f * 2, f * 2, 10, 55, vol * .1, "sine", wait);
  }
  let foot = 0, turn = 0;
  return {
    // 一般按鈕：三個音輪流，連續點也不單調
    tap() { if (ready()) pop([370, 415, 392][turn++ % 3]); },
    // 主要按鈕：啵啵（往上）；關閉：啵啵（往下）
    go() { if (ready()) { pop(370); pop(494, 80); } },
    back() { if (ready()) { pop(415); pop(311, 80); } },
    // 答、答、答：左右腳音高差一點。還沒點過頁面就不出聲
    step() {
      if (!on || !ctx || ctx.state !== "running") return;
      foot ^= 1;
      const f = foot ? 980 : 800;
      note(f, f * .55, 28, 70, VOLUME.step, "triangle", 0);
      note(f * .4, f * .25, 30, 60, VOLUME.step * .7, "sine", 0);
    },
    wear() { if (ready()) { pop(370); pop(440, 75); pop(554, 150); } },
    buy() { if (ready()) [349, 440, 523, 698].forEach((f, i) => { pop(f, i * 90); note(f, f, 10, 260, VOLUME.pop * .25, "sine", i * 90 + 20); }); },
    set(v) { on = v; }
  };
};
