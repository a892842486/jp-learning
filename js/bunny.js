// 兔兔與街道的像素畫。app.js 只用到最下面的 window.Bunny。
(function () {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const r = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

  const DAY = {
    sky: ["#a9d6e6", "#bcdfe9", "#cfe8ea", "#e2f0e8"], fuji: "#8fb0c9", snow: "#fbfbf5", hill: "#93bfa0",
    road: "#d9c7a0", curb: "#bfae88", grass: "#8dbd72", window: "#d3eef0", trunk: "#8a6046", sakura: "#f2b9c6", sakura2: "#fbd9df", star: ""
  };
  const NIGHT = {
    sky: ["#17213a", "#1f2c4a", "#2a395a", "#39496c"], fuji: "#33466a", snow: "#8fa0c4", hill: "#33504f",
    road: "#6d6478", curb: "#544d63", grass: "#3f5e55", window: "#f8dc95", trunk: "#4c3a45", sakura: "#a8718b", sakura2: "#c993a8", star: "#ffecaa"
  };

  // 和作品集網站同一隻小兔：x 是左緣，y 是腳的高度
  function rabbit(c, x, y, step, dir, walking) {
    const hop = walking ? Math.round(Math.abs(Math.sin(step)) * 3) : 0;
    const f = walking ? Math.round(Math.sin(step) * 2) : 0, top = y - hop;
    const part = (ox, oy, w, h, col) => r(c, dir > 0 ? x + ox : x + 15 - ox - w, top + oy, w, h, col);
    const s = "#f2d9bd", k = "#d89991";
    r(c, x - 1, y, 17, 1, "rgba(20,40,40,.25)");
    part(2, hop > 1 ? -21 : -22, 4, 9, s); part(9, -23, 4, 10, s); part(3, -20, 2, 6, k); part(10, -21, 2, 6, k);
    part(0, -14, 15, 13, s); part(2, -11, 12, 9, "#fff0db"); part(9, -10, 2, 3, "#45364c"); part(13, -7, 2, 2, "#d88f8c"); part(-2, -6, 3, 4, "#fff");
    part(2 + f, -2, 4, 2, s); part(9 - f, -2, 4, 2, s);
  }

  /* ---------- 五間店（x 是店的左緣，g 是地面高度，每間寬 36） ---------- */
  const SHOPS = {
    konbini(c, x, g, p) {
      r(c, x, g - 24, 36, 24, "#f7f4ea"); r(c, x, g - 24, 36, 2, "#d9d4c4");
      r(c, x, g - 21, 36, 2, "#4f9d78"); r(c, x, g - 19, 36, 2, "#f0a35c"); r(c, x, g - 17, 36, 1, "#d0584a");
      r(c, x + 2, g - 14, 20, 12, p.window); r(c, x + 24, g - 14, 10, 14, p.window); r(c, x + 28, g - 14, 1, 14, "#8d99a5");
      for (let i = 0; i < 6; i++) { r(c, x + 4 + i * 3, g - 10, 2, 3, ["#d0584a", "#4f9d78", "#6a86c4"][i % 3]); r(c, x + 4 + i * 3, g - 5, 2, 3, ["#f0a35c", "#6a86c4", "#d0584a"][i % 3]); }
    },
    bento(c, x, g, p) {
      r(c, x + 1, g - 20, 34, 20, "#e6cfa8"); r(c, x - 1, g - 22, 38, 3, "#a65a4a");
      // 屋頂上的大飯糰
      [4, 7, 9, 11, 13, 15, 17, 17, 15].forEach((w, i) => r(c, x + 18 - w / 2, g - 34 + i * 1.34, w, 2, "#fffdf6"));
      r(c, x + 15, g - 27, 6, 5, "#2f3a4a");
      for (let i = 0; i < 5; i++) r(c, x + 4 + i * 6, g - 18, 5, 5, i % 2 ? "#c9564a" : "#fbf3df");
      r(c, x + 4, g - 12, 28, 6, p.window); r(c, x + 2, g - 6, 32, 2, "#8a6046");
      r(c, x + 7, g - 8, 6, 2, "#c9564a"); r(c, x + 15, g - 8, 6, 2, "#4f9d78"); r(c, x + 23, g - 8, 6, 2, "#2f3a4a");
    },
    super(c, x, g, p) {
      r(c, x - 2, g - 22, 40, 22, "#f3ead2"); r(c, x - 3, g - 27, 42, 6, "#5d9a68"); r(c, x + 10, g - 26, 16, 4, "#fbf3df");
      r(c, x + 12, g - 25, 3, 2, "#d0584a"); r(c, x + 17, g - 25, 3, 2, "#f0a35c"); r(c, x + 22, g - 25, 2, 2, "#5d9a68");
      for (let i = 0; i < 10; i++) r(c, x - 2 + i * 4, g - 20, 4, 3, i % 2 ? "#5d9a68" : "#fffdf6");
      r(c, x + 12, g - 14, 12, 14, p.window); r(c, x + 18, g - 14, 1, 14, "#8d99a5");
      [[0, "#d0584a"], [26, "#f0a35c"]].forEach(([dx, col]) => { r(c, x + dx, g - 5, 10, 5, "#a87b52"); for (let i = 0; i < 3; i++) r(c, x + dx + 1 + i * 3, g - 7, 2, 2, col); });
    },
    sozai(c, x, g, p) {
      r(c, x, g - 21, 36, 21, "#dcb98c"); r(c, x - 2, g - 23, 40, 3, "#7a4a42");
      for (let i = 0; i < 9; i++) r(c, x + i * 4, g - 20, 4, 5, i % 2 ? "#e8894e" : "#fff3dc");
      r(c, x + 2, g - 13, 32, 7, p.window); r(c, x, g - 6, 36, 6, "#8a6046");
      for (let i = 0; i < 5; i++) r(c, x + 4 + i * 6, g - 8, 4, 2, i % 2 ? "#b06a35" : "#d99a4a");
      // 半價貼紙
      r(c, x + 24, g - 32, 11, 11, "#f5d04c"); r(c, x + 25, g - 31, 9, 9, "#d0493a"); r(c, x + 27, g - 30, 1, 2, "#fff"); r(c, x + 31, g - 30, 1, 2, "#fff"); r(c, x + 27, g - 27, 5, 1, "#fff"); r(c, x + 29, g - 30, 1, 7, "#fff"); r(c, x + 27, g - 25, 5, 1, "#fff");
    },
    gyudon(c, x, g, p) {
      r(c, x, g - 20, 36, 20, "#6b4a3f"); r(c, x - 2, g - 28, 40, 8, "#e58a3c"); r(c, x - 2, g - 21, 40, 1, "#b8642a");
      r(c, x + 12, g - 25, 12, 1, "#b06a35"); r(c, x + 11, g - 24, 14, 1, "#fff"); r(c, x + 13, g - 23, 10, 2, "#2f4a7a");
      r(c, x + 4, g - 16, 11, 11, p.window); r(c, x + 20, g - 16, 12, 16, p.window);
      for (let i = 0; i < 3; i++) r(c, x + 20 + i * 4, g - 16, 3, 6, "#2f4a7a");
      r(c, x + 34, g - 17, 5, 7, "#d0493a"); r(c, x + 34, g - 14, 5, 1, "#f5d04c"); r(c, x + 36, g - 19, 1, 2, "#45364c");
    },
    // 還沒指定店面的課先用這間小屋
    house(c, x, g, p) {
      r(c, x + 2, g - 18, 32, 18, "#eadfc6"); for (let i = 0; i < 4; i++) r(c, x + i * 3, g - 19 - i * 2, 36 - i * 6, 2, "#7a5a72");
      r(c, x + 6, g - 13, 9, 7, p.window); r(c, x + 21, g - 13, 8, 13, "#8a6046");
    }
  };

  function tree(c, x, g, p) {
    r(c, x, g - 9, 2, 9, p.trunk); r(c, x - 5, g - 17, 12, 6, p.sakura); r(c, x - 3, g - 20, 8, 4, p.sakura); r(c, x - 3, g - 16, 3, 2, p.sakura2); r(c, x + 2, g - 19, 2, 2, p.sakura2);
  }

  /* ---------- 街道：每一課一間店，小兔會走到你選的那間 ---------- */
  const U = 3, H = 46, G = 38;  // 一格 3px、畫布高 46 格、地面在第 38 格
  function street(canvas, shops) {
    const c = canvas.getContext("2d"), back = document.createElement("canvas");
    let W = 0, night = false, at = 0, x = 0, dir = 1, step = 0, raf = 0, last = 0;
    const target = i => (i + .5) * W / shops.length + 7;  // 站在店門右邊，不擋住店面

    function paintBack() {
      const p = night ? NIGHT : DAY, b = back.getContext("2d");
      back.width = W; back.height = H;
      p.sky.forEach((col, i) => r(b, 0, i * 9, W, 10, col));
      if (p.star) for (let i = 0; i < W / 9; i++) r(b, (i * 53) % W, (i * 17) % 16, 1, 1, p.star);
      const fx = W * .4; // 富士山
      for (let i = 0; i < 26; i++) r(b, fx - 4 - i * 2.2, 7 + i, 8 + Math.round(i * 4.4), 1, i < 6 + (i % 2) ? p.snow : p.fuji);
      for (let i = 0; i < W; i += 2) { const h = 7 + Math.round(Math.sin(i / 17) * 2 + Math.sin(i / 7)); r(b, i, G - h, 2, h, p.hill); }
      r(b, 0, G, W, 1, p.curb); r(b, 0, G + 1, W, H - G, p.road);
      for (let i = 4; i < W; i += 14) r(b, i, G + 5, 6, 1, p.curb);
      shops.forEach((s, i) => {
        const mid = (i + .5) * W / shops.length;
        if (i) tree(b, Math.round(i * W / shops.length) - 1, G, p);
        (SHOPS[s] || SHOPS.house)(b, Math.round(mid) - 18, G, p);
      });
    }
    function paint(walking) {
      c.drawImage(back, 0, 0);
      rabbit(c, Math.round(x), G + 6, step, dir, walking);
    }
    function tick(now) {
      const dt = Math.min(now - last, 50); last = now;
      const d = target(at) - x, go = Math.max(.09, Math.abs(d) * .0022) * dt;
      if (Math.abs(d) <= go) { x = target(at); dir = 1; raf = 0; return paint(false); }
      dir = Math.sign(d); x += dir * go; step += dt * .012;
      paint(true);
      raf = requestAnimationFrame(tick);
    }
    function layout() {
      const w = Math.round(canvas.clientWidth / U);
      if (!w) return;
      cancelAnimationFrame(raf); raf = 0;
      W = canvas.width = w; canvas.height = H;
      x = target(at); paintBack(); paint(false);
    }
    new ResizeObserver(() => { if (Math.round(canvas.clientWidth / U) !== W) layout(); }).observe(canvas);
    return {
      go(i, instant) {
        at = i;
        if (!W) return;
        if (instant || calm.matches) { cancelAnimationFrame(raf); raf = 0; x = target(i); return paint(false); }
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
      },
      night(on) { night = on; if (W) { paintBack(); paint(false); } }
    };
  }

  /* ---------- 播放列上的小路：一句一根紅蘿蔔，小兔邊走邊撿 ---------- */
  function trail(canvas) {
    const V = 2, TH = 28, c = canvas.getContext("2d");
    let W = 0, n = 0, i = 0, x = 0, step = 0, raf = 0, last = 0, wait = false;
    const spot = k => 4 + (W - 26) * (n > 1 ? k / (n - 1) : 0);
    function paint(walking) {
      c.clearRect(0, 0, W, TH);
      r(c, 0, 25, W, 1, "rgba(130,130,150,.45)");
      for (let k = i + 1; k < n; k++) { const s = spot(k) + 8; r(c, s, 20, 2, 1, "#6fa35c"); r(c, s, 21, 2, 3, "#ea8a3f"); }
      rabbit(c, Math.round(x), 25, step, 1, walking);
      if (wait) { const s = x + 17 > W - 12 ? x - 13 : x + 17; r(c, s, 3, 12, 8, "#fffdf6"); [2, 5, 8].forEach(d => r(c, s + d, 6, 2, 2, "#6a5689")); }
    }
    function tick(now) {
      const dt = Math.min(now - last, 50); last = now;
      const d = spot(i) - x;
      if (Math.abs(d) < .6) { x = spot(i); raf = 0; return paint(false); }
      x += d * Math.min(1, dt * .005); step += dt * .014;
      paint(true);
      raf = requestAnimationFrame(tick);
    }
    return {
      start(total) { canvas.hidden = false; W = canvas.width = Math.round(canvas.clientWidth / V); canvas.height = TH; n = total; i = 0; wait = false; x = spot(0); paint(false); },
      to(k) { i = k; wait = false; if (calm.matches) { x = spot(k); return paint(false); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } },
      yourTurn() { wait = true; if (!raf) paint(false); },
      stop() { cancelAnimationFrame(raf); raf = 0; canvas.hidden = true; }
    };
  }

  window.Bunny = { street, trail };
})();
