# JP Learning（目前進度：第五課完成）

JP Learning 是一個為自己製作的日文學習網站。

透過與 ChatGPT 和 Gemini 協作，整理並練習那些到了日本旅遊或生活時，真正說得出口、也用得上的日文。

## 功能

- 日文語音逐句播放與整段播放，自動捲到正在唸的句子
- 影子跟讀練習
- 語速調整
- 對話假名標註，可開關
- 遮住中文自我測驗，逐句點開對答案
- 白天與夜晚配色
- 兔兔街：一課一間店，聽完一句撿一根紅蘿蔔，整課影子跟讀完得到花丸（進度存在瀏覽器）
- 情境對話、單字與補充用語
- 語音使用 AivisSpeech 製作

## 線上使用

[JP Learning](https://a892842486.github.io/jp-learning/)

## 檔案

- `index.html`：頁面骨架
- `css/style.css`：樣式，顏色與字體集中在最上面
- `js/app.js`：播放與畫面程式
- `js/bunny.js`：兔兔與街道的像素畫
- `lessons/`：課程資料，一課一個檔案
- `audio/`：語音，檔名為「課號-三位數編號.mp3」
- `drafts/`：重寫中的舊草稿，網站不會載入

## 新增一課

1. 複製 `lessons/05.js` 改名為 `06.js`，修改課號與內容。`shop` 是街上的店面，沒有對應的店就先寫 `house`。
2. 對話的漢字用 `{漢字|かんじ}` 標假名。
3. 語音放進 `audio/`，例如 `6-001.mp3`，課程裡寫 `audio: "6-001"`。還沒錄音時會改用瀏覽器的日文語音。
4. 在 `index.html` 加一行 `<script src="lessons/06.js"></script>`。

WAV 轉 MP3：`ffmpeg -i 6-001.wav -ac 1 -b:a 64k 6-001.mp3`

## 字體

日文 Klee One、中文霞鶩文楷 TC，皆由 Google Fonts 提供（SIL Open Font License）。
