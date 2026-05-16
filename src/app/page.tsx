"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Category = "vegetable" | "fruit" | "other";

type DropItem = {
  id: number;
  name: string;
  emoji: string;
  category: Category;
  x: number;
  y: number;
  speed: number;
  rotation: number;
};

type Level = {
  title: string;
  task: string;
  targetCategories: Category[];
  goal: number;
  fallSpeed: number;
  spawnMs: number;
};

const BASKET_WIDTH = 100;
const BASKET_HEIGHT = 46;
const ITEM_SIZE = 56;
const START_LIVES = 5;

const LEVELS: Level[] = [
  {
    title: "Level 1",
    task: "只接蔬菜",
    targetCategories: ["vegetable"],
    goal: 5,
    fallSpeed: 92,
    spawnMs: 1250,
  },
  {
    title: "Level 2",
    task: "只接水果",
    targetCategories: ["fruit"],
    goal: 5,
    fallSpeed: 98,
    spawnMs: 1200,
  },
  {
    title: "Level 3",
    task: "只接蔬菜",
    targetCategories: ["vegetable"],
    goal: 6,
    fallSpeed: 104,
    spawnMs: 1160,
  },
  {
    title: "Level 4",
    task: "只接水果",
    targetCategories: ["fruit"],
    goal: 6,
    fallSpeed: 110,
    spawnMs: 1120,
  },
  {
    title: "Level 5",
    task: "只接蔬菜",
    targetCategories: ["vegetable"],
    goal: 7,
    fallSpeed: 116,
    spawnMs: 1080,
  },
  {
    title: "Level 6",
    task: "只接水果",
    targetCategories: ["fruit"],
    goal: 7,
    fallSpeed: 122,
    spawnMs: 1040,
  },
  {
    title: "Level 7",
    task: "蔬菜水果都可以接",
    targetCategories: ["vegetable", "fruit"],
    goal: 8,
    fallSpeed: 128,
    spawnMs: 1000,
  },
  {
    title: "Level 8",
    task: "只接蔬菜",
    targetCategories: ["vegetable"],
    goal: 8,
    fallSpeed: 136,
    spawnMs: 940,
  },
  {
    title: "Level 9",
    task: "只接水果",
    targetCategories: ["fruit"],
    goal: 8,
    fallSpeed: 144,
    spawnMs: 900,
  },
  {
    title: "Level 10",
    task: "混合挑戰：只接蔬菜和水果",
    targetCategories: ["vegetable", "fruit"],
    goal: 10,
    fallSpeed: 154,
    spawnMs: 840,
  },
];

const ITEM_POOL: Omit<DropItem, "id" | "x" | "y" | "speed" | "rotation">[] = [
  { name: "高麗菜", emoji: "🥬", category: "vegetable" },
  { name: "紅蘿蔔", emoji: "🥕", category: "vegetable" },
  { name: "番茄", emoji: "🍅", category: "vegetable" },
  { name: "玉米", emoji: "🌽", category: "vegetable" },
  { name: "花椰菜", emoji: "🥦", category: "vegetable" },
  { name: "小黃瓜", emoji: "🥒", category: "vegetable" },
  { name: "茄子", emoji: "🍆", category: "vegetable" },
  { name: "洋蔥", emoji: "🧅", category: "vegetable" },
  { name: "辣椒", emoji: "🌶️", category: "vegetable" },
  { name: "蘑菇", emoji: "🍄", category: "vegetable" },
  { name: "蘋果", emoji: "🍎", category: "fruit" },
  { name: "香蕉", emoji: "🍌", category: "fruit" },
  { name: "葡萄", emoji: "🍇", category: "fruit" },
  { name: "橘子", emoji: "🍊", category: "fruit" },
  { name: "草莓", emoji: "🍓", category: "fruit" },
  { name: "西瓜", emoji: "🍉", category: "fruit" },
  { name: "鳳梨", emoji: "🍍", category: "fruit" },
  { name: "桃子", emoji: "🍑", category: "fruit" },
  { name: "櫻桃", emoji: "🍒", category: "fruit" },
  { name: "梨子", emoji: "🍐", category: "fruit" },
  { name: "麵包", emoji: "🍞", category: "other" },
  { name: "魚", emoji: "🐟", category: "other" },
  { name: "雞", emoji: "🐔", category: "other" },
  { name: "漢堡", emoji: "🍔", category: "other" },
  { name: "披薩", emoji: "🍕", category: "other" },
  { name: "甜甜圈", emoji: "🍩", category: "other" },
];

