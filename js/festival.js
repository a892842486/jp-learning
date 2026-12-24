// 祭典裝飾：每間店分三階段，越刷越熱鬧。SHOPS 是店外，ROOMS 和 INSIDE 是店內。
(function () {
  const STEPS = [10, 40, 100];  // 在這一站開口說幾次，升到第一、二、三階段

  const row = (n, f) => { for (let i = 0; i < n; i++) f(i); };
  const RED = "#d0493a", WINE = "#a8332a", GOLD = "#f5d04c", LIGHT = "#ffe08a", ORANGE = "#f0a35c", WHITE = "#fffdf6", CREAM = "#fbf3df";
  const WOOD = "#8a6046", DARK = "#45364c", NAVY = "#2f4a7a", BLUE = "#4a8fc4", GREEN = "#6fa35c", LEAF = "#4f7f4a", PINK = "#e79bb0";

  /* ---------- 點陣圖：把圖案用文字排出來，一個字是半格，「.」是空的 ---------- */
  // 相鄰的同色格子會合併成大長方形，所以複雜的圖案也不會畫太多次。結果記在 done，只算一次
  const done = new Map();
  function rects(rows) {
    if (done.has(rows)) return done.get(rows);
    const g = rows.map(s => [...s]), out = [];
    g.forEach((line, y) => line.forEach((ch, x) => {
      if (ch === ".") return;
      let w = 1, h = 1;
      while (g[y][x + w] === ch) w++;
      while (g[y + h] && row.every(g[y + h], x, w, ch)) h++;
      row(h, j => row(w, i => { g[y + j][x + i] = "."; }));
      out.push([x / 2, y / 2, w / 2, h / 2, ch]);
    }));
    done.set(rows, out);
    return out;
  }
  row.every = (line, x, w, ch) => { for (let i = 0; i < w; i++) if (line[x + i] !== ch) return false; return true; };
  const pic = (d, x, y, rows, colors) => rects(rows).forEach(([ox, oy, w, h, ch]) => d(x + ox, y + oy, w, h, colors[ch]));

  /* ---------- 文字（9×9 點） ---------- */
  const KANJI = {
    夏: ["#########", "....#....", "..######.", "..#....#.", "..######.", "..#....#.", "##.#..##.", "...####..", "###....##"],
    祭: [".###.####", "#..#....#", ".#.#.#.#.", "..#...#..", ".#.###.#.", "#.......#", ".#######.", ".#..#..#.", "#..##...#"],
    り: ["..#...#..", "..#...#..", "..#...#..", "..#...#..", "..#.#.#..", "...#..#..", "......#..", ".....#...", "...##...."],
    金: ["...###...", "..#...#..", ".#######.", "#...#...#", ".#######.", "....#....", ".#..#..#.", "..#.#.#..", "#########"],
    魚: ["..#####..", ".#...#...", "########.", ".#..#..#.", ".#######.", ".#..#..#.", ".#######.", ".#..#..#.", "#.#..#..#"],
    日: [".#######.", ".#.....#.", ".#.....#.", ".#.....#.", ".#######.", ".#.....#.", ".#.....#.", ".#.....#.", ".#######."],
    駅: ["####.####", "#.#..#..#", "####.#..#", "#.#..#..#", "#.#..####", "####.#.#.", "...#.#.#.", "##.##...#", "..##....#"],
    弁: ["...#.....", "...#..#..", "..#....#.", "#########", "...#..#..", "...#..#..", "#########", "...#..#..", "..#...#..", ".#....#.."],
    牛: ["....#....", ".#..#....", ".#######.", "#...#....", "#...#....", "....#....", "#########", "....#....", "....#....", "....#...."],
    丼: ["..#...#..", "..#...#..", "#########", "..#...#..", "..##..#..", "..#.#.#..", "..#...#..", "#########", ".#....#..", ".#....#.."],
    半: ["....#....", "....#....", ".#..#..#.", "..#.#.#..", "....#....", "#########", "....#....", "#########", "....#....", "....#...."],
    額: [".#.......", ".#..#####", "####..#..", "#.#.#####", ".#..#...#", "#.#.#####", "...##...#", "###.#####", "#.#..#.#.", "#####...#"],
    焼: [".....#...", "..#..#...", "#.#######", "#.#..#...", "#.#######", "..#.#..#.", ".#.######", ".#..#.#..", "#...#.#.#", "#.##..###"],
    鳥: ["....#....", "...#.....", ".######..", ".#....#..", ".######..", ".#....#..", ".########", "........#", ".#.#.#..#", "#.#.#.##."],
    酒: ["#..######", ".#...#...", "...######", "#..#.#..#", ".#.##.###", "...#....#", "...######", ".#.#....#", "#..######"],
    氷: ["....#....", ".#..#....", "..#.#...#", "....#..#.", "###.#.#..", "..#.##...", "..#.#.#..", ".#..#..#.", "#...#...#", "...##...."],
    浴: ["#...#..#.", ".#.#....#", ".........", "#....###.", ".#..#...#", "...#.....", "....#####", ".#..#...#", "#...#####"],
    衣: ["....#....", "....#....", "#########", "...##....", "..#.#..#.", ".##..##..", "#.#..#...", "..#.#.#..", "..##...##"],
    お: ["...#.....", "...#.....", ".#####.#.", "...#....#", "...#.....", "..#####..", ".#.#...#.", "#..#....#", "#..#....#", ".##...##."],
    で: ["...######", "###.#....", "...#...#.", "..#..#..#", "..#...#..", "..#......", "...#.....", "....##..."],
    ん: ["....#....", "....#....", "...#.....", "...#.....", "...##....", "..#..#...", "..#..#..#", ".#...#..#", ".#....##."]
  };
  const word = (d, ch, x, y, col) => pic(d, x, y, KANJI[ch], { "#": col });

  /* ---------- 每間店都能用的小道具 ---------- */
  const LANTERN = ["...kkk...", ".rrlylrr.", "rrlyyylrr", "RRLYYYLRR", "rrlyyylrr", "RRLYYYLRR", "rrlyyylrr", ".RRLYLRR.", "...kkk...", "....g...."];
  const SMALL = ["..kkk..", ".rlylr.", "rrlylrr", "RRLYLRR", "rrlylrr", ".RLYLR.", "..kkk.."];
  const paper = lit => lit
    ? { k: DARK, r: "#e2604a", R: "#cf4f3e", l: "#f7b866", L: "#f0a35c", y: "#fff3b8", Y: LIGHT, g: GOLD }
    : { k: DARK, r: RED, R: "#bd3f33", l: "#ee8f6a", L: "#e08460", y: CREAM, Y: "#f0dcc0", g: GOLD };
  // 慢慢輕晃：每 2 秒換一邊，i 讓每顆錯開
  const sway = (t, i) => (t + i * 5) % 16 < 8 ? 0 : .5;
  const lantern = (d, x, y, t, i, lit) => { d(x + 2, y - 1, .5, 1, DARK); pic(d, x + sway(t, i), y, LANTERN, paper(lit)); };

  // 垂下來的繩子，回傳某個 x 的高度，好把東西掛在上面
  function rope(d, x0, y0, x1, y1, sag) {
    const at = x => { const k = (x - x0) / (x1 - x0); return Math.round((y0 + (y1 - y0) * k + sag * 4 * k * (1 - k)) * 2) / 2; };
    let from = x0;
    for (let x = x0; x <= x1; x += .5) if (x === x1 || at(x) !== at(from)) { d(from, at(from), Math.max(.5, x - from), .5, "#5d4037"); from = x; }
    return at;
  }
  const small = (d, x, at, t, i, lit) => pic(d, x + sway(t, i) - 1.5, at(x) + .5, SMALL, paper(lit));
  // 三角旗
  const FLAG = ["#####", "#####", ".###.", ".###.", "..#.."];
  const flags = (d, xs, at) => xs.forEach((x, i) => pic(d, x, at(x + 1) + .5, FLAG, { "#": [RED, GOLD, BLUE, PINK, GREEN, ORANGE][i % 6] }));

  // 紅白布棚，n 條，每條寬 2 格，下緣是波浪
  function awning(d, x, y, n, a = RED, b = CREAM) {
    d(x, y, n * 2, .5, WINE);
    row(n, i => { const c = i % 2 ? b : a; d(x + i * 2, y + .5, 2, 3, c); d(x + i * 2 + .5, y + 3.5, 1, .5, c); d(x + i * 2, y + 3, 2, .5, i % 2 ? "#e6d5b8" : "#b53d31"); });
  }

  // 動物的正面：和店員同一種方方的臉。wear 是衣服顏色，band 是頭巾
  function animal(d, x, y, fur, face, ear, wear, band) {
    d(x, y - 2, 2, 2, ear); d(x + 5, y - 2, 2, 2, ear); d(x, y - 1, 7, 6, fur); d(x + 1, y + 2, 5, 3, face);
    d(x + 1.5, y + 1, 1, 1.5, DARK); d(x + 4.5, y + 1, 1, 1.5, DARK); d(x + 3, y + 3, 1, .5, DARK);
    if (band) { d(x, y - .5, 7, 1, WHITE); d(x + 3, y - .5, 1, 1, RED); }
    if (wear) {  // 浴衣：交叉的領子、腰帶、小腳
      d(x + .5, y + 5, 6, 5, wear); d(x + 2.5, y + 5, .5, 1, WHITE); d(x + 3, y + 5.5, 1, .5, WHITE); d(x + 4, y + 5, .5, 1, WHITE);
      d(x + .5, y + 7, 6, 1, GOLD); d(x + 1.5, y + 10, 1.5, .5, fur); d(x + 4, y + 10, 1.5, .5, fur);
    }
  }

  const FISH = ["r...rr..", "rr.rrrr.", ".rrrwrkr", "rr.rrrr.", "r...rr.."], FISH_L = FISH.map(s => [...s].reverse().join(""));
  const fish = (d, x, y, left, col = RED) => pic(d, x, y, left ? FISH_L : FISH, { r: col, w: "#f7b0a0", k: DARK });
  const FLOWERS = [
    "....gppg....", "..ggppppgg..", ".gbbppppgyg.", "gbbbbppgyyyg", "gbbbbggggygg", "ggbbgGppggGg", ".ggGgppppgg.", "..GGgppppG..", "...GGGppG...",
    ".tttttttttt.", ".TTTTTTTTTT.", "..tttttttt..", "..tttttttt..", "..TTTTTTTT.."];
  const flowers = (d, x, y) => pic(d, x, y, FLOWERS, { g: GREEN, G: LEAF, p: PINK, b: "#8fa8dc", y: LIGHT, t: "#c98a5a", T: "#a86a45" });
  // 立牌
  function board(d, x, y) {
    d(x + .5, y, 5, 1, WOOD); d(x, y + 1, 6, 6, WOOD); d(x - .5, y + 7, 1.5, 1, WOOD); d(x + 5, y + 7, 1.5, 1, WOOD);
    d(x + 1, y + 1, 4, 5, NAVY); fish(d, x + 1, y + 1.5, false, "#ee7a5c"); row(4, i => d(x + 1 + i, y + 5 - i % 2 * .5, 1, .5, "#a9d4e4"));
  }
  // 直式布旗：最多三個字
  function banner(d, x, y, text) {
    d(x + 5.5, y - 1, .5, 20.5, "#6d5a4e"); d(x - .5, y - 1, 6.5, .5, "#6d5a4e"); d(x + 4.5, y + 19, 2, .5, DARK);
    d(x, y - .5, 5.5, 17.5, NAVY); [...text].forEach((ch, i) => word(d, ch, x + .5, y + i * 5, WHITE));
    d(x, y + 15.5, 5.5, 1.5, "#a9d4e4"); row(3, i => d(x + i * 2, y + 15.5, 1, .5, NAVY)); row(3, i => d(x + .5 + i * 2, y + 16.5, .5, .5, WHITE));
  }
  // 煙火：慢慢張開、停一下、散掉。k 是 0～1
  function firework(d, x, y, k, col) {
    const far = k < .3 ? 2 + k * 6.5 : 4, thin = k > .75;
    if (k > .92) return;
    if (!thin) d(x - .5, y - .5, 1, 1, WHITE);
    [[1, 0], [-1, 0], [0, 1], [0, -1], [.75, .75], [-.75, .75], [.75, -.75], [-.75, -.75]].forEach(([a, b]) => {
      const at = m => [Math.round((x + a * m) * 2) / 2, Math.round((y + b * m) * 2) / 2];
      // 每道光由裡到外三點，外面那點最大；快散掉時只剩外圈的小點
      [.45, .7, 1].forEach((m, j) => {
        const [px, py] = at(far * m), big = j === 2 && !thin;
        if (j === 2 || !thin) d(px - .5, py - .5, big ? 1 : .5, big ? 1 : .5, j ? col : WHITE);
      });
    });
  }

  /* ---------- 其他十二間店的圖案：顏色用字母代表，見 PAL ---------- */
  const PAL = {
    r: RED, R: WINE, y: GOLD, Y: LIGHT, o: ORANGE, O: "#e08a3c", w: WHITE, c: CREAM, b: BLUE, n: NAVY, s: "#a9d4e4", g: GREEN, G: LEAF, p: PINK, q: "#fbd9df",
    k: DARK, t: "#c98a5a", T: WOOD, B: "#6b4a3c", m: "#8fd0c8", v: "#9a86c8", e: "#c3c8c4", l: "#eec07c", L: "#c98235"
  };
  const ART = {
    sun: ["..yyyy..", ".yyyyyy.", "yyBBBByy", "yyBTTByy", "yyBTTByy", "yyBBBByy", ".yyyyyy.", "..yyyy..", "...gg...", "GG.gg.GG", ".GGggGG.", ".TTTTTT.", ".tttttt.", "..tttt.."],
    plane: ["...ww...", "...ww...", "...ww...", ".wwwwww.", "wwwwwwww", "w..ww..w", "...ww...", "..wwww..", "..w..w.."],
    cup: [".w..w...", "..w..w..", "........", "wwwwww..", "wwwwwwww", "wwwwww.w", "wwwwwww.", ".wwww..."],
    cake: ["...r...", "..rrr..", ".wwwww.", "lllllll", "wwwwwww", "lllllll", "lllllll"],
    choco: ["...y...", ".wwwww.", "wwwwwww", "BBBBBBB", "ccccccc", "BBBBBBB", "BBBBBBB"],
    car: ["..wwww..", ".w.ww.w.", ".w.ww.w.", "wwwwwwww", "wywwwwyw", "wwwwwwww", ".kk..kk."],
    train: [".........wwwwwwwwwwwww", ".....wwwwwwwwwwwwwwwww", "...wwkkwwswwswwswwswww", ".wwwkkkwwswwswwswwswww", "wwwwwwwwwwwwwwwwwwwwww", "wbbbbbbbbbbbbbbbbbbbbb", ".wwwwwwwwwwwwwwwwwwwww", "..eeeeeeeeeeeeeeeeeeee"],
    trainIcon: [".wwwwww.", "wwkkkkww", "wkkkkkkw", "wwwwwwww", "wywwwwyw", "bbbbbbbb", ".ww..ww."],
    bento: ["TTTTTTTTT", "TwwwTrrgT", "TwrwTllgT", "TwwwTyylT", "TTTTTTTTT", ".BBBBBBB."],
    steam: ["r..r..r.", ".r..r..r", ".r..r..r", "r..r..r.", "r......r", "rr....rr", ".rrrrrr."],
    steamW: ["w..w..w.", ".w..w..w", ".w..w..w", "w..w..w.", "w......w", "ww....ww", ".wwwwww."],
    bed: ["........", "w.......", "w.ww....", "w.wwwwww", "wwwwwwww", "w......w"],
    tub: ["...wwww...", "TTTTTTTTTT", "tttttttttt", "yyyyyyyyyy", "tttttttttt", ".tttttttt."],
    duck: ["..yy..", "..ykr.", "y.yy..", "yyyyy.", ".yyy.."],
    yukata: ["b..bb..bb..b", "bbbbbwwbbbbb", "bbwbbbwbbwbb", "bbbbbbbbbbbb", "bb.bbbbbb.bb", "...yyyyyy...", "...bbwbbb...", "...bbbbbb...", "...bwbbwb...", "...bbbbbb..."],
    onigiri: ["...ww...", "..wwww..", "..wwww..", ".wwwwww.", ".wwwwww.", "wwwkkwww", "wwwkkwww", ".wwkkww."],
    oden: ["..l....w..", ".lll..www.", ".lll.wwwww", "TTTT..www.", "ccccBBBBcc", "tttttttttt"],
    fried: ["...ll.....", ".llLll.ll.", "lllllLllll", "lLlllllLll", ".lllLllll.", "wwwwwwwwww"],
    stick: [".llll.", "llLlll", "lllLll", "lLllll", ".llll.", "..cc..", "..cc.."],
    carrot: [".g.g....", "..gg.rr.", ".ooorrrr", ".ooorrrr", "..oorrrr", "..oo.rr.", "...o...."],
    melon: ["..gggg...", ".gGgGgG..", "gGgGgGgr.", "gGgGgGrrr", "gGgGgrrkr", ".gGgGgggg", "..gggg..."],
    lemon: ["..yy...yy..", ".yyyy.yyyy.", "yyYyyyyYyyy", "yyyyyyyyyyy", ".yyyy.yyyy."],
    iceP: ["..pp..", ".pppp.", "pppppp", "qppppq", "wwwwww", ".wwww.", ".wwww."],
    iceB: ["..bb..", ".bbbb.", "bbbbbb", "sbbbbs", "wwwwww", ".wwww.", ".wwww."],
    iceG: ["..gg..", ".gggg.", "gggggg", "mggggm", "wwwwww", ".wwww.", ".wwww."],
    leg: ["....llll", "...llLll", "...lllLl", "...lLlll", "..clll..", ".cc.....", "cc......", ".c......"],
    bowl: ["..lLlg..", ".lLlllL.", "wwwwwwww", "rrrrrrrr", ".rrrrrr.", "..wwww.."],
    beer: ["wwwwww..", "wwwwwwww", "yyyyyy.w", "yYyyYy.w", "yYyyYy.w", "yYyyYyww", "yyyyyy.."],
    yakitori: [".ll..LL.", ".ll..LL.", ".gg..gg.", ".LL..ll.", ".LL..ll.", "..c...c.", "..c...c."],
    sake: ["..g......", "..g...w..", ".ggg..w..", ".ggg.www.", ".www.www.", ".wrw.wbw.", ".www.www.", ".ggg.www."],
    pill: [".....rrr", "....rrrr", "...rrrrr", "..wwrrr.", ".wwwwr..", "wwwwww..", "wwwww...", ".www...."],
    lotion: ["..oo....ss.", "..oo....ss.", ".yyyy..bbbb", ".yyyy..bwwb", ".ywwy..bwwb", ".yyyy..bbbb", ".yyyy..bbbb"],
    sunIcon: ["...y...y", ".y.yyy..", "..yyyyy.", "..yyyyyy", "..yyyyy.", ".y.yyy..", "...y...y"],
    fan: [".ppppp.", "ppwpppp", "pwwwppp", "ppwppwp", ".ppppp.", "...t...", "...t..."],
    cross: ["..rr..", "..rr..", "rrrrrr", "rrrrrr", "..rr..", "..rr.."],
    crossW: ["..ww..", "..ww..", "wwwwww", "wwwwww", "..ww..", "..ww.."],
    heart: [".ww.ww.", "wwwrwww", "wwryrww", ".wwrww.", "..www..", "...w..."],
    kit: ["...ee...", "wwwwwwww", "wwwrrwww", "wwrrrrww", "wwwrrwww", "wwwwwwww"],
    jug: [".rrrrrr.", "yyyyyyyy", "yyLLLLyy", "yyLLLLyy", "yyLLLLyy", "yyyyyyyy", ".yykkyy.", "...kk..."],
    gift: ["..r.r..", "yyyryyy", "yyyryyy", "rrrrrrr", "yyyryyy", "yyyryyy"],
    gift2: ["..w.w..", "bbbwbbb", "bbbwbbb", "wwwwwww", "bbbwbbb", "bbbwbbb"],
    wheel: ["rrr.yy.", ".rr.yyy", "..rkyy.", ".bbkg..", "bbb.gg.", ".bb.ggg"],
    wheel2: ["yyy.bb.", ".yy.bbb", "..ykbb.", ".ggkr..", "ggg.rr.", ".gg.rrr"]
  };
  const art = (d, x, y, name) => pic(d, x, y, ART[name], PAL);

  // 白底紅字的「夏日祭」立旗，兩根木桿撐著
  function festa(d, x, y) {
    d(x - .5, y - 1, 1, 21, WOOD); d(x - .5, y - 1, 7, 1, WOOD); d(x + 5.5, y - 1, 1, 4, WOOD);
    d(x + .5, y, 5.5, 18, WHITE); [..."夏日祭"].forEach((ch, i) => word(d, ch, x + 1, y + .5 + i * 5, RED));
    d(x + .5, y + 16, 5.5, 2, BLUE); row(3, i => { d(x + 1 + i * 2, y + 16, 1, .5, WHITE); d(x + .5 + i * 2, y + 17, 1, .5, "#a9d4e4"); });
  }
  // 寫著「祭」的大燈籠
  function big(d, x, y, t, lit) {
    const c = lit ? "#e2604a" : RED, s = sway(t, 3); x += s;
    d(x + 2, y - 1.5, 4, 1.5, DARK); d(x + 1.5, y, 5, 10, c); d(x + .5, y + 1, 7, 8, c); d(x, y + 2, 8, 6, c); d(x + 1.5, y + .5, 5, .5, WINE); d(x + 1.5, y + 9, 5, .5, WINE);
    d(x + .5, y + 2, .5, 6, lit ? "#f7b866" : "#e8847a"); word(d, "祭", x + 1.5, y + 2.5, WHITE); d(x + 2, y + 10, 4, 1, DARK); d(x + 3.5, y + 11, 1, 1, GOLD);
  }
  // 立牌，中間放圖案
  function sign(d, x, y, name, bg, ox = 1, oy = 1.5) {
    d(x, y, 6, 7, WOOD); d(x + .5, y + .5, 5, 5.5, bg); d(x - .5, y + 7, 1.5, 1, WOOD); d(x + 5, y + 7, 1.5, 1, WOOD); art(d, x + ox, y + oy, name);
  }
  // 攤位：x 左緣、w 寬。text 是招牌字（沒有就用條紋布棚），goods 是玻璃櫃裡的商品 [圖案, 離左邊多遠]
  function stall(d, x, w, o) {
    d(x, -9, 1, 12, WOOD); d(x + w - 1, -9, 1, 12, WOOD); d(x + 1, -9, w - 2, 5.5, o.back || "#6b4a3c");
    if (o.keeper) animal(d, x + (w - 7) / 2 - (w % 2 ? 0 : .5), -7.5, ...o.keeper);
    d(x, -4, w, 5, WOOD); d(x + .5, -3.5, w - 1, 4, o.glass || "#e8f3f2"); d(x + .5, -3.5, w - 1, .5, WHITE);
    o.goods.forEach(([name, ox]) => art(d, x + ox, .5 - ART[name].length / 2, name));
    const [a, b] = o.front || [RED, CREAM];
    d(x, .5, w, 2.5, a); if (b) for (let i = 1; i < w - 1; i += 2) d(x + i, .5, 1, 2.5, b);
    d(x, 2.5, w, .5, WOOD);
    if (o.text) {
      const tw = o.text.length * 5 - .5, tx = x + Math.round(w - tw) / 2;
      d(x - .5, -14, w + 1, 6.5, WOOD); d(x, -13.5, w, 5.5, o.bg || CREAM); [...o.text].forEach((ch, i) => word(d, ch, tx + i * 5, -13, o.ink || WINE));
    } else {
      awning(d, x - .5, -12, (w + 1) / 2, ...(o.roof || []));
      if (o.icon) { const [name, bg, iw] = o.icon, ix = x + Math.round(w - iw) / 2, h = ART[name].length / 2; d(ix - 1, -13 - h, iw + 2, h + 2, WOOD); d(ix - .5, -12.5 - h, iw + 1, h + 1, bg); art(d, ix, -12 - h, name); }
    }
  }
  const FOX = ["#e0955a", "#fff3e0", "#a85f35"], CAT = ["#b9b4c0", "#f7f5f0", "#9a94a6"], BEAR = ["#8a6046", "#ead2b4", "#6b4a3c"], PIG = ["#f3b7bd", "#ffe9e6", "#e79bb0"], SNOW = ["#f7f5f0", "#ffffff", "#e6c9cb"], SHIBA = ["#d99a5b", "#fff3e0", "#b9793f"];

  // 每間店共用的骨架：旗子、向日葵、燈籠串、三角旗、煙火、大燈籠
  // lines 每串是 [x0, y0, x1, y1, 垂多少, [燈籠的 x]]，第一串從第一階段就有
  function base(d, stage, t, night, o) {
    if (stage >= 3 && night && Festival.fire) o.fire.forEach(([x, y], i) => firework(d, x, y, ((t + i * 9 + 8) % 28) / 28, [GOLD, PINK, "#8fd0e8"][i % 3]));
    o.lines.forEach(([x0, y0, x1, y1, sag, xs], k) => {
      if (k && stage < 2) return;
      const at = rope(d, x0, y0, x1, y1, sag);
      xs.forEach((x, i) => small(d, x, at, t, i + k * 2, night));
    });
    if (stage >= 2 && o.flags) { const [x0, x1, y] = o.flags; flags(d, Array.from({ length: Math.floor((x1 - x0 - 1) / 3.5) }, (_, i) => x0 + 1 + i * 3.5), rope(d, x0, y, x1, y, 1)); }
    if (stage >= 3) big(d, ...o.big, t, night);
    if (o.festa) festa(d, ...o.festa);
    (o.suns || [2, 6]).forEach(x => art(d, x, -4.5, "sun"));
  }

  /* ---------- 店外：stage 是 1～3，高階段包含低階段的東西 ---------- */
  const SHOPS = {
    // 撈金魚
    konbini(d, stage, t, night) {
      const lit = night;
      if (stage >= 3 && night && Festival.fire) [[14, -33, GOLD, 0], [25, -33.5, PINK, 9], [3.5, -33, "#8fd0e8", 17]].forEach(([x, y, col, o]) => firework(d, x, y, ((t + o + 8) % 28) / 28, col));
      if (stage >= 2) {
        // 兩邊的柱子和垂下來的燈籠串
        d(-4, -31, 1, 34, WOOD); d(-4, -31, .5, 34, "#a87b52"); d(39, -31, 1, 34, WOOD);
        const a = rope(d, -3, -30.5, 9, -24.5, 1.5), b = rope(d, 27, -24.5, 39, -30.5, 1.5);
        small(d, 1.5, a, t, 0, lit); small(d, 6.5, a, t, 1, lit); small(d, 30, b, t, 2, lit); small(d, 35, b, t, 3, lit);
        if (stage >= 3) flags(d, [9.5, 13, 16.5, 20, 23.5], rope(d, 9, -26.5, 27, -26.5, .5));
      }
      lantern(d, stage >= 2 ? -3 : -3.5, -22.5, t, 0, lit); lantern(d, 34.5, -22.5, t, 2, lit);
      banner(d, 33.5, -15.5, "夏祭り");
      flowers(d, stage >= 2 ? 27.5 : -3.5, -4);
      board(d, stage >= 2 ? 21 : 18.5, -4.5);
      if (stage < 2) return;

      // 攤位：老闆、水槽、布棚、招牌
      d(-3.5, -9, 1, 12, WOOD); d(12.5, -9, 1, 12, WOOD); d(-2.5, -9, 15, 7, "#6b4a3c");
      if (stage >= 3) animal(d, 1.5, -6.5, "#d99a5b", "#fff3e0", "#b9793f", "", true);
      else row(3, i => { d(-1 + i * 5, -8, .5, 2, WHITE); d(-2 + i * 5, -6, 2.5, 2.5, "#a9d4e4"); d(-1.5 + i * 5, -4.5, 1.5, .5, RED); });  // 裝金魚的袋子
      d(-3.5, -2.5, 17, 5.5, NAVY); d(-3, -2, 16, 2, "#8fd0e8"); d(-3, -2, 16, .5, "#d3eef0"); d(-3, 0, 16, 2.5, BLUE); d(-3.5, 2.5, 17, .5, WOOD);
      row(4, i => { d(-2.5 + i * 4, 1.5, 2, .5, "#a9d4e4"); d(-1.5 + i * 4, 1, 1, .5, "#a9d4e4"); });
      const swim = i => { const k = (t * .5 + i * 9) % 24; return k < 12 ? [k, false] : [24 - k, true]; };  // 游過去再游回來
      row(stage, i => { const [k, left] = swim(i); d(-2.5 + k, -1.5, 2.5, 1, [RED, "#f08a3c", RED][i]); d(left ? k : -3 + k, -1, .5, .5, [RED, "#f08a3c", RED][i]); });
      awning(d, -4, -11.5, 9);
      d(-4, -18, 18, 6.5, WOOD); d(-3.5, -17.5, 17, 5.5, CREAM);
      fish(d, -2.5, -16, false); word(d, "金", 2.5, -17, DARK); word(d, "魚", 8, -17, DARK);
      if (stage < 3) return;

      // 客人：拿著金魚袋和氣球的小貓
      d(20.5, -13, .5, 12, "#d9d4c4"); d(19, -17, 3.5, 4, PINK); d(19.5, -17.5, 2.5, 5, PINK); d(19.5, -16.5, .5, 1, WHITE);
      animal(d, 14, -7.5, "#b9b4c0", "#f7f5f0", "#9a94a6", "#6a86c4");
      d(20, -1.5, 1.5, 1, "#b9b4c0"); d(13, -1.5, 1.5, 1, "#b9b4c0"); d(12.5, -.5, 2, 2.5, "#c9e6f0"); d(13, .5, 1, .5, RED);
    },
    // 伴手禮和風車
    airport(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[16, -25, 34, -25, 1.5, [19, 25, 31]], [-4, -25, 6, -25, 1, [-2, 3]]], flags: [4, 24, -14.5], fire: [[4, -32], [15, -33], [35.5, -29]], big: [31.5, -23] });
      sign(d, 10, -5, "plane", BLUE, 1, 1);
      if (stage < 2) return;
      stall(d, 16.5, 13, { roof: [BLUE, WHITE], icon: ["plane", BLUE, 4], keeper: [...SHIBA, "", true], front: [NAVY], goods: [["gift", 1], ["gift2", 5], ["gift", 9]] });
      if (stage < 3) return;
      d(30.5, -11, .5, 14, WOOD); d(39, -11, .5, 14, WOOD); [-10.5, -5.5, -.5].forEach(y => d(30.5, y + 3.5, 9, .5, WOOD));
      row(6, i => art(d, 31.5 + i % 2 * 4, -10.5 + Math.floor(i / 2) * 5, (Math.floor(t / 4) + i) % 2 ? "wheel" : "wheel2"));
    },
    // 露天座位和蛋糕
    cafe(d, stage, t, night) {
      base(d, stage, t, night, { festa: stage < 2 && [-3.5, -17], suns: stage < 2 ? [2, 6] : [6, 34], lines: [[13, -29, 32, -29, 1.5, [16, 22, 28]], [32, -29, 39.5, -22, 1, [36]]], flags: [3, 23, -20], fire: [[13, -33.5], [24, -33.5], [35.5, -33]], big: [31.5, -20.5] });
      sign(d, stage < 2 ? 11 : 10.5, -5, "cup", "#2f5a48", 1, 1);
      if (stage < 2) return;
      // 紅白陽傘、圓桌、兩張椅子
      d(.5, -11, .5, 14, WOOD); d(-1, -13, 3.5, 1, RED); d(-2.5, -12, 6.5, 1, RED); d(-4, -11, 9.5, 1.5, RED); d(-.5, -12.5, 2.5, 3, WHITE); d(-4, -9.5, 9.5, .5, WINE);
      d(-2.5, -2.5, 6.5, 1, "#a87b52"); d(-4, -.5, 2, .5, WOOD); d(-3.5, 0, .5, 3, WOOD); d(3.5, -.5, 2, .5, WOOD); d(4.5, 0, .5, 3, WOOD); d(-1.5, -3.5, 1, 1, WHITE); d(2, -3.5, 1, 1, PINK);
      stall(d, 16.5, 13, { icon: ["cup", "#6b4a3c", 4], keeper: [...BEAR, "", true], front: ["#6b4a3c"], goods: [["cake", 1], ["choco", 5], ["cake", 9]] });
      if (stage < 3) return;
      stall(d, 30.5, 9, { roof: ["#8fd0c8", WHITE], front: ["#8fd0c8", WHITE], keeper: PIG, goods: [["iceP", 1], ["iceG", 5]] });
    },
    // 迷路服務台：地圖看板；計程車也掛上燈籠
    taxi(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[10, -31, 24, -26, 1, [14, 19]], [24, -26, 39.5, -22, 2.5, [28, 33, 37]]], flags: [0, 20, -16.5], fire: [[2, -32], [20, -33.5], [34, -32]], big: [31.5, -20.5] });
      sign(d, 10, -5, "car", BLUE, 1, 1.5);
      if (stage < 2) return;
      const x = 17.5;  // 地圖看板
      d(x, -10, 1, 13, WOOD); d(x + 9, -10, 1, 13, WOOD); d(x - 1, -11, 12, 2, NAVY); d(x, -12, 10, 1, NAVY); d(x + 3, -14, 4, 4, NAVY); d(x + 3.5, -13.5, 3, 3, WHITE); d(x + 4.5, -13, 1, .5, BLUE); d(x + 4.5, -12, 1, 1.5, BLUE);
      d(x + 1, -9, 8, 8.5, CREAM); d(x + 1.5, -8.5, 7, 6, "#b9d99a"); d(x + 1.5, -6.5, 7, 1, WHITE); d(x + 4, -8.5, 1, 6, WHITE); d(x + 6.5, -5.5, 2, 1.5, "#a9d4e4"); d(x + 6, -8, 1.5, 1.5, RED); d(x + 6.5, -6.5, .5, 1, RED); d(x + 2, -4.5, 1, 1, ORANGE); d(x + 1.5, -2, 5, .5, "#9a94a6"); d(x + .5, -.5, 9, 1, WOOD);
      small(d, 31, () => -11, t, 1, night); small(d, 37.5, () => -11, t, 3, night);
      if (stage < 3) return;
      animal(d, 10, -7.5, ...FOX, "#6fa35c"); d(9, -1.5, 1.5, 1, FOX[0]); d(16, -1.5, 1.5, 1, FOX[0]); d(11, -1, 5, 3, WHITE); d(11.5, -.5, 1.5, 1, "#b9d99a"); d(13.5, .5, 2, .5, RED);  // 拿地圖的小狐狸
      flags(d, [27, 30.5, 34, 37], rope(d, 26, -3, 39.5, -3, .5));
    },
    // 鐵路便當
    station(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[2, -25, 34, -25, 2, [6, 30]], [7, -25.5, 29, -25.5, 2.5, [11, 18, 25]], [34, -24, 39.5, -22, .5, [37]]], flags: [10, 27, -14], fire: [[7, -33.5], [18, -33.5], [29, -33.5]], big: [31.5, -20] });
      sign(d, 10, -5, "trainIcon", BLUE, 1, 1.5);
      if (stage < 2) return;
      stall(d, 16.5, 13, { text: "駅弁", keeper: [...CAT, "", true], front: [RED], goods: [["bento", 1.5], ["bento", 7]] });
      // 小朋友坐的迷你新幹線，在店前面的路上慢慢開來開去
      const k = Math.floor(t / 2) % 88, go = k < 44 ? k : 88 - k;
      d(-4, 7.5, 44, .5, "#8d7a68"); row(11, i => d(-3.5 + i * 4, 7, 1, .5, "#8d7a68")); art(d, 4 + go * .5, 3.5, "train");
      if (stage < 3) return;
      stall(d, 30.5, 9, { roof: [GREEN, WHITE], front: [GREEN, WHITE], keeper: SNOW, goods: [["trainIcon", 2.5]] });
    },
    // 溫泉街：紅傘長椅、足湯、浴衣
    hotel(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[-3, -26, 4, -24, .5, [-1, 2.5]], [32, -24, 39.5, -26, .5, [34, 37.5]]], flags: [5, 31, -23.5], fire: [[1, -33], [35.5, -33]], big: [31.5, -20.5] });
      sign(d, stage < 2 ? 24 : 10, -5, "bed", NAVY, 1, 2);
      if (stage < 2) return;
      stall(d, 16.5, 13, { roof: ["#8f2f3b", "#c9564a"], icon: ["steamW", "#8f2f3b", 4], back: "#e2bd8a", keeper: [...PIG, "", true], front: ["#a87b52"], glass: "#d8eef0", goods: [["tub", 1], ["duck", 8]] });
      row(3, i => { const k = (t + i * 4) % 12; if (k < 9) d(19 + i * 3.5, -5 - Math.floor(k / 2) * .5, 1, .5, WHITE); });
      if (stage < 3) return;
      d(30.5, -11, 1, 14, WOOD); d(38.5, -11, 1, 14, WOOD); d(30, -12, 10, 1.5, NAVY); row(3, i => d(31.5 + i * 3, -11.5, .5, .5, GOLD)); d(31.5, -10.5, 7, 13, CREAM); d(31.5, -9.5, 7, .5, WOOD); art(d, 32, -9, "yukata"); art(d, 33, -3, "fan"); d(31.5, 1, 7, 1.5, "#a87b52");
    },
    // 關東煮和炸雞
    bento(d, stage, t, night) {
      base(d, stage, t, night, { festa: stage < 2 && [33.5, -17], suns: [-3, 1, 5], lines: [[-3, -25, 9, -27, 1, [-1, 3, 7]], [26, -27, 39.5, -24, 1.5, [29, 33, 37]]], flags: [3, 33, -17], fire: [[3, -33], [31, -33.5], [35.5, -31.5]], big: [31.5, -23] });
      sign(d, 10, -5, "onigiri", DARK, 1, 1);
      if (stage < 2) return;
      stall(d, 15.5, 15, { text: "おでん", bg: RED, ink: WHITE, back: "#5a3c30", keeper: [...CAT, "", true], front: ["#8a6046"], goods: [["oden", 1.5], ["oden", 8]] });
      row(3, i => { const k = (t + i * 4) % 12; if (k < 9) d(18 + i * 4.5, -4.5 - Math.floor(k / 2) * .5, 1, .5, WHITE); });
      if (stage < 3) return;
      stall(d, 30.5, 9, { roof: [ORANGE, CREAM], front: [RED, CREAM], keeper: FOX, goods: [["fried", 2]] });
    },
    // 西瓜、檸檬和刨冰
    super(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[-3, -26, 9, -23, 1, [-1, 5]], [27, -23, 39, -26, 1, [30, 36]]], flags: [6, 31, -18], fire: [[5, -33], [22, -33.5], [33, -33.5]], big: [31.5, -23] });
      sign(d, 10, -5, "carrot", "#2f5a48", 1, 1.5);
      if (stage < 2) return;
      stall(d, 16.5, 13, { keeper: [...BEAR, "", true], front: ["#a87b52"], goods: [["melon", 1], ["lemon", 6.5]] });
      if (stage < 3) return;
      stall(d, 30.5, 9, { text: "氷", ink: RED, bg: WHITE, back: "#8fd0e8", keeper: SNOW, front: [BLUE, WHITE], goods: [["iceP", 1], ["iceB", 5]] });
    },
    // 半額炸物
    sozai(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[-2, -33, 22, -33.5, .5, [1, 7, 13, 19]], [34, -30, 39.5, -26, .5, [37]]], flags: [4, 32, -20], fire: [[4, -33.5], [16, -33.5], [35.5, -33.5]], big: [31.5, -22] });
      if (stage < 2) return sign(d, 10, -5, "leg", DARK, 1, 1.5);
      stall(d, 16.5, 13, { icon: ["steam", CREAM, 4], back: "#5a3c30", keeper: [...PIG, "", true], goods: [["fried", 1], ["fried", 7]] });
      const pop = stage >= 3 && t % 8 < 4 ? .5 : 0;  // 半額牌子輕輕跳
      d(5, -4.5 - pop, 11, 6.5, WINE); d(5.5, -4 - pop, 10, 5.5, GOLD); word(d, "半", 5.5, -4 - pop, WINE); word(d, "額", 11, -4 - pop, WINE); d(7, 2 - pop, .5, 1 + pop, WOOD); d(13.5, 2 - pop, .5, 1 + pop, WOOD);
      if (stage < 3) return;
      stall(d, 30.5, 9, { roof: [ORANGE, CREAM], front: [ORANGE, CREAM], keeper: FOX, goods: [["stick", 1], ["stick", 5]] });
    },
    // 牛丼和唐揚
    gyudon(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[3, -34, 30, -34, .5, [5, 11, 16.5, 22, 28]], [-4, -29, 3, -34, .5, [-2]], [30, -34, 39.5, -29, .5, [37]]], flags: [3, 31, -19.5], fire: [[2, -33.5], [17, -33.5], [35.5, -33.5]], big: [31.5, -22] });
      sign(d, 10, -5, "bowl", DARK, 1, 2);
      if (stage < 2) return;
      stall(d, 16.5, 13, { text: "牛丼", bg: RED, ink: WHITE, keeper: [...SHIBA, "", true], goods: [["bowl", 1.5], ["bowl", 7]] });
      row(2, i => { const k = (t + i * 5) % 12; if (k < 9) d(20 + i * 5.5, -4.5 - Math.floor(k / 2) * .5, 1, .5, WHITE); });
      if (stage < 3) return;
      stall(d, 30.5, 9, { roof: [ORANGE, CREAM], front: [ORANGE, CREAM], keeper: PIG, goods: [["fried", 2]] });
    },
    // 烤雞串和清酒
    izakaya(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[-4, -24, 6, -27, 1, [-1, 3.5]], [30, -27, 39.5, -24, 1, [32.5, 37]]], flags: [4, 32, -19], fire: [[2, -33], [18, -33.5], [35, -33.5]], big: [31.5, -21.5] });
      sign(d, 10, -5, "beer", "#2f5a48", 1, 1.5);
      if (stage < 2) return;
      stall(d, 16.5, 13, { text: "焼鳥", keeper: [...CAT, "", true], goods: [["yakitori", 1], ["yakitori", 4.5], ["yakitori", 8]] });
      row(3, i => { const k = (t + i * 4) % 12; if (k < 9) d(19 + i * 3.5, -4.5 - Math.floor(k / 2) * .5, 1, .5, WHITE); });
      if (stage < 3) return;
      stall(d, 30.5, 9, { text: "酒", bg: NAVY, ink: WHITE, back: "#5a3c30", keeper: BEAR, front: ["#a87b52"], goods: [["sake", 2]] });
    },
    // 防曬用品和浴衣小物
    shopping(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[-3, -30, 17, -31.5, .5, [0, 5, 10]], [17, -31.5, 39.5, -30, .5, [21, 26.5, 32, 37]]], flags: [2, 34, -17.5], fire: [[5, -33.5], [17, -33.5], [31, -33.5]], big: [31.5, -22] });
      sign(d, 10, -5, "pill", DARK, 1, 1.5);
      if (stage < 2) return;
      stall(d, 16.5, 13, { roof: ["#6fb3d8", WHITE], icon: ["sunIcon", BLUE, 4], keeper: [...SNOW, "", true], goods: [["lotion", .5], ["lotion", 6.5]] });
      if (stage < 3) return;
      stall(d, 30.5, 9, { text: "浴衣", bg: "#c98bb8", ink: WHITE, back: "#fbd9df", keeper: PIG, front: [PINK, WHITE], goods: [["fan", 1], ["fan", 5.5]] });
    },
    // 救護站和麥茶補給
    clinic(d, stage, t, night) {
      base(d, stage, t, night, { festa: [-3.5, -17], lines: [[-3, -24, 9, -28, .5, [-1, 4]], [9, -28, 27, -29, 2, [12, 17.5, 23]]], flags: [3, 28, -17.5], fire: [[4, -33.5], [16, -33.5], [23.5, -33]], big: [31.5, -24.5] });
      sign(d, 10, -5, "crossW", "#3f8f78", 1.5, 1.5);
      if (stage < 2) return;
      // 尖頂帳篷
      const x = 16.5;
      d(x, -8, 1, 11, WOOD); d(x + 12, -8, 1, 11, WOOD); row(6, i => { d(x - 1 + i, -10 - i, 15 - i * 2, 1.5, WOOD); }); row(5, i => d(x - .5 + i, -9.5 - i, 14 - i * 2, 1.5, stage >= 3 && i % 2 ? "#f0a59c" : WHITE)); art(d, x + 5, -13.5, "cross");
      d(x + 1, -8, 11, 6, "#dfeee8"); animal(d, x + 3, -6.5, ...SNOW); d(x + 4, -7.5, 5, 1, WHITE); d(x + 6, -7.5, 1, .5, RED);
      d(x, -2.5, 13, 1, "#a87b52"); d(x + .5, -1.5, 12, 4.5, "#f3f5f1"); d(x + 1, -1.5, 5, 4.5, RED); art(d, x + 1.5, -.5, "heart"); art(d, x + 7.5, -1, "kit");
      if (stage < 3) return;
      stall(d, 30.5, 9, { roof: ["#8fd0c8", WHITE], front: ["#8fd0c8", WHITE], keeper: CAT, goods: [["jug", 1], ["iceB", 5.5]] });
    }
  };

  /* ---------- 店內：畫布 200×52，左上角是 (0, 0)，y 往下 ---------- */
  const ROOMS = {
    konbini(d, stage, t) {
      // 天花板的燈籠串，中間留給說話泡泡
      const a = rope(d, 2, 9.5, 58, 9.5, 2), b = rope(d, 144, 9.5, 198, 9.5, 2);
      [9, 20, 31, 42, 52].forEach((x, i) => small(d, x, a, t, i, true));
      [150, 160, 171, 182, 192].forEach((x, i) => small(d, x, b, t, i + 2, true));
      if (stage < 2) return;

      // 牆上的布旗、風鈴、團扇
      d(109, 10, 20.5, .5, WOOD); d(110, 10.5, 18.5, 7, NAVY); d(110, 16, 18.5, 1.5, "#a9d4e4"); row(9, i => d(110.5 + i * 2, 16, 1, .5, NAVY));
      [..."夏祭り"].forEach((ch, i) => word(d, ch, 111.5 + i * 5.5, 11, WHITE));
      d(53, 21, 5, 5, RED); d(52.5, 22, 6, 3, RED); fish(d, 53.5, 22, false, WHITE); d(55, 26, 1, 4, "#c79a6a");
      // 撈金魚的水槽，和店外的攤位呼應
      d(154, 40, 28, 9, NAVY); d(154.5, 40.5, 27, 3, "#8fd0e8"); d(154.5, 40.5, 27, .5, "#d3eef0"); d(154.5, 43.5, 27, 4.5, BLUE); d(154, 48.5, 28, 1, WOOD);
      row(7, i => { d(155.5 + i * 4, 47, 2, .5, "#a9d4e4"); d(156.5 + i * 4, 46.5, 1, .5, "#a9d4e4"); });
      row(stage, i => { const k = (Math.floor(t / 2) * .5 + i * 15) % 46, left = k >= 23; fish(d, 154.5 + (left ? 46 - k : k), i % 2 ? 43.5 : 41, left, i === 1 ? "#f0a35c" : RED); });
      flowers(d, 3, 42);
      if (stage < 3) return;

      // 客人和氣球、裝冰水的彈珠汽水桶
      flags(d, [61, 65, 69, 73, 77, 81, 85], rope(d, 58, 9.5, 92, 9.5, .5));
      animal(d, 40, 38, "#b9b4c0", "#f7f5f0", "#9a94a6", "#6a86c4"); d(39, 43.5, 1.5, 1, "#b9b4c0"); d(38.5, 44.5, 2, 2.5, "#c9e6f0"); d(39, 45.5, 1, .5, RED);
      animal(d, 186, 38, "#e0955a", "#fff3e0", "#a85f35", "#e79bb0"); d(185, 43.5, 1.5, 1, "#e0955a"); d(183.5, 41, .5, 3, WOOD); d(182.5, 38.5, 2.5, 2.5, WHITE); d(183, 39, 1.5, 1.5, "#c9e6f0");
      row(4, i => { const x = 14 + i * 4; d(x, 41, 2, 4, "#8fd0c8"); d(x + .5, 39.5, 1, 1.5, "#8fd0c8"); d(x + .5, 39, 1, .5, NAVY); d(x, 42.5, 2, 1, WHITE); });
      d(12.5, 43.5, 18, 5.5, "#c98a5a"); d(12.5, 43.5, 18, 1, "#e4eef0"); d(12.5, 46.5, 18, .5, WOOD); row(3, i => d(16 + i * 5, 44.5, .5, 4.5, "#a86a45"));
    }
  };

  // 其他店的店內：同樣的位置，換成每間店自己的東西
  // icon 團扇上的圖案、goods 右邊攤位的商品、side 左邊木箱上的商品、a／b 客人、cloth 布棚顏色
  const INSIDE = {
    airport: { icon: "plane", bg: BLUE, goods: ["gift", "gift2", "gift", "wheel"], side: ["wheel", "wheel2", "wheel"], a: SHIBA, b: CAT, cloth: [BLUE, WHITE] },
    cafe: { icon: "cup", bg: "#2f5a48", goods: ["cake", "choco", "cake", "choco"], side: ["iceP", "iceG", "iceP"], a: PIG, b: BEAR, cloth: ["#4f9d78", CREAM] },
    taxi: { icon: "car", bg: BLUE, goods: ["kit", "gift2", "gift", "gift2"], side: ["wheel", "fan", "wheel2"], a: FOX, b: CAT, cloth: [NAVY, WHITE] },
    station: { icon: "trainIcon", bg: GREEN, goods: ["bento", "bento", "bento"], side: ["gift", "gift2", "gift"], a: CAT, b: SNOW, cloth: [GREEN, WHITE] },
    hotel: { icon: "steamW", bg: "#8f2f3b", goods: ["tub", "duck", "tub", "duck"], side: ["fan", "fan", "fan"], a: PIG, b: SHIBA, cloth: ["#8f2f3b", CREAM] },
    bento: { icon: "onigiri", bg: DARK, goods: ["oden", "oden", "fried"], side: ["onigiri", "onigiri", "onigiri"], a: CAT, b: FOX, cloth: [RED, CREAM] },
    super: { icon: "carrot", bg: "#2f5a48", goods: ["melon", "lemon", "melon"], side: ["iceP", "iceB", "iceG"], a: BEAR, b: PIG, cloth: [GREEN, WHITE] },
    sozai: { icon: "leg", bg: GOLD, goods: ["fried", "fried", "stick", "stick"], side: ["stick", "stick", "stick"], a: FOX, b: PIG, cloth: [RED, GOLD] },
    gyudon: { icon: "bowl", bg: ORANGE, goods: ["bowl", "bowl", "fried"], side: ["bowl", "bowl", "bowl"], a: SHIBA, b: CAT, cloth: [ORANGE, CREAM] },
    izakaya: { icon: "beer", bg: NAVY, goods: ["yakitori", "yakitori", "sake", "beer"], side: ["sake", "beer", "sake"], a: BEAR, b: CAT, cloth: [RED, CREAM] },
    shopping: { icon: "fan", bg: CREAM, goods: ["lotion", "lotion", "fan"], side: ["fan", "fan", "fan"], a: SNOW, b: PIG, cloth: ["#6fb3d8", WHITE] },
    clinic: { icon: "crossW", bg: "#3f8f78", goods: ["jug", "iceB", "kit", "jug"], side: ["kit", "kit", "kit"], a: SNOW, b: FOX, cloth: ["#8fd0c8", WHITE] }
  };
  function inside(d, shop, stage, t) {
    const o = INSIDE[shop], a = rope(d, 2, 9.5, 58, 9.5, 2), b = rope(d, 144, 9.5, 198, 9.5, 2);
    [9, 20, 31, 42, 52].forEach((x, i) => small(d, x, a, t, i, true));
    [150, 160, 171, 182, 192].forEach((x, i) => small(d, x, b, t, i + 2, true));
    if (stage < 2) return;
    d(109, 10, 20.5, .5, WOOD); d(110, 10.5, 18.5, 7, WHITE); d(110, 16.5, 18.5, 1, BLUE); row(9, i => d(110.5 + i * 2, 16.5, 1, .5, WHITE));
    [..."夏日祭"].forEach((ch, i) => word(d, ch, 111.5 + i * 5.5, 11, RED));
    d(52, 20.5, 5, 7, o.bg); d(51.5, 21.5, 6, 5, o.bg); art(d, Math.round(109 - ART[o.icon][0].length / 2) / 2, Math.round(48 - ART[o.icon].length / 2) / 2, o.icon); d(54, 27.5, 1, 4, "#c79a6a");
    // 右邊的小攤位
    d(154, 41, 28, 5, WOOD); d(154.5, 41.5, 27, 4, "#e8f3f2"); const gap = 27 / o.goods.length;
    o.goods.forEach((g, i) => art(d, Math.round((154.5 + gap * (i + .5) - ART[g][0].length / 4) * 2) / 2, 45.5 - ART[g].length / 2, g));
    row(14, i => d(154 + i * 2, 45.5, 2, 4, o.cloth[i % 2])); d(154, 49, 28, .5, WOOD);
    [2, 6].forEach(x => art(d, x, 42.5, "sun"));
    if (stage < 3) return;
    flags(d, [61, 65, 69, 73, 77, 81, 85], rope(d, 58, 9.5, 92, 9.5, .5));
    animal(d, 40, 38, ...o.a, "#6a86c4"); d(39, 43.5, 1.5, 1, o.a[0]); art(d, 36.5, 41, "wheel");
    animal(d, 186, 38, ...o.b, PINK); d(185, 43.5, 1.5, 1, o.b[0]); d(183.5, 39, 2, 4, WHITE); d(183.5, 39, 2, 1, RED);
    o.side.forEach((g, i) => art(d, Math.round((16.5 + i * 6.5 - ART[g][0].length / 4) * 2) / 2 + .5, 43.5 - ART[g].length / 2, g));
    d(12.5, 43.5, 21, 5.5, "#c98a5a"); d(12.5, 43.5, 21, 1, "#e2bd8a"); d(12.5, 46.5, 21, .5, WOOD); row(3, i => d(17 + i * 6, 44.5, .5, 4.5, "#a86a45"));
  }

  window.Festival = {
    art, word, tall: name => ART[name].length / 2,  // 店內也用同一套圖案
    STEPS,
    fire: true,  // 要不要放煙火，在「夏日祭典」裡切換
    // 衣櫃旁邊按鈕上的大燈籠
    icon(canvas) { const c = canvas.getContext("2d"); canvas.width = 20; canvas.height = 29; big((x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * 2, y * 2, w * 2, h * 2); }, 1, 2, 0, false); },
    stage: n => STEPS.filter(s => n >= s).length,
    draw(d, shop, stage, t, night) { if (SHOPS[shop]) SHOPS[shop](d, stage, t, night); },
    room(d, shop, stage, t) { if (ROOMS[shop]) ROOMS[shop](d, stage, t); else if (INSIDE[shop]) inside(d, shop, stage, t); }
  };
})();
