// 祭典佈置：檢閱每間店解鎖到哪裡，也可以把解鎖過的階段換回來。解鎖條件在 festival.js 的 STEPS。
window.Decor = function ({ h, load, save, sound, lessons, stopNo, spoken, isDark, onChange }) {
  const NAMES = ["平常", "準備", "熱鬧", "祭典"];  // 0～3 階段
  // 網址加 ?all 是試玩模式：全部解鎖，而且不會存檔，不影響真正的紀錄
  const demo = new URLSearchParams(location.search).has("all");
  let state = {};
  if (!demo) try { state = JSON.parse(load("jp-festival")) || {}; } catch (e) { /* 資料壞掉就用預設 */ }
  // pick 是自己指定的階段，沒指定的店會自動用最熱鬧的樣子；fire 是煙火
  state = { fire: true, ...state, pick: { ...state.pick } };
  Festival.fire = state.fire;

  const open3 = l => demo ? 3 : Festival.stage(spoken(l));  // 解鎖到第幾階段，說過的次數只會增加，所以不會倒退
  const wish = l => state.pick[l.id] ?? 3;
  const stage = l => Math.min(wish(l), open3(l));

  const dialog = h("dialog", "stage decor");
  dialog.setAttribute("aria-label", "夏日祭典");
  document.body.append(dialog);
  tapOutside(dialog, () => sound.back());

  function change(run) {
    run();
    if (!demo) save("jp-festival", JSON.stringify(state));
    Festival.fire = state.fire;
    onChange();
  }
  const button = (text, pressed, onClick) => {
    const b = h("button", "", text);
    b.type = "button";
    b.setAttribute("aria-pressed", pressed);
    b.addEventListener("click", onClick);
    return b;
  };

  function card(l) {
    const box = h("li", "shop-card"), got = open3(l), now = stage(l);
    const view = h("canvas");
    view.setAttribute("aria-hidden", "true");
    Bunny.shop(view, l.shop, now, isDark());
    const text = h("div"), picks = h("div", "picks");
    picks.setAttribute("role", "group");
    picks.setAttribute("aria-label", l.title + "的佈置");
    NAMES.forEach((name, n) => {
      const b = button(name, n === now, () => {
        change(() => { if (n === got) delete state.pick[l.id]; else state.pick[l.id] = n; });
        const fresh = card(l);
        box.replaceWith(fresh);
        fresh.querySelectorAll("button")[n].focus({ preventScroll: true });
        drawAll();
      });
      b.disabled = n > got;
      picks.append(b);
    });
    text.append(h("span", "sub", `第 ${stopNo(l)} 站`), h("strong", "", l.title), picks,
      h("span", "sub", got < 3 ? `再說 ${Festival.STEPS[got] - spoken(l)} 句，解鎖「${NAMES[got + 1]}」` : "全部解鎖了"));
    box.append(view, text);
    return box;
  }

  // 整條街一次換；還沒解鎖到那裡的店，會先停在它最熱鬧的樣子
  function drawAll() {
    const all = dialog.querySelector(".all-picks");
    const same = NAMES.findIndex((_, n) => lessons.every(l => wish(l) === n));
    all.replaceChildren(...NAMES.map((name, n) => button(name, n === same, () => {
      change(() => { state.pick = {}; if (n < 3) lessons.forEach(l => { state.pick[l.id] = n; }); });
      drawCards();
      drawAll();
      all.children[n].focus({ preventScroll: true });
    })));
    const fire = dialog.querySelector(".fire");
    fire.textContent = state.fire ? "煙火：開" : "煙火：關";
  }
  const drawCards = () => dialog.querySelector(".shop-cards").replaceChildren(...lessons.map(card));

  function open() {
    const top = h("div", "stage-top"), close = h("button", "big plain small", "離開"), fire = h("button", "big plain small fire");
    close.type = fire.type = "button";
    close.dataset.sound = "back";
    close.addEventListener("click", () => dialog.close());
    fire.title = "煙火在夜晚、佈置到「祭典」時會放";
    fire.addEventListener("click", () => { change(() => { state.fire = !state.fire; }); drawCards(); drawAll(); });
    top.append(h("h2", "", "夏日祭典"), fire, close);
    const bar = h("div", "decor-all"), all = h("div", "picks all-picks");
    all.setAttribute("role", "group");
    all.setAttribute("aria-label", "整條街的佈置");
    bar.append(h("strong", "", "整條街"), all);
    const shelf = h("div", "shelf");
    shelf.append(h("p", "sub", "在同一站說得越多次就越熱鬧，解鎖過的會一直留著。"), h("ul", "shop-cards"));
    dialog.replaceChildren(top, bar, shelf);
    drawCards();
    drawAll();
    dialog.showModal();
    shelf.scrollTop = 0;
  }
  return { open, stage, unlocked: open3, name: n => NAMES[n] };
};