function isTarget(item: DropItem, level: Level) {
  return level.targetCategories.includes(item.category);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export default function Home() {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const itemIdRef = useRef<number>(1);
  const audioRef = useRef<AudioContext | null>(null);
  const gameStateRef = useRef<"ready" | "playing" | "gameOver" | "won">("ready");
  const levelRef = useRef<number>(0);

  const [levelIndex, setLevelIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [levelScore, setLevelScore] = useState(0);
  const [lives, setLives] = useState(START_LIVES);
  const [basketX, setBasketX] = useState(50);
  const [items, setItems] = useState<DropItem[]>([]);
  const [gameState, setGameState] = useState<
    "ready" | "playing" | "gameOver" | "won"
  >("ready");
  const [popups, setPopups] = useState<{ id: number; x: number; y: number }[]>(
    [],
  );

  const level = LEVELS[levelIndex];

  const missionText = useMemo(
    () => `${level.title} / ${LEVELS.length}：${level.task}`,
    [level],
  );

  const playTone = useCallback((kind: "ding" | "wrong" | "fail") => {
    const AudioCtor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return;

    const audio = audioRef.current ?? new AudioCtor();
    audioRef.current = audio;

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;

    oscillator.type = kind === "ding" ? "sine" : "square";
    oscillator.frequency.value =
      kind === "ding" ? 880 : kind === "wrong" ? 180 : 95;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(
      kind === "ding" ? 0.18 : 0.12,
      now + 0.02,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      now + (kind === "fail" ? 0.55 : 0.2),
    );

    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + (kind === "fail" ? 0.58 : 0.22));
  }, []);

  const resetGame = useCallback(() => {
    setLevelIndex(0);
    levelRef.current = 0;
    setScore(0);
    setLevelScore(0);
    setLives(START_LIVES);
    setItems([]);
    setPopups([]);
    setBasketX(50);
    setGameState("playing");
    gameStateRef.current = "playing";
    spawnTimerRef.current = 0;
    lastTimeRef.current = performance.now();
  }, []);

  const spawnItem = useCallback(() => {
    const boardWidth = boardRef.current?.clientWidth ?? 360;
    const base = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];

    setItems((current) => [
      ...current,
      {
        ...base,
        id: itemIdRef.current++,
        x: Math.random() * Math.max(1, boardWidth - ITEM_SIZE),
        y: -ITEM_SIZE,
        speed: level.fallSpeed + Math.random() * 38,
        rotation: Math.random() * 18 - 9,
      },
    ]);
  }, [level.fallSpeed]);

  const showPlusOne = useCallback((x: number, y: number) => {
    const id = Date.now() + Math.random();
    setPopups((current) => [...current, { id, x, y }]);
    window.setTimeout(() => {
      setPopups((current) => current.filter((popup) => popup.id !== id));
    }, 520);
  }, []);

  const loseLife = useCallback(() => {
    setLives((current) => {
      const next = current - 1;
      if (next <= 0) {
        setGameState("gameOver");
        gameStateRef.current = "gameOver";
        playTone("fail");
      } else {
        playTone("wrong");
      }
      return next;
    });
  }, [playTone]);

  const scorePoint = useCallback(
    (item: DropItem) => {
      setScore((current) => current + 1);
      showPlusOne(item.x + ITEM_SIZE / 2, item.y);
      playTone("ding");

      setLevelScore((current) => {
        const next = current + 1;
        const currentLevel = LEVELS[levelRef.current];

        if (next >= currentLevel.goal) {
          if (levelRef.current >= LEVELS.length - 1) {
            setGameState("won");
            gameStateRef.current = "won";
            playTone("ding");
          } else {
            levelRef.current += 1;
            setLevelIndex(levelRef.current);
            setItems([]);
            spawnTimerRef.current = 0;
            return 0;
          }
        }

        return next;
      });
    },
    [playTone, showPlusOne],
  );

  const moveBasketByPointer = useCallback((clientX: number) => {
    const board = boardRef.current;
    if (!board) return;

    const rect = board.getBoundingClientRect();
    const basketHalf = BASKET_WIDTH / 2;
    const nextX = clamp(clientX - rect.left, basketHalf, rect.width - basketHalf);
    setBasketX((nextX / rect.width) * 100);
  }, []);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    levelRef.current = levelIndex;
  }, [levelIndex]);

  // 桌機可以用鍵盤左右鍵移動菜籃。
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      setBasketX((current) =>
        clamp(current + (event.key === "ArrowLeft" ? -6 : 6), 12, 88),
      );
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // 主遊戲迴圈：產生物品、讓物品下落、判斷接到或漏接。
  useEffect(() => {
    const tick = (time: number) => {
      const board = boardRef.current;
      const boardHeight = board?.clientHeight ?? 520;
      const boardWidth = board?.clientWidth ?? 360;
      const delta = Math.min((time - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = time;

      if (gameStateRef.current === "playing") {
        spawnTimerRef.current += delta * 1000;
        if (spawnTimerRef.current >= LEVELS[levelRef.current].spawnMs) {
          spawnTimerRef.current = 0;
          spawnItem();
        }

        setItems((currentItems) => {
          const remaining: DropItem[] = [];
          const basketCenter = (basketX / 100) * boardWidth;
          const basketLeft = basketCenter - BASKET_WIDTH / 2;
          const basketRight = basketCenter + BASKET_WIDTH / 2;
          const basketTop = boardHeight - BASKET_HEIGHT - 18;

          for (const item of currentItems) {
            const moved = { ...item, y: item.y + item.speed * delta };
            const itemCenterX = moved.x + ITEM_SIZE / 2;
            const caught =
              moved.y + ITEM_SIZE >= basketTop &&
              moved.y <= basketTop + BASKET_HEIGHT &&
              itemCenterX >= basketLeft &&
              itemCenterX <= basketRight;

            if (caught) {
              if (isTarget(moved, LEVELS[levelRef.current])) {
                scorePoint(moved);
              } else {
                loseLife();
              }
              continue;
            }

            if (moved.y > boardHeight + ITEM_SIZE) {
              if (isTarget(moved, LEVELS[levelRef.current])) {
                loseLife();
              }
              continue;
            }

            remaining.push(moved);
          }

          return remaining;
        });
      }

      animationRef.current = requestAnimationFrame(tick);
    };

    lastTimeRef.current = performance.now();
    animationRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [basketX, loseLife, scorePoint, spawnItem]);

  const statusMessage =
    gameState === "won"
      ? "恭喜過關！你完成了全部 10 關。"
      : gameState === "gameOver"
        ? "Game Over"
        : gameState === "ready"
          ? "按 Start 開始遊戲"
          : missionText;

  return (
    <main className="min-h-svh bg-[#f8f3e7] text-[#182018]">
      <section className="mx-auto flex min-h-svh w-full max-w-[460px] flex-col px-4 py-4">
        <header className="shrink-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#537a5a]">
            Basket Catch Chaos
          </p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-black leading-none text-[#182018]">
                Basket Catch Chaos
              </h1>
              <p className="mt-2 text-sm font-semibold text-[#5d5548]">
                {statusMessage}
              </p>
            </div>
            <button
              className="min-h-12 rounded-lg bg-[#e44f2f] px-4 text-sm font-black text-white shadow-[0_4px_0_#9f2b19] active:translate-y-1 active:shadow-none"
              onClick={resetGame}
              type="button"
            >
              {gameState === "ready" ? "Start" : "Restart"}
            </button>
          </div>
        </header>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border-2 border-[#182018] bg-white px-2 py-2 shadow-[0_3px_0_#182018]">
            <p className="text-[11px] font-bold text-[#6b6253]">分數</p>
            <p className="text-xl font-black">{score}</p>
          </div>
          <div className="rounded-lg border-2 border-[#182018] bg-white px-2 py-2 shadow-[0_3px_0_#182018]">
            <p className="text-[11px] font-bold text-[#6b6253]">生命</p>
            <p className="text-lg font-black leading-7">
              {"❤️".repeat(Math.max(0, lives))}
            </p>
          </div>
          <div className="rounded-lg border-2 border-[#182018] bg-white px-2 py-2 shadow-[0_3px_0_#182018]">
            <p className="text-[11px] font-bold text-[#6b6253]">關卡</p>
            <p className="text-xl font-black">
              {levelIndex + 1}/{LEVELS.length}
            </p>
          </div>
        </div>

        <div className="mt-3 rounded-lg border-2 border-[#182018] bg-[#fff7d1] px-3 py-2 text-sm font-black shadow-[0_3px_0_#182018]">
          任務：{level.task}
          <span className="ml-2 text-xs font-bold text-[#6b6253]">
            {levelScore}/{level.goal}
          </span>
        </div>

        <div
          ref={boardRef}
          className="relative mt-4 h-[min(62svh,560px)] min-h-[430px] flex-1 overflow-hidden rounded-lg border-[3px] border-[#182018] bg-[#7ec8ff] shadow-[0_6px_0_#182018] touch-none"
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button")) return;
            moveBasketByPointer(event.clientX);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (event.pressure > 0 || event.buttons > 0) {
              moveBasketByPointer(event.clientX);
            }
          }}
        >
          <div className="absolute inset-0 bg-[linear-gradient(#bfe8ff_1px,transparent_1px)] bg-[length:100%_44px] opacity-45" />
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#5ca85f]" />

          {items.map((item) => (
            <div
              aria-label={item.name}
              className="absolute flex h-[56px] w-[56px] items-center justify-center rounded-full border-2 border-[#182018]/20 bg-white/95 text-[42px] leading-none shadow-md"
              key={item.id}
              style={{
                transform: `translate(${item.x}px, ${item.y}px) rotate(${item.rotation}deg)`,
              }}
              title={item.name}
            >
              {item.emoji}
            </div>
          ))}

          {popups.map((popup) => (
            <div
              className="pointer-events-none absolute text-2xl font-black text-[#fff45a] drop-shadow-[0_2px_0_#182018] animate-[floatUp_520ms_ease-out_forwards]"
              key={popup.id}
              style={{ left: popup.x, top: popup.y }}
            >
              +1
            </div>
          ))}

          <div
            className="absolute bottom-[18px] h-[46px] w-[100px] -translate-x-1/2 rounded-b-3xl rounded-t-lg border-[3px] border-[#5b341b] bg-[#d78738] shadow-[inset_0_-8px_0_#a45c25,0_5px_0_#182018]"
            style={{ left: `${basketX}%` }}
          >
            <div className="absolute left-3 right-3 top-1 h-2 rounded-full bg-[#ffd083]" />
          </div>

          {gameState !== "playing" && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#182018]/70 px-6 text-center">
              <div className="rounded-lg border-2 border-[#182018] bg-white px-5 py-5 shadow-[0_5px_0_#182018]">
                <p className="text-2xl font-black text-[#182018]">
                  {gameState === "won"
                    ? "You Win!"
                    : gameState === "gameOver"
                      ? "Game Over"
                      : "Ready?"}
                </p>
                <p className="mt-2 text-sm font-bold text-[#5d5548]">
                  手機用手指拖曳菜籃，桌機用左右鍵移動。
                </p>
                <button
                  className="mt-4 min-h-12 w-full rounded-lg bg-[#2b8a57] px-5 font-black text-white shadow-[0_4px_0_#185334] active:translate-y-1 active:shadow-none"
                  onClick={resetGame}
                  type="button"
                >
                  {gameState === "ready" ? "Start Game" : "Restart"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
