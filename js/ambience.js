// 白噪音：跟背景音樂分開，一直輕輕地放。全部用程式合成，不需要音檔。
// 想改大小聲改 VOLUME；想加一種就在 Ambience.KINDS 多寫一個。
window.Ambience = function (kind, makeContext) {
  const VOLUME = .9, HUSHED = .3;
  const AC = window.AudioContext || window.webkitAudioContext;
  const made = {};  // 做過的聲音留著，切回來不用重做
  let loud = 1, ctx = null, duck = null, now = null, quiet = 0, idle = 0;

  function ready() {
    if (!kind || !AC || document.hidden) return;
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { }
      ctx = makeContext ? makeContext() : new AC();
      duck = ctx.createGain();
      duck.connect(ctx.destination);
      // iPhone 唸完語音、接完電話後要叫醒
      setInterval(() => { if (kind && !document.hidden && ctx.state !== "running") ctx.resume(); }, 1000);
    }
    if (ctx.state !== "running") ctx.resume();
    if (!now || now.kind !== kind) setTimeout(start, 60);  // 先讓畫面反應，再花零點幾秒做聲音
  }
  const glide = (node, to, sec) => {
    node.gain.cancelScheduledValues(ctx.currentTime);
    node.gain.setTargetAtTime(to, ctx.currentTime, sec / 3);
  };
  function stop() {
    if (!now) return;
    glide(now.gain, 0, .6);
    now.source.stop(ctx.currentTime + 1.2);
    now = null;
  }
  function start() {
    if (!kind || now && now.kind === kind) return;
    stop();
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    if (!made[kind]) {
      const data = Ambience.make(kind);
      made[kind] = ctx.createBuffer(1, data.length, Ambience.RATE);
      made[kind].getChannelData(0).set(data);
    }
    source.buffer = made[kind];
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(duck);
    source.start(0, Math.random() * source.buffer.duration);
    now = { kind, source, gain };
    glide(gain, VOLUME * loud, 1.5);
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ready();
  });

  return {
    wake: ready,  // 瀏覽器規定要先點過頁面才能出聲
    // 唸日文時變小聲，唸完再慢慢回來
    hush(v) {
      clearTimeout(quiet);
      if (!ctx) return;
      if (v) glide(duck, HUSHED, .3);
      else quiet = setTimeout(() => glide(duck, 1, 2), 2000);
    },
    // 1 是原本的音量，2 是最大聲
    volume(v) {
      loud = v ** 1.4;
      if (now) glide(now.gain, VOLUME * loud, .15);
    },
    // 空字串是關掉
    set(v) {
      kind = v;
      clearTimeout(idle);
      if (kind) return ready();
      if (!ctx) return;
      stop();
      idle = setTimeout(() => ctx.suspend(), 1300);
    }
  };
};

Ambience.RATE = 24000;
Ambience.KINDS = [["cafe", "咖啡廳"], ["library", "圖書館"], ["rain", "雨聲"], ["sea", "海浪"], ["bugs", "蟲鳴"]];

