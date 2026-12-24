// 店內：13 間店各自的牆面、擺設、櫃檯和店員。畫布寬 200、高 52，左上角是 (0, 0)，y 往下，最小半格。
// back 畫在店員後面，front 是櫃檯和上面的東西；店員站在 x 74～90，兔兔站在 x 113～135，中間不要放重點。
window.Rooms = (function () {
  const row = (n, f) => { for (let i = 0; i < n; i++) f(i); };
  const RED = "#d0493a", GOLD = "#f5d04c", WHITE = "#fffdf6", CREAM = "#fbf3df", WOOD = "#8a6046", TAN = "#a87b52", PALE = "#c79a6a", DARK = "#45364c", NAVY = "#2f4a7a", BLUE = "#4a8fc4", GREEN = "#6fa35c", GLASS = "#d3eef0", STEEL = "#8d99a5", GREY = "#c3c8c4", IRON = "#5a6276", PINK = "#e79bb0";
  const BRIGHT = ["#d0584a", "#4f9d78", "#6a86c4", "#f0a35c", "#e79bb0", "#f0c75e"];
  const art = (d, x, y, name) => Festival.art(d, x, y, name), write = (...a) => Bunny.write(...a);

  /* ---------- 共用的小東西 ---------- */
  const room = (d, wall, floor, line) => { d(0, 0, 200, 52, wall); d(0, 47, 200, 5, floor); d(0, 47, 200, .5, line); };
  const tiles = (d, col, y = 47.5) => row(20, i => d(i * 10 + 4, y, .5, 4.5, col));
  const board = (d, x, y, w, h, col = TAN) => { d(x, y, w, h, col); d(x, y, w, .5, "rgba(255,255,255,.3)"); };
  // 吊燈
  const lamp = (d, x, col = GOLD, y = 4) => { d(x + 2.5, 0, .5, y, DARK); d(x + 1, y, 3.5, 1, col); d(x, y + 1, 5.5, 2, col); d(x + 1.5, y + 3, 2.5, .5, WHITE); };
  // 日光燈
  const tubes = (d, col = WHITE) => row(5, i => d(12 + i * 38, 1.5, 24, 1.5, col));
  const frame = (d, x, y, w, h, edge, inside) => { d(x, y, w, h, edge); d(x + 1, y + 1, w - 2, h - 2, inside); };
  const plant = (d, x, y) => { d(x + 1, y - 4, 4, 4, "#a65a4a"); d(x + .5, y - 4.5, 5, 1, "#c0705e"); d(x + 1, y - 9, 4, 5, GREEN); d(x - .5, y - 7.5, 2.5, 3, "#5f9a5c"); d(x + 4, y - 8.5, 2.5, 3, "#83b878"); d(x + 2, y - 11, 2, 3, "#83b878"); };
  const poster = (d, x, y, col, name, w = 9, h = 11) => { d(x, y, w, h, WHITE); d(x + .5, y + .5, w - 1, h - 4, col); if (name) art(d, x + 2.5, y + 1.5, name); d(x + 1, y + h - 2.5, w - 2, .5, STEEL); d(x + 1, y + h - 1.5, w - 4, .5, GREY); };
  const clock = (d, x, y) => { d(x + 1, y, 5, 7, IRON); d(x, y + 1, 7, 5, IRON); d(x + 1, y + 1, 5, 5, WHITE); d(x + 3, y + 1.5, .5, 2.5, DARK); d(x + 3, y + 3.5, 2, .5, DARK); };
  const bottles = (d, x, y, n, cols, gap = 3) => row(n, i => { const c = cols[i % cols.length], t = 3.5 + i % 2 * .5; d(x + i * gap, y - t, 2, t, c); d(x + .5 + i * gap, y - t - 1, 1, 1, c); d(x + i * gap, y - t + 1.5, 2, 1, WHITE); });
  const boxes = (d, x, y, n, cols, gap = 3.5) => row(n, i => { const c = cols[i % cols.length], t = 3 + i % 3 * .5; d(x + i * gap, y - t, 3, t, c); d(x + i * gap, y - t + 1, 3, .5, WHITE); });
  // 櫃檯本體；top 檯面、front 正面，line 是木板的線
  const desk = (d, top, front, line) => { d(62, 37, 42, 11, front); d(60, 35, 46, 3, top); d(60, 35, 46, .5, "rgba(255,255,255,.35)"); d(62, 38, 42, .5, "rgba(0,0,0,.12)"); if (line) row(5, i => d(69 + i * 7, 38.5, .5, 9.5, line)); };
  const register = (d, x = 95) => { d(x, 29, 8, 6, IRON); d(x + 1, 30, 6, 3, GLASS); d(x + 2, 31, 3, .5, IRON); };
  const tray = d => { d(64, 33.5, 7, 1.5, "#d3dce4"); d(65, 34, 5, .5, STEEL); };

  /* ---------- 店員：毛色、臉、耳朵、圍裙、帽子 ---------- */
  const HATS = {
    officer(d, x, y) { d(x + 1, y - 26, 14, 3, NAVY); d(x, y - 23.5, 16, 1.5, "#22355a"); d(x + 6.5, y - 26, 3, 2.5, GOLD); },
    station(d, x, y) { d(x + 1, y - 26, 14, 2.5, "#2f5a48"); d(x + 1, y - 24, 14, 1, RED); d(x, y - 23, 16, 1.5, "#22443a"); d(x + 7, y - 26, 2, 1.5, GOLD); },
    band(d, x, y, col) { d(x, y - 23, 16, 2, col); d(x + 15, y - 22, 3, 1, col); d(x + 16, y - 21, 2, 2, col); },
    dish(d, x, y) { d(x + 2, y - 24, 12, 2, "#f0e08a"); d(x + 4, y - 25, 8, 1, "#a9d4e4"); row(4, i => d(x + 1 + i * 4, y - 22, 2, 1.5, "#5f9a5c")); },
    nurse(d, x, y) { d(x + 3, y - 26, 10, 4, WHITE); d(x + 3, y - 22.5, 10, .5, "#d5dfd8"); d(x + 7, y - 25.5, 2, 3, "#3f9d6a"); d(x + 6.5, y - 24.5, 3, 1, "#3f9d6a"); },
    cap(d, x, y, col) { d(x + 1, y - 25.5, 14, 3, col); d(x, y - 23, 16, 1.5, col); d(x + 6, y - 25, 4, 1.5, WHITE); },
    scarf(d, x, y, col) { d(x + 1, y - 25, 14, 2.5, col); d(x, y - 23, 16, 1.5, col); row(4, i => d(x + 2 + i * 3.5, y - 24.5, 1, 1, WHITE)); }
  };
  const SHIBA = ["#d99a5b", "#fff3e0", "#8a5a44"], BEAR = ["#8f6248", "#d9b48f", "#6b4636"], CAT = ["#a9a6ad", "#f4f1ee", "#8b8790"];
  const CLERK = {
    airport: { fur: SHIBA, wear: NAVY, hat: "officer", tie: RED },
    cafe: { fur: ["#f3b7bd", "#ffe9e6", "#d97f8d"], wear: "#8fa8dc" },  // 鄰座的客人
    taxi: { fur: SHIBA, wear: "#33507e", hat: "officer", tie: DARK },
    station: { fur: CAT, wear: "#2f5a48", hat: "station", tie: GOLD },
    hotel: { fur: ["#7fb27a", "#d9efcf", "#5f9a5c"], wear: "#8f2f3b", hat: "dish", tie: GOLD, noEar: true },
    konbini: { fur: SHIBA, wear: "#4f9d78" },
    bento: { fur: ["#d08a4e", "#f6dfc0", "#a5642f"], wear: "#4f8fc0", hat: "band", col: "#3f9d5f" },
    super: { fur: BEAR, wear: "#5d9a68", hat: "scarf", col: "#5d9a68" },
    sozai: { fur: BEAR, wear: WHITE, hat: "band", col: "#e08a3c" },
    gyudon: { fur: CAT, wear: "#e58a3c", hat: "cap", col: NAVY },
    izakaya: { fur: ["#c98a5a", "#f6dfc0", "#8f5c38"], wear: NAVY, hat: "band", col: WHITE },
    shopping: { fur: ["#f7f5f0", "#ffffff", "#e6c9cb"], wear: "#d3372f", tie: WHITE },
    clinic: { fur: ["#fffdf6", "#ffe9e6", "#f3b7bd"], wear: "#8fd0c8", hat: "nurse" }
  };
  // 和原本的店員同一個身形，只換毛色和制服
  function clerk(d, shop, x, y, up, open) {
    const o = CLERK[shop] || { fur: SHIBA, wear: "#7a5a72" }, [s, w, ear] = o.fur; y -= up;
    if (!o.noEar) { d(x + 1, y - 27, 4, 5, s); d(x + 11, y - 27, 4, 5, s); d(x + 2, y - 25, 2, 3, ear); d(x + 12, y - 25, 2, 3, ear); }
    d(x, y - 23, 16, 12, s); d(x + 3, y - 17, 10, 6, w); if (!o.hat) { d(x + 3, y - 21, 2, 1, w); d(x + 11, y - 21, 2, 1, w); }
    d(x + 4, y - 19, 2, 2, DARK); d(x + 10, y - 19, 2, 2, DARK); d(x + 7, y - 16, 2, 1, DARK);
    if (open) d(x + 7, y - 14, 2, 2, "#c9564a"); else d(x + 6, y - 14, 4, 1, DARK);
    d(x + 1, y - 11, 14, 14, o.tie ? o.wear : w); if (!o.tie) d(x + 3, y - 11, 10, 14, o.wear);
    if (o.tie) { d(x + 5, y - 11, 6, 2, WHITE); d(x + 7, y - 10, 2, 4, o.tie); } else d(x + 5, y - 7, 6, 3, w);
    if (o.hat) HATS[o.hat](d, x, y, o.col);
  }

  /* ---------- 每間店 ---------- */
  const BACK = {
    // 入境審查：大窗外停著飛機，右邊是行李轉盤
    airport(d) {
      room(d, "#d5dfe4", "#b9c3c9", "#9aa7ae"); tiles(d, "#a9b4ba"); d(0, 0, 200, 5, "#eef2f3"); tubes(d, "#fff3b8"); d(0, 5, 200, .5, "#b4c0c6");
      frame(d, 3, 11, 54, 27, STEEL, "#b9dbe8"); d(4, 32, 52, 5, "#b7bfb8"); d(4, 34.5, 52, .5, WHITE); d(4, 29, 52, 3, "#93bfa0");
      d(12, 24, 32, 6, WHITE); d(44, 25, 3, 4, WHITE); d(47, 26, 1.5, 2, WHITE); d(9, 17, 5, 9, BLUE); d(12, 20, 3, 5, BLUE); d(12, 28.5, 33, 1, BLUE); row(8, i => d(18 + i * 3, 25.5, 1.5, 1.5, IRON)); d(43, 25.5, 2.5, 1.5, IRON); d(24, 29.5, 11, 1.5, GREY); d(27, 31, 4, 2, IRON); d(41, 30, 1, 3.5, IRON); d(16, 30, 1, 3.5, IRON);
      [21, 39].forEach(x => d(x, 11, 1, 27, STEEL)); d(3, 42, 28, 5, IRON); row(3, i => d(4 + i * 9, 39, 8, 4, "#5b7fb0"));  // 候機椅
      d(62, 7.5, 42, 6, "#2d3440"); write(d, "PASSPORT", 73, 9, GOLD); d(65, 9, 4, 3, GOLD); d(66, 10, 2, 1, "#2d3440");
      frame(d, 148, 10.5, 46, 14, IRON, "#22283a"); row(4, i => { d(151, 13 + i * 2.5, 9, 1, GOLD); d(163, 13 + i * 2.5, 15, 1, WHITE); d(182, 13 + i * 2.5, 8, 1, i === 2 ? RED : "#8fd0a0"); });  // 航班看板
      d(142, 38, 56, 7, STEEL); d(142, 37, 56, 2, "#3b4250"); row(9, i => d(144 + i * 6, 37.5, 4, .5, IRON)); d(142, 45, 56, 1, IRON);
      [[146, RED, 7], [158, GOLD, 5], [169, "#4f9d78", 7], [182, BLUE, 6]].forEach(([x, c, t]) => { d(x, 37 - t, 8, t, c); d(x + 2.5, 35.5 - t, 3, 1.5, IRON); d(x + 1.5, 37 - t, .5, t, "rgba(0,0,0,.18)"); d(x + 6, 37 - t, .5, t, "rgba(0,0,0,.18)"); });
    },
    // 咖啡店：這一站是和鄰座的人聊天，所以中間是一張長桌
    cafe(d) {
      room(d, "#ddd0b8", "#a98360", "#8a6046"); tiles(d, "#94704f"); d(0, 30, 200, 17, "#b98f68"); row(25, i => d(i * 8, 30, .5, 17, "#a57c57")); d(0, 29.5, 200, 1, WOOD); d(0, 0, 200, 4, "#2f5a48");
      [24, 82, 108, 166].forEach(x => lamp(d, x, "#2f5a48", 6));
      frame(d, 3, 12, 46, 23, WOOD, GLASS); [18, 33].forEach(x => d(x, 12, 1, 23, WOOD)); d(4, 28, 14, 6, "#93bfa0"); d(19, 27, 14, 7, "#93bfa0"); d(34, 28, 14, 6, "#93bfa0"); d(7, 21, 7, 8, "#f2b9c6"); d(38, 20, 8, 9, "#f2b9c6");
      d(4, 38, 16, 9, "#4f7f6a"); d(2, 41, 3, 6, "#3f6a58"); d(19, 41, 3, 6, "#3f6a58"); d(28, 39, 14, 1.5, PALE); d(34, 40.5, 1.5, 6.5, WOOD); d(32, 37, 3, 2, WHITE); d(37, 36.5, 2.5, 2.5, WHITE); d(37, 37.5, 2.5, 1, "#2f5a48");
      d(142, 11, 26, 15, "#33423a"); d(142, 11, 26, 1, WOOD); art(d, 144, 14, "cup"); row(4, i => { d(151, 14 + i * 2.5, 9, .5, CREAM); d(163, 14 + i * 2.5, 3, .5, GOLD); });
      d(171, 13, 27, 1.5, WOOD); d(171, 21, 27, 1.5, WOOD); row(6, i => { d(172.5 + i * 4, 10.5, 3, 2.5, [WHITE, "#8fb8a0", "#e2bd8a"][i % 3]); d(172.5 + i * 4, 17.5, 3, 3.5, ["#6b4a3c", "#2f5a48"][i % 2]); d(173 + i * 4, 19, 2, 1, CREAM); });
      d(142, 36, 56, 11, "#6b4a3c"); d(141, 34, 58, 2.5, PALE); d(146, 24, 16, 10, GREY); d(146, 24, 16, 2, IRON); d(149, 28, 3, 1, IRON); d(156, 28, 3, 1, IRON); d(149, 31, 3, 2.5, WHITE); d(156, 31, 3, 2.5, WHITE); d(147, 33.5, 14, .5, IRON);  // 咖啡機
      d(167, 26, 5, 8, "#5a4038"); d(167.5, 22.5, 4, 3.5, "#c9b9a0"); d(176, 28, 20, 6, "#e8f3f2"); d(176, 28, 20, .5, WOOD); ["cake", "choco", "cake"].forEach((n, i) => art(d, 178 + i * 6, 30.5, n));
    },
    // 派出所：城鎮地圖、公告，窗外停著計程車
    taxi(d) {
      room(d, "#d5dbd8", "#b7b9b4", "#969a96"); tiles(d, "#a5a8a3"); d(0, 0, 200, 5, "#33507e"); d(0, 5, 200, 1, "#22355a"); tubes(d, "#e8f0f4"); d(0, 39, 200, 8, "#bcc6c6");
      frame(d, 4, 11, 44, 28, WOOD, "#cfe0b0"); d(5, 20, 42, 2, WHITE); d(5, 30, 42, 2, WHITE); d(17, 12, 2, 26, WHITE); d(33, 12, 2, 26, WHITE); d(20, 23, 12, 6, "#a9d4e4"); d(7, 13, 8, 5, "#83b878"); d(36, 33, 9, 4, "#83b878"); d(21, 13, 5, 5, "#f0c75e"); d(36, 14, 6, 4, PINK); d(7, 24, 7, 4, "#e2bd8a"); d(37, 24, 4, 4, "#d0584a"); d(9, 33, 5, 3, "#c9b9d8");
      d(25, 32, 3, 3, RED); d(26, 35, 1, 1.5, RED); d(26, 33, 1, 1, WHITE);
      write(d, "KOBAN", 77.5, 8, "#33507e"); clock(d, 62, 8);
      frame(d, 145, 11, 50, 24, STEEL, "#b9dbe8"); d(146, 28, 48, 6, "#c4b28c"); d(169.5, 11, 1, 24, STEEL);
      d(151, 24, 32, 6, "#f0c04a"); d(157, 19.5, 18, 5, "#f0c04a"); d(159, 20.5, 6.5, 4, GLASS); d(167, 20.5, 6.5, 4, GLASS); d(162, 17, 8, 2.5, WHITE); d(163, 17.5, 6, 1.5, RED); d(151, 27, 32, 1, "#2f6b50"); [156, 174].forEach(x => { d(x, 28.5, 5, 4, DARK); d(x + 1.5, 30, 2, 1.5, GREY); });
      d(144, 37, 22, 1.5, TAN); d(146, 38.5, 1, 8.5, WOOD); d(163, 38.5, 1, 8.5, WOOD); d(172, 36, 12, 11, IRON); row(3, i => { d(173, 37 + i * 3.5, 10, 2.5, STEEL); d(177, 38 + i * 3.5, 2, .5, DARK); }); d(188, 39, 8, 8, "#e9e4d4"); d(188, 39, 8, 1.5, RED);
    },
    // 車站窗口：售票機、時刻表、月台上的新幹線
    station(d) {
      room(d, "#dfd2c0", "#b5aca0", "#8f867b"); tiles(d, "#a0978b"); d(0, 0, 200, 6, "#2f7a45"); d(0, 6, 200, .5, WHITE); d(0, 40, 200, 1, "#f0c75e");
      write(d, "TICKETS", 14, 1.5, WHITE); write(d, "PLATFORM", 158, 1.5, WHITE);
      row(3, i => { const x = 4 + i * 16; d(x, 12, 14, 35, i === 1 ? "#6fa35c" : "#4f8fc0"); d(x + 1, 13, 12, 3, WHITE); d(x + 2, 14, 7, 1, i === 1 ? "#2f7a45" : NAVY); d(x + 1.5, 18, 11, 8, "#22283a"); row(6, k => d(x + 2.5 + k % 3 * 3.5, 19 + Math.floor(k / 3) * 3.5, 2.5, 2.5, BRIGHT[(k + i) % 6])); d(x + 2, 28, 4, 1, DARK); d(x + 8, 28, 4, 2.5, GREY); d(x + 2, 32, 10, 3, "#2d3440"); d(x + 3, 33, 5, .5, GOLD); });
      frame(d, 60, 7.5, 46, 6.5, IRON, "#22283a"); write(d, "NOZOMI", 66, 9.5, "#f0a35c"); d(92, 10, 10, 1, "#8fd0a0");
      frame(d, 142, 10, 56, 30, STEEL, "#c7dfe6"); d(143, 33, 54, 6, "#9a948c"); d(143, 33, 54, 1, "#f0c75e"); d(143, 11, 54, 2, "#7a8590");
      d(148, 19, 49, 13, WHITE); d(145, 23, 5, 9, WHITE); d(143, 27, 3, 5, WHITE); d(143, 28.5, 54, 1.5, BLUE); d(150, 20.5, 6, 3, IRON); row(5, i => d(161 + i * 7, 21.5, 4.5, 4, IRON)); d(143, 32, 54, 1, STEEL); [160, 179].forEach(x => d(x, 10, 1, 30, STEEL));
    },
    // 飯店大廳：鑰匙牆、沙發、電梯
    hotel(d) {
      room(d, "#ddd3c4", "#8f3b45", "#6d2a34"); row(25, i => d(i * 8 + 2, 49, 3, 1, "#b85a62")); d(0, 0, 200, 5, "#6b4a3c"); d(0, 5, 200, .5, "#d9b35c"); d(0, 33, 200, 14, "#a87b52"); row(20, i => d(i * 10, 33, .5, 14, WOOD)); d(0, 32.5, 200, 1, WOOD);
      frame(d, 14, 12, 26, 15, "#d9b35c", "#a3c7d0"); row(8, i => d(23 - i, 16 + i, 8 + i * 2, 1, i < 3 ? WHITE : "#7f9eb6")); d(15, 24, 24, 2, "#93bfa0");
      d(5, 36, 34, 6, "#8f2f3b"); d(4, 39, 36, 6, "#a84450"); d(3, 38, 3.5, 8, "#8f2f3b"); d(38, 38, 3.5, 8, "#8f2f3b"); d(6, 46, 2, 1.5, DARK); d(36, 46, 2, 1.5, DARK); d(11, 37, 5, 4, "#f0c75e"); d(29, 37, 5, 4, "#f0c75e");
      d(47, 27, 1, 20, WOOD); d(44, 21, 7, 6, "#ffe9a8"); d(45, 20, 5, 1, "#ffe9a8"); d(45, 46.5, 5, 1, WOOD);
      frame(d, 57, 8, 52, 27, WOOD, "#c9a37a"); row(10, i => row(5, k => { const x = 59 + i * 5, y = 10 + k * 5; d(x, y, 4, 4, "#6b4a3c"); if ((i * 3 + k) % 4) { d(x + 1.5, y + .5, 1, 1, "#d9b35c"); d(x + 1.5, y + 1.5, 1, 2, k % 2 ? RED : "#d9b35c"); } }));  // 鑰匙牆
      d(146, 12, 26, 35, "#8a6f52"); d(148, 14, 22, 33, "#d9b35c"); d(149, 15, 9.5, 32, "#e3cf9a"); d(159.5, 15, 9.5, 32, "#e3cf9a"); d(154, 8, 10, 3, DARK); d(156, 9, 1.5, 1, GOLD); d(160, 9, 1.5, 1, "#8f6a2c"); d(174, 27, 2, 4, "#d9b35c"); d(174.5, 28, 1, 1, RED);  // 電梯
      d(180, 24, 1, 20, "#d9b35c"); d(195, 24, 1, 20, "#d9b35c"); d(180, 23, 16, 1, "#d9b35c"); d(179, 43, 18, 2, "#d9b35c"); d(181, 45, 2, 2, DARK); d(193, 45, 2, 2, DARK); d(182, 34, 8, 9, "#4f8fc0"); d(185, 32.5, 2, 1.5, IRON); d(187, 37, 7, 6, "#c98a5a"); d(189.5, 35.5, 2, 1.5, WOOD);
    },
    // 便利商店：飲料冰箱、零食架
    konbini(d) {
      room(d, "#f3f0e4", "#cfd6d0", "#a9b4ae"); tiles(d, "#bcc5be"); d(0, 0, 200, 3, "#4f9d78"); d(0, 3, 200, 2, "#f0a35c"); d(0, 5, 200, 1.5, "#d0584a");
      row(3, i => { const x = 3 + i * 17; d(x, 10, 16, 37, "#8d99a5"); d(x + 1, 11, 14, 33, GLASS); d(x + 1, 11, 14, 1, WHITE); row(4, k => { d(x + 1, 19 + k * 8, 14, .5, "#a9b4b8"); bottles(d, x + 2, 19 + k * 8, 4, BRIGHT.slice((i + k) % 3)); }); d(x + 14, 24, .5, 8, IRON); d(x + 2.5, 12, .5, 30, "rgba(255,255,255,.55)"); });
      d(62, 10, 42, 12, "#e4e0d0"); row(3, i => { d(63.5 + i * 13.5, 11, 12, 10, ["#fff3b8", "#fbd9df", "#cfe6ef"][i]); art(d, 66 + i * 13.5, 12, ["fried", "iceP", "onigiri"][i]); d(65 + i * 13.5, 19, 8, .5, RED); });
      [22, 31, 40].forEach((y, k) => { d(144, y, 53, 1, "#a9b4b8"); boxes(d, 145, y, 15, BRIGHT.slice(k)); d(144, y + 1, 53, 1, "#fff3b8"); row(6, i => d(147 + i * 9, y + 1, 3, 1, RED)); }); d(143, 14, 1, 33, STEEL); d(197, 14, 1, 33, STEEL); d(143, 11, 55, 4, "#4f9d78"); write(d, "8-TWELVE", 161, 11.5, WHITE); d(143, 44, 55, 3, "#8d99a5");
    },
    // 便利商店（食物與服務）：便當冷藏架、影印機和提款機
    bento(d) {
      room(d, "#eef3f1", "#c8d3d6", "#9fb0b5"); tiles(d, "#b4c1c5"); d(0, 0, 200, 3, "#3f9d5f"); d(0, 3, 200, 1, WHITE); d(0, 4, 200, 2, "#4f8fc0");
      d(3, 10, 52, 37, "#dfe6e6"); d(3, 10, 52, 3, "#3f9d5f"); write(d, "BENTO", 20, 10.5, WHITE); d(4, 13, 50, 30, "#cfe3e8");
      [23, 32, 41].forEach((y, k) => { d(4, y, 50, 1, WHITE); d(4, y + 1, 50, .5, GREY); row(k === 1 ? 9 : 8, i => art(d, 5 + i * (k === 1 ? 5 : 6), y - (k === 1 ? 4 : 3), k === 1 ? "onigiri" : "bento")); }); d(4, 43, 50, 4, "#b4c1c5");
      d(62, 9, 42, 11, "#3a4a56"); row(4, i => { const x = 63.5 + i * 10; d(x, 10, 9, 9, i % 2 ? "#fff3b8" : WHITE); art(d, x + 2, 11.5, ["leg", "stick", "fried", "leg"][i]); });
      d(145, 12, 20, 35, "#4f8fc0"); d(145, 12, 20, 6, "#2f5f9a"); write(d, "ATM", 151, 13, WHITE); d(148, 20, 14, 8, "#22283a"); d(149, 21, 12, 6, "#a9d4e4"); d(148, 30, 14, 4, GREY); row(4, i => d(149 + i * 3, 31, 2, 2, WHITE)); d(150, 37, 10, 1, DARK);
      d(170, 27, 26, 20, "#e4e8e6"); d(169, 24, 28, 4, "#c3cbca"); d(172, 21, 22, 3, "#aeb8b8"); d(173, 30, 9, 5, "#22283a"); d(174, 31, 7, 3, "#8fd0a0"); d(184, 31, 10, .5, STEEL); d(184, 33, 6, 1.5, WHITE); d(171, 38, 24, .5, STEEL); d(171, 42, 24, .5, STEEL); d(180, 39.5, 6, 1, STEEL); poster(d, 172, 9, "#fbd9df", "gift"); poster(d, 184, 9, "#cfe6ef", "gift2");
    },
    // 超市：蔬果區和乳品冷藏櫃
    super(d) {
      room(d, "#eee6cf", "#c9bfa6", "#a89d82"); tiles(d, "#b8ad93"); d(0, 0, 200, 6, "#5d9a68"); row(13, i => d(i * 16, 6, 8, 3, "#5d9a68")); row(12, i => d(i * 16 + 8, 6, 8, 3, WHITE));
      d(4, 12, 50, 9, "#5a7a4a"); write(d, "VEGETABLE", 11, 13.5, WHITE); d(4, 20, 50, 1, "#83b878");
      [[28, ["melon", "carrot", "lemon", "carrot"]], [38, ["lemon", "melon", "carrot", "melon"]]].forEach(([y, a], k) => { row(4, i => { const x = 4 + i * 12.5; d(x, y, 12, 6 - k, ["#a87b52", "#b98a5e"][i % 2]); d(x, y, 12, .5, PALE); a[i] === "carrot" ? [1, 6].forEach(o => art(d, x + o, y - 3.5, "carrot")) : art(d, x + (a[i] === "lemon" ? 3 : 3.5), y - (a[i] === "lemon" ? 2.5 : 3.5), a[i]); d(x + 4, y + 2, 4, 2, "#fff3b8"); d(x + 5, y + 2.5, 2, .5, RED); }); }); d(4, 43, 50, 4, WOOD);
      frame(d, 62, 11, 42, 10, RED, "#fff3b8"); write(d, "SALE", 63.5, 13.5, RED); write(d, "88", 93, 13.5, RED);
      d(144, 11, 53, 36, "#e4eef0"); d(144, 11, 53, 4, "#4f8fc0"); write(d, "MILK", 163, 11.5, WHITE); d(145, 15, 51, 28, "#cfe6ef");
      [23, 32, 41].forEach((y, k) => { d(145, y, 51, 1, WHITE); row(12, i => { const x = 146 + i * 4.25; const q = Math.round(x * 2) / 2, c = k === 1 ? ["#f0c75e", WHITE][i % 2] : [WHITE, "#fbd9df", "#cfe0b0"][Math.floor(i / 4)]; d(q, y - 5, 3, 5, c); d(q + .5, y - 6, 2, 1, c); d(q, y - 3, 3, 1.5, ["#4f8fc0", RED, "#4f9d78"][(Math.floor(i / 4) + k) % 3]); }); });
    },
    // 熟食區：整排熱食櫃，貼滿半額
    sozai(d) {
      room(d, "#e8d3ae", "#b9976b", "#94744d"); tiles(d, "#a6865d"); row(25, i => d(i * 8, 0, 8, 7, i % 2 ? "#f5d04c" : "#c9332e")); d(0, 7, 200, 1, "#94252a");
      const sticker = (x, y) => { d(x, y, 4, 3, GOLD); d(x + .5, y + .5, 3, 2, RED); d(x + 1.5, y + 1, 1, 1, WHITE); };
      const hot = (x, w, rows) => { d(x, 19, w, 28, "#8a5a3c"); d(x + 1, 20, w - 2, 19, "#fff0c9"); d(x + 1, 20, w - 2, 1, "#ffd37a"); rows.forEach((a, k) => { const y = 29.5 + k * 9; d(x + 1, y, w - 2, .5, STEEL); const n = Math.floor((w - 4) / 7); row(n, i => { const name = a[i % a.length], sx = x + 3 + i * 7; art(d, sx, y - ART(name), name); if ((i + k) % 3 === 1) sticker(sx + .5, y - 1.5); }); }); d(x, 40, w, 1, PALE); row(Math.floor(w / 9), i => d(x + 3 + i * 9, 41.5, 5, 2, "#fff3b8")); };
      const ART = n => Festival.tall(n);
      hot(3, 52, [["fried", "stick"], ["stick", "fried"]]); hot(144, 53, [["bento", "leg"], ["bento", "fried"]]);
      [[8, "leg"], [22, "fried"], [36, "stick"], [149, "bento"], [165, "leg"], [181, "fried"]].forEach(([x, n]) => { d(x, 9.5, 11, 7.5, CREAM); d(x, 9.5, 11, 1, RED); art(d, x + 3, 11.5, n); });
      d(61, 10, 44, 8, "#c9332e"); d(62, 11, 42, 6, GOLD); [63, 68, 92, 97].forEach((x, i) => Festival.word(d, "半額"[i % 2], x, 11.5, "#a8332a"));
    },
    // 牛丼店：食券機、菜單板、廚房的大鍋
    gyudon(d) {
      room(d, "#e6cfae", "#8a6a50", "#6b4a3c"); tiles(d, "#785a43"); d(0, 0, 200, 7, "#e58a3c"); d(0, 7, 200, 1, "#c96f28"); d(0, 38, 200, 9, "#6b4a3c");
      d(4, 11, 19, 36, "#d3372f"); d(5, 12, 17, 5, WHITE); art(d, 11, 12.5, "bowl"); row(12, i => { const x = 6 + i % 4 * 4, y = 19 + Math.floor(i / 4) * 5; d(x, y, 3, 4, [WHITE, "#fff3b8", "#cfe6ef"][Math.floor(i / 4)]); d(x + .5, y + .5, 2, 1.5, BRIGHT[i % 4]); }); d(7, 36, 6, 1.5, DARK); d(16, 35.5, 4, 3, GREY); d(7, 41, 12, 3, DARK);  // 食券機
      row(3, i => { const x = 27 + i * 9.5; d(x, 12, 8.5, 24, CREAM); d(x, 12, 8.5, 1, WOOD); art(d, x + 2, 15, "bowl"); d(x + 1.5, 20, 5.5, .5, DARK); d(x + 1.5, 21.5, 4, .5, RED); art(d, x + 2, 25, ["bowl", "oden", "bento"][i]); d(x + 1.5, 30.5, 5.5, .5, DARK); d(x + 1.5, 32, 4, .5, RED); });
      row(6, i => { const x = 62 + i * 7; d(x, 9, 6, 7, i % 2 ? "#fff3b8" : WHITE); d(x + 1.5, 10, 1, 4.5, DARK); d(x + 3.5, 10, 1, 3, RED); });
      d(142, 10, 56, 28, "#d9dcd8"); row(8, i => d(142 + i * 7, 10, .5, 28, GREY)); row(4, i => d(142, 10 + i * 7, 56, .5, GREY)); d(148, 10, 44, 5, STEEL); d(152, 8, 36, 2, IRON);  // 磁磚牆與抽油煙機
      row(5, i => { d(150 + i * 8, 17, .5, 3, IRON); d(149 + i * 8, 20, 3, 2, IRON); });
      d(142, 36, 56, 11, "#9aa5ab"); d(142, 36, 56, 1, WHITE); d(147, 27, 18, 9, IRON); d(146, 26, 20, 1.5, STEEL); d(148, 25, 16, 1.5, "#8a5a3c"); row(4, i => d(150 + i * 3.5, 24.5, 2, 1, "#c98a5a")); d(172, 29, 11, 7, "#c3372f"); d(171, 28, 13, 1.5, IRON); d(177, 27, 1.5, 1, IRON); row(3, i => { d(187, 34 - i * 2, 7, 1.5, i % 2 ? NAVY : WHITE); d(188, 35.5 - i * 2, 5, .5, GREY); }); [152, 176].forEach(x => { d(x, 39, 4, 1, RED); d(x + 1, 38, 2, 1, "#f0a35c"); });
    },
    // 居酒屋：手寫菜單、酒瓶牆、榻榻米座位
    izakaya(d) {
      room(d, "#a87b55", "#5e4032", "#45302a"); row(17, i => d(i * 12, 0, .5, 47, "#966b48")); d(0, 0, 200, 5, "#4a342b"); d(0, 5, 200, 1, "#6b4a3c"); tiles(d, "#6d4c3c");
      row(8, i => { const x = 4 + i * 6; d(x, 11, 4.5, 14, i % 3 === 1 ? "#ffe9a8" : CREAM); d(x + 1.5, 12.5, 1.5, 1.5, i % 2 ? RED : DARK); d(x + 2, 14.5, .5, 5, DARK); d(x + 1, 16, 2.5, .5, DARK); d(x + 1, 18, 2.5, .5, DARK); d(x + 1.5, 21.5, 1.5, 1.5, RED); });  // 手寫菜單
      d(2, 40, 52, 7, "#c9c08a"); d(2, 40, 52, .5, "#8f8a55"); d(28, 40, .5, 7, "#8f8a55"); d(14, 34, 26, 2, PALE); d(17, 36, 1.5, 4, WOOD); d(36, 36, 1.5, 4, WOOD); art(d, 18, 30.5, "beer"); art(d, 30, 30.5, "beer"); d(24, 32.5, 4, 1.5, WHITE); d(5, 37.5, 7, 2.5, "#8f2f3b"); d(43, 37.5, 7, 2.5, "#8f2f3b");
      row(5, i => { d(62 + i * 8.5, 7, 8, 7, NAVY); d(65 + i * 8.5, 9, 2, 2, WHITE); });  // 布簾
      [20, 30, 40].forEach((y, k) => { d(144, y, 53, 1.5, "#6b4a3c"); row(11, i => { const x = 146 + i * 4.5, c = ["#4f7f4a", "#6b4636", WHITE, "#3f6a8a"][(i + k * 2) % 4]; d(x, y - 6, 3, 6, c); d(x + 1, y - 8, 1, 2, c); d(x, y - 4, 3, 2.5, c === WHITE ? RED : CREAM); }); }); d(143, 11, 1.5, 36, "#4a342b"); d(196.5, 11, 1.5, 36, "#4a342b");
      [[148, "#c9a36a"], [164, "#c9a36a"], [180, "#c9a36a"]].forEach(([x, c]) => { d(x, 42, 12, 5, c); d(x, 43.5, 12, .5, WOOD); d(x + 4, 43, 4, 3, WHITE); d(x + 5, 44, 2, 1, RED); });
    },
    // 左邊服飾店、右邊藥妝店
    shopping(d) {
      room(d, "#f3efe8", "#d6cfc4", "#b0a89b"); tiles(d, "#c6beb2"); d(100, 0, 100, 47, "#fff3c4"); d(0, 0, 100, 6, "#d3372f"); d(100, 0, 100, 6, "#f5c832"); write(d, "USAQLO", 18, 1.5, WHITE); write(d, "MATSUNYA", 157, 1.5, RED); row(13, i => d(100 + i * 8, 6, 4, 2, i % 2 ? WHITE : RED));
      d(4, 12, 30, 1, IRON); d(4, 12, 1, 22, IRON); d(33, 12, 1, 22, IRON); row(5, i => { const x = 6 + i * 5.5, c = [RED, NAVY, WHITE, "#4f9d78", "#f0c75e"][i]; d(x + 1.5, 12, .5, 2, STEEL); d(x, 14, 4.5, 9, c); d(x - .5, 14.5, 5.5, 3, c); d(x + 1.5, 14, 1.5, 1, "#e4e0d8"); });  // 吊著的衣服
      d(3, 27, 32, 20, WHITE); row(3, k => { d(3, 32.5 + k * 6, 32, .5, GREY); row(4, i => row(3, j => d(4.5 + i * 7.5, 31 + k * 6 - j * 1.5, 6, 1, [BRIGHT[(i + k) % 6], "#e4e0d8"][j % 2]))); });  // 折好的衣服
      d(42, 13, 5, 5, "#f2d3b5"); d(39, 18, 11, 12, "#4f8fc0"); d(43, 18, 3, 1.5, WHITE); d(41, 30, 3, 13, NAVY); d(45, 30, 3, 13, NAVY); d(41, 45, 8, 2, GREY); d(44, 43, 1, 2, GREY);  // 假人
      frame(d, 63, 9, 18, 8, RED, WHITE); write(d, "SALE", 65.5, 11, RED); frame(d, 85, 9, 18, 8, "#4f9d78", WHITE); art(d, 90.5, 10.5, "pill");
      d(143, 11, 55, 36, WHITE); [19, 27, 35, 43].forEach((y, k) => { d(143, y, 55, 1, GREY); k % 2 ? boxes(d, 144.5, y, 15, [PINK, "#8fd0c8", "#f0c75e", "#9a86c8"]) : bottles(d, 145, y, 17, ["#4f8fc0", PINK, "#6fa35c", "#f0a35c"]); d(143, y + 1, 55, 1, "#fff08a"); row(5, i => d(146 + i * 11, y + 1, 5, 1, RED)); }); d(143, 44.5, 55, 2.5, RED);
      [[148, 9], [174, 9]].forEach(([x, y]) => { d(x, y, 14, 4, RED); d(x + 1, y + 1, 12, 2, GOLD); });
    },
    // 診所候診室和領藥窗口
    clinic(d) {
      room(d, "#e6efea", "#cfdad4", "#a9bbb2"); tiles(d, "#bccac3"); d(0, 0, 200, 5, "#f6f8f6"); tubes(d, "#fff6d0"); d(0, 28, 200, 2, "#3f8f78"); d(0, 30, 200, 17, "#d3e2da");
      d(6, 9, 15, 18, WHITE); d(6, 9, 15, .5, GREY); [[3.5, 2], [3, 3], [2, 4], [1.5, 5], [1, 5]].forEach(([s, n], k) => row(n, i => { const x = 13.5 - n * s * .75 + i * s * 1.5, q = Math.round(x * 2) / 2, y = [10, 14, 17.5, 20.5, 23][k]; d(q, y, s, .5, DARK); d(q, y, .5, s, DARK); d(q, y + s - .5, s, .5, DARK); }));  // 視力表
      clock(d, 28, 11); poster(d, 40, 9, "#cfe6ef", "heart", 10, 13); d(42, 11, 6, 5, "#d0584a"); art(d, 43, 11.5, "heart");
      d(3, 36, 46, 3, "#4f9d78"); d(3, 31, 46, 4, "#5fae88"); row(3, i => d(18 + i * 15, 31, .5, 8, "#3f8f78")); [6, 25, 44].forEach(x => d(x, 39, 1.5, 8, STEEL));  plant(d, 51.5, 47);
      d(61, 8, 44, 7, "#3f8f78"); art(d, 64, 10, "crossW"); write(d, "CLINIC", 74, 10, WHITE);
      d(143, 9, 31, 38, WHITE); d(143, 9, 31, 4, "#3f8f78"); art(d, 157, 9.5, "crossW"); d(144, 13.5, 29, 26, GLASS); [21, 29, 37].forEach((y, k) => { d(144, y, 29, 1, WHITE); k % 2 ? boxes(d, 145, y, 8, [WHITE, "#8fd0c8", PINK]) : bottles(d, 145, y, 9, ["#c98a4a", "#8fb8dc", "#c98a4a", WHITE]); }); d(158, 13.5, .5, 26, STEEL); row(2, i => { d(144 + i * 15, 40.5, 14, 5.5, "#e4ece8"); d(149 + i * 15, 42.5, 4, 1, STEEL); });  // 藥櫃
      d(177, 9, 21, 1, STEEL); row(5, i => d(177 + i * 2.5, 10, 2, 30, i % 2 ? "#b5dcd6" : "#cbe8e3")); d(190, 33, 8, 3, WHITE); d(189, 36, 9, 5, "#b5dcd6"); d(190, 41, 1, 6, STEEL); d(196, 41, 1, 6, STEEL); d(193, 13, .5, 20, STEEL); d(191.5, 15, 3.5, 6, "#cfe6ef"); d(191.5, 18, 3.5, 3, "#8fc3dc");  // 病床、布簾、點滴
    }
  };

  // 櫃檯：檯面上放這間店真的會有的東西
  const FRONT = {
    airport(d) {
      desk(d, "#e4e8ea", "#2f5f9a"); d(62, 41, 42, 1, GOLD); row(3, i => d(66 + i * 14, 43.5, 8, 2, "#4a7fc0"));
      d(60, 20, 1, 15, STEEL); d(105, 20, 1, 15, STEEL); d(60, 19, 46, 1, STEEL); d(61, 20, 6, 15, "rgba(211,238,240,.45)"); d(98, 20, 7, 15, "rgba(211,238,240,.45)");
      d(64, 32, 5, 3, "#8f2f3b"); d(65.5, 33, 2, 1, GOLD); d(71, 31, 2, 1, IRON); d(70.5, 32, 3, 3, RED); d(94, 30, 7, 5, IRON); d(95, 31, 5, 2.5, "#8fd0a0");  // 護照、印章、螢幕
    },
    cafe(d) {
      d(60, 35, 46, 3, PALE); d(60, 35, 46, .5, "#e2bd8a"); d(66, 38, 2, 10, WOOD); d(98, 38, 2, 10, WOOD); d(64, 47, 6, 1, WOOD); d(96, 47, 6, 1, WOOD);  // 長桌
      art(d, 64, 31, "cup"); art(d, 95, 31.5, "cake"); d(94, 34.5, 6, .5, WHITE); d(74, 33, 5, 2, "#d0584a"); d(74, 34.5, 5, .5, WHITE); d(101, 31, 3, 4, "#2f5a48"); d(101, 30.5, 3, .5, WHITE);
    },
    taxi(d) {
      desk(d, "#b4bcc2", "#7d8a94"); d(64, 40, 12, 7, "#8f9ca6"); d(90, 40, 12, 3, "#8f9ca6"); d(90, 44, 12, 3, "#8f9ca6"); d(69, 43, 2, .5, DARK); d(95, 41, 2, .5, DARK); d(95, 45, 2, .5, DARK);
      d(63, 33, 6, 2, "#3b4250"); d(63.5, 32, 5, 1, "#3b4250"); d(64.5, 33.5, 3, 1, GREY); d(92, 33.5, 9, 1.5, CREAM); d(93, 34, 5, .5, "#83b878"); d(102, 27, .5, 8, IRON); d(98, 26, 5, 1.5, "#4f9d78"); d(70, 33, 2, 2, WHITE);  // 電話、地圖、檯燈
    },
    station(d) {
      desk(d, "#e9e4d8", "#2f7a45"); d(62, 40, 42, 1, WHITE); d(78, 42, 10, 4, WHITE); art(d, 81, 42, "trainIcon");
      d(60, 18, 1, 17, STEEL); d(105, 18, 1, 17, STEEL); d(60, 17, 46, 1.5, "#2f7a45"); register(d, 94); d(64, 33.5, 5, 1.5, "#f0a35c"); d(70, 34, 4, 1, "#a9d4e4"); d(64, 32, 4, 1, WHITE);  // 車票
    },
    hotel(d) {
      desk(d, "#5a4038", "#8a5a42", "#744935"); d(62, 40, 42, .5, "#d9b35c"); d(62, 46, 42, .5, "#d9b35c");
      d(65, 33, 4, 1.5, "#d9b35c"); d(66, 32, 2, 1, "#d9b35c"); d(64.5, 34.5, 5, .5, DARK); d(93, 33.5, 8, 1.5, CREAM); d(97, 33.5, .5, 1.5, GREY); d(101, 31, .5, 3, NAVY);  // 服務鈴、登記簿
      d(70.5, 32, 2, 3, WHITE); d(70, 29, 3, 3, PINK); d(71, 28, 1, 1, "#f08fa8");
    },
    konbini(d) {
      desk(d, "#f3f0e4", "#4f9d78"); d(62, 40, 42, 1.5, "#f0a35c"); d(62, 41.5, 42, 1, "#d0584a"); register(d); tray(d);
      d(62, 27, 10, 8, IRON); d(63, 28, 8, 6, "#fff0c9"); art(d, 64.5, 28, "stick"); d(68, 29, 2.5, 2.5, "#c98235"); d(68, 32, 2.5, 1.5, "#eec07c");  // 熱食櫃
    },
    bento(d) {
      desk(d, "#eef3f1", WHITE); d(62, 40, 42, 2, "#3f9d5f"); d(62, 43, 42, 1, "#4f8fc0"); register(d);
      d(61.5, 26, 12, 9, STEEL); d(62.5, 27, 10, 7, "#fff0c9"); d(62.5, 30.5, 10, .5, STEEL); art(d, 63, 27.5, "fried"); d(63.5, 32, 3, 2, "#c98235"); d(68, 32, 3, 2, "#eec07c"); d(90, 33, 4, 2, "#3b4250"); d(90.5, 33.5, 3, .5, "#8fd0a0");
    },
    super(d) {
      desk(d, "#3b4250", "#e4e0d0"); d(62, 40, 42, 2, "#5d9a68"); d(60, 35, 30, 1, IRON); row(7, i => d(62 + i * 4, 35.5, 2, .5, STEEL)); register(d);  // 輸送帶
      art(d, 61, 31.5, "melon"); d(68, 30, 3, 5, WHITE); d(68.5, 29, 2, 1, WHITE); d(68, 32, 3, 1.5, "#4f8fc0"); d(71.5, 32.5, 3, 2.5, "#f0c75e");
    },
    sozai(d) {
      desk(d, PALE, "#8a5a3c"); d(63, 38.5, 40, 8, "#fff0c9"); d(63, 38.5, 40, .5, STEEL); d(63, 46, 40, .5, STEEL); ["fried", "stick", "fried", "leg", "fried"].forEach((n, i) => art(d, 65 + i * 7.5, 46 - Festival.tall(n), n));
      d(64, 32, 8, 3, WHITE); d(65, 31, 6, 1, "#eec07c"); d(65, 30.5, 3, .5, "#c98235"); d(95, 32, 8, 3, GREY); d(96, 30, 6, 2, STEEL); d(97.5, 33, 3, 1, "#22283a");  // 磅秤
    },
    gyudon(d) {
      desk(d, PALE, "#e58a3c", "#c96f28"); d(62, 46, 42, 2, "#6b4a3c"); art(d, 64, 31.5, "bowl"); d(69.5, 31, 2.5, 4, "#8f2f3b"); row(3, i => d(69.5 + i, 29.5 - i % 2 * .5, .5, 2, CREAM)); art(d, 93, 31.5, "bowl"); d(98.5, 31, 2, 4, "#d0493a"); d(101.5, 31.5, 2, 3.5, "#3a2c30"); d(99, 30.5, 1, .5, WHITE);
    },
    izakaya(d) {
      desk(d, "#8a5a3c", "#6b4a3c", "#573a30"); d(62, 29, 12, 6, "#3b3a44"); d(63, 28.5, 10, 1, "#e0702e"); row(4, i => { d(63.5 + i * 2.5, 26.5, 1.5, 2.5, ["#eec07c", "#c98235"][i % 2]); d(64 + i * 2.5, 29, .5, 2, CREAM); });  // 烤台
      art(d, 92, 31.5, "beer"); d(98, 30, 2, 5, WHITE); d(98.5, 29, 1, 1, WHITE); d(98, 32, 2, 1, BLUE); d(101, 33, 2, 2, WHITE); d(76, 41, 14, 5, CREAM); d(78, 42.5, 7, .5, RED); d(78, 44, 10, .5, DARK);
    },
    shopping(d) {
      desk(d, WHITE, "#d3372f"); d(83, 38, 21, 10, "#f5c832"); d(87, 41, 12, 4, WHITE); art(d, 91, 41, "pill"); d(67, 41, 11, 4, WHITE); row(2, i => d(69 + i * 4, 42, 3, 2, "#d3372f")); register(d);
      d(62, 28, 8, 7, "#c9a37a"); d(63.5, 26, .5, 2, WOOD); d(68, 26, .5, 2, WOOD); d(63.5, 26, 5, .5, WOOD); d(64.5, 30, 3, 3, "#d3372f"); art(d, 71, 31.5, "lotion");  // 購物袋、防曬
    },
    clinic(d) {
      desk(d, WHITE, "#eef5f1"); d(62, 40, 42, 1.5, "#3f8f78"); d(80, 42.5, 6, 2, "#3f9d6a"); d(82, 42, 2, 4, "#3f9d6a"); d(81.5, 42.5, 3, 2, "#3f9d6a");
      d(64, 30, 3, 5, "#cfe6ef"); d(65, 28.5, 1, 1.5, STEEL); d(65, 28, 2.5, .5, STEEL); d(69, 32, 4, 3, "#8fd0c8"); d(69.5, 31, 3, 1, WHITE); d(93, 33.5, 8, 1.5, WHITE); d(94, 34, 5, .5, "#8fd0c8"); d(95, 32, 4, 1.5, "#d0584a"); d(95, 32, 2, 1.5, WHITE); d(101, 30, 3, 5, "#c98a4a"); d(101, 29, 3, 1, WHITE); d(101, 32, 3, 1.5, WHITE);  // 消毒液、面紙、病歷、藥瓶
    }
  };

  return {
    back(d, shop) { if (BACK[shop]) BACK[shop](d); else room(d, "#eadfc6", "#d9c7a0", "#b9a67c"); },
    clerk,
    front(d, shop) { if (FRONT[shop]) FRONT[shop](d); else { desk(d, PALE, TAN, WOOD); register(d); tray(d); } }
  };
})();
