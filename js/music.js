// 背景音樂：像風一樣，來一小段、停一陣子再來。全部是這個網站自己的曲子，用程式合成，不需要音檔。
// 想改大小聲改 VOLUME；想改休息多久改 REST（秒，最短和最長）。
// song 是歌名（一直放那一首）、"random"（隨機）或空字串（靜音）
window.Music = function (song, isNight, makeContext) {
  const VOLUME = .8, REST = [14, 32], HUSHED = .6;
  const AC = window.AudioContext || window.webkitAudioContext;
  let loud = 1, ctx = null, master = null, duck = null, room = null, piece = null;
  let nextAt = 0, last = -1, quiet = 0;

  function ready() {
    if (!song || !AC || document.hidden) return false;
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { }
      ctx = makeContext ? makeContext() : new AC();
      master = ctx.createGain();
      master.gain.value = VOLUME * loud;
      duck = ctx.createGain();
      duck.connect(master).connect(ctx.destination);
      room = Music.room(ctx, duck);
      nextAt = ctx.currentTime + 1.5;
      setInterval(tick, 250);
    }
    if (ctx.state !== "running") ctx.resume();
    return true;
  }
  function tick() {
    if (!song || document.hidden) return;
    if (ctx.state !== "running") { ctx.resume(); return; }  // iPhone 唸完語音、接完電話後要叫醒
    if (ctx.currentTime < nextAt) return;
    const chosen = Music.TUNES.findIndex(t => t.name === song);
    // 隨機：白天和夜晚各有幾首，不連續放同一首
    // 主題曲（theme）白天晚上都會出現，打開網站第一首一定是主題曲：白天「出發」，晚上「散場後」
    const night = isNight();
    const pool = Music.TUNES.map((t, i) => i).filter(i => { const t = Music.TUNES[i]; return last < 0 ? t.theme && t.night === night : (t.theme || t.night === night) && i !== last; });
    last = chosen < 0 ? pool[Math.floor(Math.random() * pool.length)] : chosen;
    piece = ctx.createGain();
    piece.connect(room);
    const at = ctx.currentTime + .1;
    nextAt = at + Music.play(ctx, piece, Music.TUNES[last], at) + REST[0] + Math.random() * (REST[1] - REST[0]);
  }
  const glide = (node, to, sec) => {
    node.gain.cancelScheduledValues(ctx.currentTime);
    node.gain.setTargetAtTime(to, ctx.currentTime, sec / 3);
  };
  // 正在放的那首很快地淡掉
  function cut() {
    const old = piece;
    piece = null;
    if (!old) return;
    glide(old, 0, .4);
    setTimeout(() => old.disconnect(), 700);
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ready();
  });

  return {
    wake: ready,  // 瀏覽器規定要先點過頁面才能出聲
    // 唸日文時音樂只小聲一點點，唸完馬上回來；練習時也要聽得到
    hush(v) {
      clearTimeout(quiet);
      if (!ctx) return;
      if (v) glide(duck, HUSHED, .3);
      else quiet = setTimeout(() => glide(duck, 1, 1.2), 600);
    },
    // 1 是原本的音量，2 是最大聲。耳朵對音量的感覺不是照倍數，所以多乘一次
    volume(v) {
      loud = v ** 1.4;
      if (ctx && song) glide(master, VOLUME * loud, .15);
    },
    set(v) {
      song = v;
      if (ctx) cut();
      if (song && ready()) nextAt = ctx.currentTime + .5;
      else if (ctx) setTimeout(() => { if (!song) ctx.suspend(); }, 800);
    }
  };
};

/* ---------- 曲子 ----------
   bpm 是速度，beats 是一小節幾拍，tone 是主旋律的音色。
   theme 是主題曲；extra 是額外疊上去的小聲部，寫法和 tune 一樣。
   chords 一小節一個和弦（由低到高）；tune 是主旋律，「音:拍數」，「-」是休息，| 只是方便看小節。 */