// 做出一段可以無縫重播的聲音：所有聲音都繞著圈寫進去，尾巴會接回開頭
Ambience.make = function (kind) {
  const SR = Ambience.RATE, rnd = (a, b) => a + Math.random() * (b - a);
  const LENGTH = { cafe: 32, library: 34, rain: 12, sea: 27, bugs: 18 }, N = LENGTH[kind] * SR, out = new Float32Array(N);
  const add = (i, v) => { out[((i % N) + N) % N] += v; };

  // 沙沙聲：濾過高低音的雜訊。先多跑一秒，再把多出來的疊回開頭，接縫就聽不到
  function hiss(low, high, level) {
    const a = 1 - Math.exp(-2 * Math.PI * high / SR), b = 1 - Math.exp(-2 * Math.PI * low / SR), F = SR;
    let x = 0, x2 = 0, y = 0;
    for (let i = 0; i < N + F; i++) {
      x += a * (Math.random() * 2 - 1 - x);
      x2 += a * (x - x2);
      y += b * (x2 - y);
      const fade = i < F ? Math.sin(i / F * Math.PI / 2) : i >= N ? Math.cos((i - N) / F * Math.PI / 2) : 1;
      add(i, (x2 - y) * fade * level(i / SR % LENGTH[kind]));
    }
  }
  // 一聲「叮」或「咚」：音高從 from 滑到 to，慢慢消失
  function ring(at, from, to, sec, vol) {
    let p = 0;
    const len = Math.floor(sec * SR);
    for (let i = 0; i < len; i++) {
      const k = i / len;
      p += 2 * Math.PI * (to + (from - to) * Math.exp(-k * 12)) / SR;
      add(Math.floor(at * SR) + i, Math.sin(p) * vol * Math.exp(-k * 6) * Math.min(1, i / 40) * (1 - k));
    }
  }
  // 一小段沙沙聲：從 low～high 的雜訊，shape(0～1) 決定怎麼變大變小
  function rustle(at, sec, low, high, vol, shape) {
    const a = 1 - Math.exp(-2 * Math.PI * high / SR), b = 1 - Math.exp(-2 * Math.PI * low / SR), len = Math.floor(sec * SR);
    let x = 0, x2 = 0, y = 0;
    for (let i = 0; i < len; i++) {
      x += a * (Math.random() * 2 - 1 - x);
      x2 += a * (x - x2);
      y += b * (x2 - y);
      add(Math.floor(at * SR) + i, (x2 - y) * vol * shape(i / len));
    }
  }
  const swell = k => Math.sin(Math.PI * k);

  if (kind === "cafe") {
    // 咖啡廳：沒有人說話，只有杯盤、攪拌、倒咖啡和遠遠的奶泡機
    hiss(90, 500, t => .5 + .08 * Math.sin(2 * Math.PI * t / 16));
    hiss(500, 1800, () => .05);
    const clink = (t, vol) => { const f = rnd(1500, 2300); ring(t, f, f, .32, vol); ring(t, f * 1.52, f * 1.52, .2, vol * .4); ring(t, f * 2.31, f * 2.31, .1, vol * .15); };
    for (const t of [1.2, 6.4, 11.1, 17.8, 23.5, 28.9]) {
      clink(t + rnd(0, .8), rnd(.05, .1));
      if (Math.random() < .6) clink(t + rnd(.95, 1.2), rnd(.03, .06));
    }
    ring(4.3, 170, 95, .25, .22);   // 杯子放回桌上
    ring(20.6, 160, 90, .25, .2);
    for (let k = 0; k < 7; k++) clink(13.5 + k * .36 + rnd(0, .05), rnd(.012, .025));  // 小湯匙攪一攪
    rustle(8, 2.6, 900, 3800, .16, k => swell(k) ** .5 * (.85 + .15 * Math.sin(k * 60)));  // 奶泡機
    rustle(25.5, 2.4, 350, 1500, .3, k => swell(k) ** .6 * (.7 + .3 * Math.sin(k * 90) * Math.sin(k * 37)));  // 倒咖啡
  }
  if (kind === "library") {
    // 圖書館：翻頁、鉛筆寫字，偶爾有人把書放下
    hiss(80, 420, () => .35);
    hiss(420, 2500, () => .035);
    const page = (t, vol) => {
      rustle(t, .34, 700, 4200, vol * .55, k => swell(k) * (.6 + .4 * Math.sin(k * 45)));        // 手指搓起書角
      rustle(t + .3, .42, 450, 5200, vol, k => k < .55 ? (k / .55) ** 2 : ((1 - k) / .45) ** 2);  // 唰地翻過去
      rustle(t + .74, .2, 250, 1600, vol * .7, k => (1 - k) ** 2);                               // 紙落下來
    };
    for (const t of [1.5, 8.2, 15.6, 20.4, 28.3]) page(t + rnd(0, 1), rnd(.3, .5));
    // 寫字：一筆一筆的沙沙聲
    for (const from of [4, 11.4, 23.6])
      for (let t = from; t < from + 3.2; t += rnd(.13, .3)) rustle(t, rnd(.06, .16), 1500, 5000, rnd(.1, .22), swell);
    ring(18.6, 130, 75, .28, .22);
    rustle(18.6, .12, 200, 1500, .2, k => (1 - k) ** 2);
  }
  if (kind === "rain") {
    hiss(500, 5200, t => .55 + .08 * Math.sin(2 * Math.PI * t / 12));
    hiss(80, 420, () => .5);
    // 屋簷滴下來的水
    for (let i = 0; i < 70; i++) { const f = rnd(700, 1900); ring(rnd(0, 12), f * .8, f, rnd(.03, .09), rnd(.02, .1)); }
  }
  if (kind === "sea") {
    // 三道浪，每道九秒：慢慢推上來，再嘩地退下去
    const wave = (t, late) => { const k = ((t - late) / 9 % 1 + 1) % 1; return k < .38 ? (k / .38) ** 2 : ((1 - k) / .62) ** 1.6; };
    hiss(90, 600, t => .5 + 1.3 * wave(t, 0));
    hiss(500, 3600, t => .04 + .5 * wave(t, .5));
  }
  if (kind === "bugs") {
    // 鈴蟲：鈴——鈴——，兩三隻輪流；後面是更遠的蟋蟀
    const chirp = (at, hz, sec, beat, vol) => {
      const n = Math.floor(sec * SR), p = 2 * Math.PI * hz / SR;
      for (let i = 0; i < n; i++) add(Math.floor(at * SR) + i, Math.sin(p * i) * Math.sin(Math.PI * i / n) * (.5 - .5 * Math.cos(2 * Math.PI * beat * i / SR)) * vol);
    };
    for (const [hz, start, gap, vol] of [[3900, .4, 4.5, .1], [4150, 2.6, 6, .06]])
      for (let t = start; t < LENGTH.bugs; t += gap) for (let k = 0; k < 3; k++) chirp(t + k * .75, hz, .65, 26, vol);
    for (let t = 1.5; t < LENGTH.bugs; t += 1.5) chirp(t + rnd(0, .3), 3300, .28, 18, .025);
    hiss(120, 900, t => .22 + .1 * Math.sin(2 * Math.PI * t / 9));
  }

  // 每種聲音調成差不多大聲
  let sum = 0, peak = 0;
  for (const v of out) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
  const scale = Math.min({ cafe: .026, library: .024, rain: .03, sea: .045, bugs: .022 }[kind] / Math.sqrt(sum / N), .6 / peak);
  for (let i = 0; i < N; i++) out[i] *= scale;
  return out;
};
