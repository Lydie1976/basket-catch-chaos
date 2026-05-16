# Basket Catch Chaos

Basket Catch Chaos 是一個 mobile-first 的 Next.js 網頁遊戲 MVP。玩家控制畫面下方的菜籃左右移動，依照每一關任務接住蔬菜或水果，避開麵包、魚、雞等其他干擾物。

## 專案介紹

- 專案名稱：`basket-catch-chaos`
- 技術：Next.js、TypeScript、Tailwind CSS
- 遊戲目標：完成 10 個蔬菜水果主題關卡，生命歸零前達成每關分數目標
- 部署目標：GitHub + Vercel

## 本地安裝方式

```bash
cd "C:\Users\lydie\My gitHub\basket-catch-chaos"
npm install
```

## npm run dev 啟動方式

```bash
npm run dev
```

啟動後打開：

```text
http://localhost:3000
```

## GitHub 上傳指令

```bash
git init
git add .
git commit -m "Initial MVP: Basket Catch Chaos"
git branch -M main
git remote add origin https://github.com/lydie1976/basket-catch-chaos.git
git push -u origin main
```

如果 `git remote add origin` 顯示 origin 已存在，可以改用：

```bash
git remote set-url origin https://github.com/lydie1976/basket-catch-chaos.git
```

## Vercel 部署方式

1. 將專案推上 GitHub repo：`basket-catch-chaos`
2. 登入 Vercel
3. 點選 Add New Project
4. 選擇 GitHub repo：`basket-catch-chaos`
5. Project Name 設定為：`basket-catch-chaos`
6. Framework Preset 選 Next.js
7. Build Command 使用預設：`npm run build`
8. 點選 Deploy

也可以用 Vercel CLI：

```bash
npm i -g vercel
vercel
vercel --prod
```

## MVP 功能清單

- 10 個蔬菜水果主題關卡
- 手機直式畫面可玩
- 手指拖曳菜籃左右移動
- 桌機左右鍵控制
- 隨機掉落大型清楚圖示
- 任務只分成蔬菜、水果、蔬果混合
- 麵包、魚、雞、漢堡、披薩、甜甜圈作為干擾物
- 接到正確物品加 1 分並顯示 `+1`
- 接錯物品扣 1 條生命
- 漏接正確物品扣 1 條生命
- 不符合任務的物品可故意不接
- 初始生命 5
- Game Over 畫面
- Restart 按鈕
- placeholder ding、wrong、fail 音效邏輯，可之後替換 mp3
