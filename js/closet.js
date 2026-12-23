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
    { kind: "animal", name: "動物", items: [["rabbit", "兔兔", 0], ["cat", "貓貓", 10], ["fox", "狐狐", 10], ["bear", "熊熊", 10]] },
    { kind: "fur", name: "毛色", items: [["cream", "原本的", 0], ["snow", "雪白", 5], ["cocoa", "可可", 5], ["mist", "灰藍", 5], ["peach", "蜜桃粉", 5], ["sesame", "黑芝麻", 5]] },
    // 套裝：前面是衣服、後面是帽子。每兩套是一對，會左右並排
    { name: "套裝", sets: [
      ["勇者", ["hero", "勇者披風", 15], ["circlet", "勇者頭環", 10]],
      ["魔王", ["demon", "魔王斗篷", 15], ["horns", "魔王大角", 10]],
      ["騎士", ["knight", "騎士盔甲", 15], ["helmet", "騎士頭盔", 10]],
      ["魔女", ["witch", "魔女袍", 10], ["hat", "魔女帽", 10]],
      ["天使", ["angel", "天使白袍", 10], ["halo", "天使光環", 5]],
      ["惡魔", ["devil", "惡魔禮服", 10], ["imp", "惡魔小角", 5]],
      ["武士", ["samurai", "武士鎧甲", 15], ["kabuto", "武士頭盔", 10]],
      ["忍者", ["ninja", "忍者裝束", 15], ["hood", "忍者頭巾", 10]],
      ["女僕", ["maid", "女僕裝", 10], ["frill", "女僕髮帶", 5]],
      ["執事", ["butler", "執事裝", 10], ["monocle", "禮帽單眼鏡", 5]],
      ["紅色振袖", ["furisode", "紅色振袖", 15], ["kanzashi", "垂墜髮簪", 5]],
      ["黑紋付袴", ["hakama", "黑紋付袴", 15], ["kasa", "旅人斗笠", 5]],
      ["櫻花和服", ["kimono", "櫻花和服", 15], ["sakura", "櫻花髮夾", 5]],
      ["夏日祭典", ["yukata", "金魚浴衣", 15], ["kitsune", "狐狸面具", 5]],
      ["韓服小姐", ["hanbok", "彩袖韓服", 15], ["jokduri", "韓式花冠", 10]],
      ["韓服書生", ["dopo", "書生長袍", 15], ["gat", "書生黑笠", 10]],
      ["歌德蘿莉", ["goth", "歌德蘿莉", 15], ["bonnet", "蕾絲髮帶", 10]],
      ["地雷系", ["jirai", "地雷系", 10], ["ribbons", "黑粉雙結", 5]],
      ["水手", ["sailor", "水手服", 10], ["marine", "水手帽", 5]],
      ["海盜", ["pirate", "海盜外套", 10], ["tricorne", "海盜帽", 10]],
      ["聖誕", ["scarf", "紅圍巾", 5], ["santa", "聖誕帽", 10]],
      ["萬聖節", ["pumpkin", "南瓜裝", 5], ["stem", "南瓜帽", 10]],
      ["泡湯", ["towel", "泡湯浴巾", 5], ["onsen", "泡湯毛巾", 5]],
      ["晚安", ["pajama", "月亮睡衣", 5], ["nightcap", "睡帽", 5]]] },
    { kind: "body", name: "單件衣服", items: [["drape", "披著浴巾", 5], ["bib", "格子領巾", 5], ["duck", "小鴨泳圈", 5], ["hoodie", "連帽上衣", 5], ["randoseru", "紅色書包", 10], ["apron", "店員圍裙", 10]] },
    { kind: "head", name: "單件頭飾", items: [["bow", "蝴蝶結", 5], ["glasses", "讀書眼鏡", 5], ["shades", "墨鏡", 5], ["leaf", "狸貓葉子", 5], ["chick", "小雞", 5], ["wreath", "花圈", 5], ["phones", "耳機", 10], ["beanie", "毛線帽", 10], ["straw", "草帽", 10], ["beret", "貝雷帽", 10], ["crown", "小皇冠", 15]] }
  ];
  const TABS = [["套裝", 2, 3], ["單件", 3, 5], ["動物和毛色", 0, 2]];  // 分頁名稱，放 SHELF 的第幾類到第幾類
  const ALWAYS = ["animal", "fur"];  // 這兩類不能脫掉，只能換

  let state = {};
  try { state = JSON.parse(load("jp-closet")) || {}; } catch (e) { /* 資料壞掉就從奶油兔開始 */ }
  state = { owned: ["cream"], wear: { fur: "cream" }, spent: 0, ...state };
  if (!state.wear.animal) state.wear.animal = "rabbit";
  if (!state.owned.includes("rabbit")) state.owned.push("rabbit");
  const store = () => save("jp-closet", JSON.stringify(state));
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
    if (wear[kind] === id && !ALWAYS.includes(kind)) delete wear[kind]; else wear[kind] = id;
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
        const box = h("div", "set"), both = h("button", "set-try own-sound", `${title}：整套試穿`);
        both.type = "button";
        both.dataset.id = "set-" + body[0];
        both.addEventListener("click", () => {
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
      const buy = h("button", "big main own-sound", short > 0 ? `再說出 ${short} 句就能換${what}` : `用 ${price} 根換${what}`);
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
      foot.append(h("p", "sub", "點一件試穿看看，試穿不用紅蘿蔔。再點一次可以脫下。"));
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
