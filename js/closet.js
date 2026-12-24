// 兔兔衣櫃：用紅蘿蔔換動物、衣服、帽子和毛色，全部可以自由搭配。長相畫在 bunny.js 的 LOOKS。
// 點視窗旁邊就關掉；按下和放開都在外面才算，避免拖曳時誤關
window.tapOutside = function (dialog, onClose) {
  const out = e => { const r = dialog.getBoundingClientRect(); return e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let down = false;
  dialog.addEventListener("pointerdown", e => { down = out(e); });
  dialog.addEventListener("click", e => { if (down && out(e)) { dialog.close(); if (onClose) onClose(); } down = false; });
};

window.Closet = function ({ h, load, save, earned, carrot, sound, onChange }) {
  // 想加新衣服：這裡加一行（代號、名字、幾根紅蘿蔔），再到 bunny.js 的 LOOKS 畫出來
  const SHELF = [
    { kind: "animal", name: "動物", items: [["rabbit", "兔兔", 0], ["cat", "貓貓", 5], ["fox", "狐狐", 5], ["bear", "熊熊", 5]] },
    { kind: "fur", name: "毛色", items: [["cream", "原本的", 0], ["snow", "雪白", 3], ["cocoa", "可可", 3], ["mist", "灰藍", 3], ["peach", "蜜桃粉", 3], ["sesame", "黑芝麻", 3]] },
    // 套裝：前面是衣服、後面是帽子。每兩套是一對，會左右並排
    { name: "套裝", sets: [
      ["勇者", ["hero", "勇者披風", 8], ["circlet", "勇者頭環", 5]],
      ["魔王", ["demon", "魔王斗篷", 8], ["horns", "魔王大角", 5]],
      ["騎士", ["knight", "騎士盔甲", 8], ["helmet", "騎士頭盔", 5]],
      ["魔女", ["witch", "魔女袍", 5], ["hat", "魔女帽", 5]],
      ["天使", ["angel", "天使白袍", 5], ["halo", "天使光環", 3]],
      ["惡魔", ["devil", "惡魔禮服", 5], ["imp", "惡魔小角", 3]],
      ["武士", ["samurai", "武士鎧甲", 8], ["kabuto", "武士頭盔", 5]],
      ["忍者", ["ninja", "忍者裝束", 8], ["hood", "忍者頭巾", 5]],
      ["女僕", ["maid", "女僕裝", 5], ["frill", "女僕髮帶", 3]],
      ["執事", ["butler", "執事裝", 5], ["monocle", "禮帽單眼鏡", 3]],
      ["紅色振袖", ["furisode", "紅色振袖", 8], ["kanzashi", "垂墜髮簪", 3]],
      ["黑紋付袴", ["hakama", "黑紋付袴", 8], ["kasa", "旅人斗笠", 3]],
      ["櫻花和服", ["kimono", "櫻花和服", 8], ["sakura", "櫻花髮夾", 3]],
      ["夏日祭典", ["yukata", "金魚浴衣", 8], ["kitsune", "狐狸面具", 3]],
      ["韓服小姐", ["hanbok", "彩袖韓服", 8], ["jokduri", "韓式花冠", 5]],
      ["韓服書生", ["dopo", "書生長袍", 8], ["gat", "書生黑笠", 5]],
      ["歌德蘿莉", ["goth", "歌德蘿莉", 8], ["bonnet", "蕾絲髮帶", 5]],
      ["地雷系", ["jirai", "地雷系", 5], ["ribbons", "黑粉雙結", 3]],
      ["水手", ["sailor", "水手服", 5], ["marine", "水手帽", 3]],
      ["海盜", ["pirate", "海盜外套", 5], ["tricorne", "海盜帽", 5]],
      ["聖誕", ["scarf", "紅圍巾", 3], ["santa", "聖誕帽", 5]],
      ["萬聖節", ["pumpkin", "南瓜裝", 3], ["stem", "南瓜帽", 5]],
      ["泡湯", ["towel", "泡湯浴巾", 3], ["onsen", "泡湯毛巾", 3]],
      ["晚安", ["pajama", "月亮睡衣", 3], ["nightcap", "睡帽", 3]]] },
    { kind: "body", name: "單件衣服", items: [["drape", "披著浴巾", 3], ["bib", "格子領巾", 3], ["duck", "小鴨泳圈", 3], ["hoodie", "連帽上衣", 3], ["randoseru", "紅色書包", 5], ["apron", "店員圍裙", 5],
      ["box", "易碎紙箱", 3], ["tub", "落跑浴缸", 5], ["shrimp", "炸蝦麵衣", 5], ["burger", "沒蓋好的漢堡", 5], ["shark", "被鯊魚咬住", 8], ["turtle", "龜殼", 5], ["snail", "蝸牛殼", 5], ["rocket", "火箭背包", 8]] },
    { kind: "head", name: "單件頭飾", items: [["bow", "蝴蝶結", 3], ["glasses", "讀書眼鏡", 3], ["shades", "墨鏡", 3], ["leaf", "狸貓葉子", 3], ["chick", "小雞", 3], ["wreath", "花圈", 3], ["phones", "耳機", 5], ["beanie", "毛線帽", 5], ["straw", "草帽", 5], ["beret", "貝雷帽", 5], ["crown", "小皇冠", 8],
      ["egg", "荷包蛋", 3], ["sushi", "鮭魚壽司", 5], ["plunger", "馬桶吸盤", 3], ["cone", "交通錐", 3], ["octopus", "章魚", 5], ["icecream", "倒栽甜筒", 5], ["cactus", "仙人掌盆栽", 5], ["copter", "竹蜻蜓", 3], ["ufo", "被幽浮抓走", 8], ["bulb", "想到了！", 3]] }
  ];
  const TABS = [["套裝", 2, 3], ["單件", 3, 5], ["動物和毛色", 0, 2]];  // 分頁名稱，放 SHELF 的第幾類到第幾類
  const BASIC = { animal: "rabbit", fur: "cream" };  // 這兩類不能脫掉，再點一次就變回原本的

  let state = {};
  try { state = JSON.parse(load("jp-closet")) || {}; } catch (e) { /* 資料壞掉就從奶油兔開始 */ }
  state = { owned: ["cream"], wear: { fur: "cream" }, spent: 0, ...state };
  if (!state.wear.animal) state.wear.animal = "rabbit";
  if (!state.owned.includes("rabbit")) state.owned.push("rabbit");
  const store = () => save("jp-closet", JSON.stringify(state));
  // 降價後，以前用比較貴的價格換的，差額退回來
  const PRICE = Object.fromEntries(SHELF.flatMap(k => k.sets ? k.sets.flatMap(([, ...pair]) => pair) : k.items).map(([id, , price]) => [id, price]));
  state.spent = Math.min(state.spent, state.owned.reduce((sum, id) => sum + (PRICE[id] || 0), 0));
  const wallet = () => Math.max(0, earned() - state.spent);
  Bunny.dress(state.wear);

  const dialog = h("dialog", "stage closet");
  dialog.setAttribute("aria-label", "兔兔衣櫃");
  document.body.append(dialog);
  tapOutside(dialog, () => sound.back());
  let trying = null;   // 正在試穿的整套
  let tab = 0;
  let picked = [];     // 剛點的那一件，或整套的兩件

  function change(kind, id) {
    const wear = { ...trying };
    if (wear[kind] !== id) wear[kind] = id;
    else if (BASIC[kind]) wear[kind] = BASIC[kind];
    else delete wear[kind];
    return wear;
  }

  function draw(keepScroll) {
    const old = dialog.querySelector(".shelf"), at = keepScroll && old ? old.scrollTop : 0;
    const top = h("div", "stage-top");
    const close = h("button", "big plain small", "離開");
    close.type = "button";
    close.dataset.sound = "back";
    close.addEventListener("click", () => dialog.close());
    const money = h("span", "count wallet");
    money.innerHTML = carrot;
    money.append(`可以用 ${wallet()} 根`);
    top.append(h("h2", "", "兔兔衣櫃"), money, close);

    const mirror = h("canvas", "mirror");
    mirror.setAttribute("aria-hidden", "true");
    Bunny.portrait(mirror, trying, true);

    const tabs = h("div", "tabs");
    TABS.forEach(([name], i) => {
      const b = h("button", "", name);
      b.type = "button";
      b.setAttribute("aria-pressed", tab === i);
      b.addEventListener("click", () => { tab = i; draw(false); dialog.querySelectorAll(".tabs button")[i].focus(); });
      tabs.append(b);
    });
    const shelf = h("div", "shelf");
    const again = key => { draw(true); dialog.querySelector(`[data-id="${key}"]`).focus({ preventScroll: true }); };
    // 已經有的直接換上，不用再按一次
    const wearOwned = () => {
      picked.forEach(({ kind, id }) => { if (state.owned.includes(id)) state.wear = { ...state.wear, [kind]: id }; });
      store(); apply();
    };
    const card = (kind, [id, label, price]) => {
      const b = h("button", "cloth own-sound"), c = h("canvas"), mine = state.owned.includes(id);
      b.type = "button";
      b.dataset.id = id;
      b.setAttribute("aria-pressed", trying[kind] === id);
      c.setAttribute("aria-hidden", "true");
      Bunny.portrait(c, { animal: trying.animal, fur: trying.fur, [kind]: id });
      const tag = h("span", "sub");
      if (mine) tag.textContent = state.wear[kind] === id ? "穿著" : "有了";
      else { tag.innerHTML = carrot; tag.append(String(price)); }
      b.append(c, h("span", "", label), tag);
      b.addEventListener("click", () => {
        trying = change(kind, id);
        picked = trying[kind] === id ? [{ kind, id, label, price }] : [];
        if (mine) { state.wear = { ...state.wear, [kind]: trying[kind] }; store(); apply(); }
        sound.wear();
        again(id);
      });
      return b;
    };
    SHELF.slice(TABS[tab][1], TABS[tab][2]).forEach(({ kind, name, items, sets }) => {
      const grid = h("div", sets ? "sets" : "clothes");
      if (sets) sets.forEach(([title, body, head]) => {
        const box = h("div", "set"), on = trying.body === body[0] && trying.head === head[0];
        const both = h("button", "set-try own-sound", `${title}：${on ? "脫下整套" : "整套試穿"}`);
        both.type = "button";
        both.dataset.id = "set-" + body[0];
        both.setAttribute("aria-pressed", on);
        both.addEventListener("click", () => {
          if (on) {  // 再點一次，兩件一起脫下
            [["body", body[0]], ["head", head[0]]].forEach(([k, id]) => {
              trying = change(k, id);
              if (state.wear[k] === id) { state.wear = { ...state.wear }; delete state.wear[k]; }
            });
            picked = [];
            store();
            apply();
            sound.wear();
            return again("set-" + body[0]);
          }
          trying = { ...trying, body: body[0], head: head[0] };
          picked = [["body", body], ["head", head]].map(([k, [id, label, price]]) => ({ kind: k, id, label, price }));
          wearOwned();
          sound.wear();
          again("set-" + body[0]);
        });
        box.append(both, card("body", body), card("head", head));
        grid.append(box);
      });
      else items.forEach(item => grid.append(card(kind, item)));
      shelf.append(h("h3", "", name), grid);
    });

    const foot = h("div", "stage-foot closet-foot"), need = picked.filter(x => !state.owned.includes(x.id));
    if (need.length) {
      const price = need.reduce((n, x) => n + x.price, 0), short = price - wallet(), what = need.length > 1 ? "整套" : need[0].label;
      const buy = h("button", "big main own-sound", short > 0 ? `再撿 ${short} 根就能換${what}` : `用 ${price} 根換${what}`);
      buy.type = "button";
      buy.disabled = short > 0;
      buy.addEventListener("click", () => {
        need.forEach(x => { state.owned.push(x.id); state.wear = { ...state.wear, [x.kind]: x.id }; });
        state.spent += price;
        store();
        apply();
        sound.buy();
        again(need[0].id);
      });
      foot.append(buy);
    } else {
      foot.append(h("p", "sub", "點一件或整套試穿，不用紅蘿蔔。再點一次就脫下。"));
    }
    dialog.replaceChildren(top, mirror, tabs, shelf, foot);
    shelf.scrollTop = at;
  }

  function apply() {
    Bunny.dress(state.wear);
    onChange();
  }

  function open() {
    trying = { ...state.wear };
    picked = [];
    draw(false);
    dialog.showModal();
  }

  return { open, wallet };
};