Music.TUNES = [
  { name: "散步", night: false, bpm: 66, beats: 4, tone: "keys",
    chords: "C3 G3 B3 E4|F2 C3 A3 E4|E3 B3 D4 G4|A2 G3 C4 E4|D3 A3 C4 F4|G2 F3 B3 D4|C3 G3 D4 E4|C3 G3 E4",
    tune: "G4:1 C5:.5 D5:.5 E5:2|-:1 D5:.5 C5:.5 A4:2|G4:1 B4:.5 D5:.5 G5:1.5 E5:.5|E5:3 -:1|-:1 F5:.5 E5:.5 C5:1 A4:1|D5:1.5 B4:.5 G4:2|E5:.5 D5:.5 C5:3|-:4" },
  { name: "曬太陽", night: false, bpm: 84, beats: 3, tone: "keys",
    chords: "F2 C3 A3 E4|A#2 F3 A3 D4|F2 C3 A3 E4|A#2 F3 A3 D4|A2 G3 C4 E4|D3 A3 C4 F4|G2 F3 A#3 D4|C3 G3 A#3 D4|F2 C3 A3 E4|A#2 F3 A3 D4|G2 F3 A#3 D4|C3 G3 A#3 E4|F2 C3 A3 D4|F2 C3 A3",
    tune: "A4:2 C5:1|D5:2 C5:1|A4:3|-:3|C5:2 E5:1|F5:2 D5:1|A#4:1 A4:1 G4:1|G4:3|A4:2 C5:1|D5:1 F5:1 D5:1|A#4:2 D5:1|C5:1 A#4:1 G4:1|A4:3|-:3" },
  { name: "便當", night: false, bpm: 72, beats: 4, tone: "chip",
    chords: "G2 D3 B3 F#4|E3 B3 D4 G4|C3 G3 B3 E4|D3 A3 C4 G4|G2 D3 B3 F#4|B2 F#3 A3 D4|C3 G3 B3 E4|D3 A3 C4 F#4|G2 D3 B3 E4",
    tune: "-:.5 B4:.5 D5:1 E5:1 D5:1|B4:3 -:1|-:.5 G4:.5 A4:1 B4:.5 E5:1.5|A4:3 -:1|-:.5 B4:.5 D5:1 G5:1 F#5:1|D5:3 -:1|E5:1 D5:.5 B4:.5 G4:2|A4:2 F#4:2|G4:4" },
  { name: "月台", night: true, bpm: 58, beats: 4, tone: "bell",
    chords: "A2 G3 B3 C4|F2 C3 A3 E4|C3 G3 B3 E4|G2 D3 B3 E4|A2 G3 B3 C4|F2 C3 A3 E4|C3 G3 D4 E4",
    tune: "E5:1.5 D5:.5 B4:2|C5:1 A4:3|-:1 G4:.5 B4:.5 E5:2|D5:3 -:1|E5:1 G5:1 E5:2|C5:1 A4:1 G4:2|E4:4" },
  { name: "燈籠", night: true, bpm: 60, beats: 4, tone: "chip",
    chords: "D3 A3 E4 F#4|B2 F#3 A3 D4|G2 D3 B3 F#4|A2 E3 B3 D4|D3 A3 E4 F#4|B2 F#3 A3 D4|G2 D3 B3 F#4|D3 A3 E4",
    tune: "F#5:1 E5:.5 D5:.5 B4:2|A4:3 -:1|B4:1 D5:1 E5:2|-:1 A4:.5 B4:.5 E5:2|F#5:1 A5:1 F#5:1 E5:1|D5:3 -:1|B4:1 A4:.5 B4:.5 D5:2|A4:1 D5:3" },
  // 主題曲一：早上出門，腳步輕輕的。中間有兩小節只剩伴奏和遠遠的回音
  { name: "出發", theme: true, night: false, bpm: 104, beats: 4, tone: "pluck", feel: "bounce",
    chords: "C3 G3 C4 E4|A2 G3 C4 E4|F2 A3 C4 E4|G2 G3 B3 D4|C3 G3 C4 E4|E3 G3 B3 D4|F2 A3 C4 E4|C3 G3 C4 E4|C3 G3 D4 E4|F2 A3 C4 E4|A2 G3 C4 E4|E3 G3 B3 D4|F2 A3 C4 E4|C3 G3 C4 E4|D3 A3 C4 F4|E3 G3 B3 D4|F2 A3 C4 E4|G2 G3 C4 D4|C3 G3 C4 E4|E3 G3 B3 D4|F2 A3 C4 E4|C3 G3 C4 E4|F2 A3 C4 E4|C3 G3 E4",
    tune: "G4:.5 C5:.5 D5:.5 E5:1 -:.5 G5:1|E5:1 C5:1 -:2|A4:.5 C5:.5 D5:.5 E5:1 -:.5 C5:1|D5:2 -:2|G4:.5 C5:.5 D5:.5 E5:1 -:.5 G5:1|B5:1 G5:1 -:2|A5:1 G5:.5 E5:.5 C5:1 D5:1|C5:2 -:2|-:4|-:4|-:1 E5:.5 A5:1 G5:.5 E5:1|D5:1.5 B4:.5 -:2|-:1 C5:.5 E5:1 D5:.5 C5:1|G4:2 -:2|-:1 F5:.5 A5:1 F5:.5 D5:1|E5:1 G5:1 -:2|A5:.5 G5:.5 E5:1 C5:1 D5:1|D5:2 -:2|G4:.5 C5:.5 D5:.5 E5:1 -:.5 G5:1|B5:1 G5:1 -:2|A5:1 G5:.5 E5:.5 C5:1 D5:1|C5:2 -:2|-:2 E5:.5 D5:.5 C5:1|C5:4",
    extra: [{ tone: "bell", vol: .04, tune: "-:32|G5:.5 E5:.5 -:3|-:2 A5:.5 G5:.5 -:1|-:12|-:2 G5:.5 E5:.5 -:1|-:32|-:4|-:2 C6:2" }] },
  // 主題曲二：祭典散場，提著燈籠慢慢走回家。前面有點捨不得，中間想起煙火亮了起來，最後用「散步」的旋律到家
  { name: "散場後", theme: true, night: true, bpm: 76, beats: 3, tone: "flute",
    chords: "D3 A3 D4 F4|A#2 F3 A3 D4|G2 F3 A#3 D4|A2 E3 A3 D4|D3 A3 D4 F4|A#2 F3 A3 D4|G2 F3 A#3 D4|A2 E3 G3 E4|D3 A3 D4 F4|A#2 F3 A3 D4|F2 C3 A3 C4|E3 G3 C4 E4|D3 A3 C4 F4|A#2 F3 A3 D4|F2 C3 A3 C4|E3 G3 C4 E4|A#2 F3 A3 D4|C3 G3 C4 E4|A#2 F3 A3 D4|C3 G3 C4 F4|D3 A3 D4 F4|A#2 F3 A3 D4|G2 F3 A#3 D4|C3 G3 A#3 E4|F2 C3 A3 C4|F2 C3 A3 D4",
    tune: "A4:2 A#4:.5 A4:.5|F4:1.5 E4:.5 D4:1|-:1 D4:1 F4:1|E4:3|A4:2 D5:1|F5:1.5 E5:.5 D5:1|A#4:1 A4:1 F4:1|A4:3|-:3|-:3|C5:1 F5:.5 G5:.5 A5:1|G5:2 E5:1|F5:1 D5:1 A4:1|D5:3|C5:1 F5:.5 G5:.5 A5:1|C6:2 G5:1|A5:1 F5:1 D5:1|G5:3|-:3|-:3|A4:2 A#4:.5 A4:.5|F4:1.5 E4:.5 D4:1|-:1 D5:1 A#4:1|A#4:1 G4:2|C5:1 F5:.5 G5:.5 A5:1|F5:3",
    extra: [
      // 遠遠的煙火：咚一聲，火花亮晶晶地落下來
      { tone: "drum", vol: .2, tune: "-:24|A2:3|-:27|A2:2 A2:1" },
      { tone: "bell", vol: .045, tune: "-:25|F6:.5 D6:.5 A5:.5 F5:.5|-:28|A5:.5 D6:.5 F6:.5 D6:.5|-:.5 C6:.5 G5:.5 E5:.5 -:1|-:15|-:1 A5:.5 C6:.5 F6:1" }] },
  // 「散步」的夜晚版：同一段旋律，走慢一點
  { name: "回家", night: true, bpm: 56, beats: 4, tone: "bell",
    chords: "C3 G3 B3 E4|A2 G3 C4 E4|F2 C3 A3 E4|G2 D3 B3 E4|C3 G3 B3 E4|F2 C3 A3 E4|C3 G3 D4 E4",
    tune: "G4:1 C5:.5 D5:.5 E5:2|-:2 G5:1 E5:1|C5:1 A4:3|D5:1 B4:3|G4:1 C5:.5 D5:.5 E5:2|E5:1 C5:1 A4:2|C5:4" }
];

// 把一首曲子從 at 秒開始排進去，回傳整首有幾秒
Music.play = function (ctx, out, song, at) {
  const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const hz = n => 440 * 2 ** ((NOTES.indexOf(n.slice(0, -1)) + 12 * n.slice(-1) - 57) / 12);
  // 音色：[波形, 幾倍頻, 音量, 幾秒消失]
  const TONES = {
    keys: [["triangle", 1, 1, 2.2], ["sine", 2, .18, 1.1], ["sine", 4, .04, .25]],
    bell: [["sine", 1, 1, 2.8], ["sine", 3, .12, .9], ["sine", 5, .03, .3]],
    chip: [["triangle", 1, .8, 2], ["square", 1, .1, 1.3]],
    pluck: [["triangle", 1, 1, 1], ["sine", 2, .25, .4], ["sine", 3, .08, .15]],
    flute: [["sine", 1, 1, 2.6], ["triangle", 1, .3, 1.8], ["sine", 2, .1, 1.2]],
    drum: [["sine", 1, 1, .9], ["sine", .5, .8, 1.2]],
    soft: [["sine", 1, 1, 3], ["triangle", 1, .35, 1.6]]
  };
  const beat = 60 / song.bpm, bars = song.chords.split("|"), total = bars.length * song.beats * beat;
  // 風：開頭輕輕吹來，中間吹過，最後慢慢散掉
  const breeze = t => .55 + .45 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - at) / total)));
  function strike(name, t, vol, tone) {
    const when = t + Math.random() * .018;  // 像人彈的，不會每下都剛剛好
    for (const [type, times, amount, fade] of TONES[tone]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), peak = vol * amount * breeze(t) * (.88 + Math.random() * .12);
      o.type = type;
      o.frequency.value = hz(name) * times;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(peak, when + (tone === "flute" ? .07 : .018));  // 笛子是慢慢吹出來的
      g.gain.exponentialRampToValueAtTime(peak * .001, when + fade * 1.6);
      o.connect(g).connect(out);
      o.start(when);
      o.stop(when + fade * 1.6 + .02);
    }
  }
  // 伴奏：低音一下，和弦慢慢撥開；每隔一小節少彈幾個音，留空間
  bars.forEach((bar, i) => {
    const t = at + i * song.beats * beat, [low, ...rest] = bar.split(" ");
    strike(low, t, .15, "soft");
    // 輕快的曲子：第二拍和第四拍輕輕跳一下，隔一小節只跳一下
    if (song.feel === "bounce") {
      rest.forEach(n => strike(n, t + beat, .04, "pluck"));
      if (i % 2 === 0) rest.slice(1).forEach(n => strike(n, t + beat * 2.5, .03, "pluck"));
      return;
    }
    rest.slice(i % 2 ? 1 : 0).forEach((n, k) => strike(n, t + (k + 1) * beat * (song.beats === 3 ? .66 : .75), .055, "soft"));
  });
  for (const part of [{ tune: song.tune, tone: song.tone, vol: .15 }, ...(song.extra || [])]) {
    let t = at;
    part.tune.split(/[| ]/).forEach(s => {
      const [n, len] = s.split(":");
      if (n !== "-") strike(n, t, part.vol, part.tone);
      t += len * beat;
    });
  }
  return total;
};

// 圓一點、遠一點：濾掉高音，加上小房間的回音
Music.room = function (ctx, out) {
  const tone = ctx.createBiquadFilter(), echo = ctx.createConvolver(), wet = ctx.createGain();
  tone.type = "lowpass";
  tone.frequency.value = 2400;
  const len = Math.floor(ctx.sampleRate * 2), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  echo.buffer = buf;
  wet.gain.value = .45;
  tone.connect(out);
  tone.connect(echo).connect(wet).connect(out);
  return tone;
};
