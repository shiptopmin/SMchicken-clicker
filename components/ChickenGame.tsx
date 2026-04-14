"use client";

import { useState, useEffect, useCallback, useRef } from "react";

// ─── 타입 ───────────────────────────────────────────────
interface Upgrade {
  id: string;
  name: string;
  description: string;
  baseCost: number;
  cps: number; // chickens per second
  emoji: string;
}

interface FloatParticle {
  id: number;
  x: number;
  y: number;
}

// ─── 업그레이드 정의 ────────────────────────────────────
const UPGRADES: Upgrade[] = [
  {
    id: "fryer",
    name: "튀김기 추가",
    description: "자동으로 치킨을 튀겨요",
    baseCost: 50,
    cps: 1,
    emoji: "🍳",
  },
  {
    id: "part_timer",
    name: "알바 고용",
    description: "부지런한 알바생이 일해요",
    baseCost: 300,
    cps: 5,
    emoji: "👨‍🍳",
  },
  {
    id: "delivery_app",
    name: "배달앱 입점",
    description: "주문이 쏟아지기 시작해요",
    baseCost: 2_000,
    cps: 20,
    emoji: "📱",
  },
  {
    id: "branch",
    name: "2호점 오픈",
    description: "두 곳에서 동시에 튀겨요",
    baseCost: 15_000,
    cps: 100,
    emoji: "🏪",
  },
  {
    id: "franchise",
    name: "프랜차이즈 계약",
    description: "전국에 가맹점이 생겨요",
    baseCost: 100_000,
    cps: 500,
    emoji: "🏢",
  },
  {
    id: "factory",
    name: "치킨 공장 설립",
    description: "대규모 자동화 생산 시작",
    baseCost: 800_000,
    cps: 2_000,
    emoji: "🏭",
  },
  {
    id: "empire",
    name: "치킨 제국",
    description: "세계를 치킨으로 정복하라",
    baseCost: 10_000_000,
    cps: 10_000,
    emoji: "👑",
  },
];

const COST_MULTIPLIER = 1.15;

// ─── 유틸 ───────────────────────────────────────────────
function calcCost(baseCost: number, owned: number): number {
  return Math.floor(baseCost * Math.pow(COST_MULTIPLIER, owned));
}

function formatNumber(n: number): string {
  if (n >= 1_0000_0000_0000) {
    return (n / 1_0000_0000_0000).toFixed(1).replace(/\.0$/, "") + "조";
  }
  if (n >= 1_0000_0000) {
    return (n / 1_0000_0000).toFixed(1).replace(/\.0$/, "") + "억";
  }
  if (n >= 1_0000) {
    return (n / 1_0000).toFixed(1).replace(/\.0$/, "") + "만";
  }
  return Math.floor(n).toLocaleString("ko-KR");
}

// ─── 로컬스토리지 키 ────────────────────────────────────
const SAVE_KEY = "chicken_clicker_save";

interface SaveData {
  money: number;
  totalChickens: number;
  upgrades: Record<string, number>;
}

function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SaveData;
  } catch {
    return null;
  }
}

function writeSave(data: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

// ─── 메인 컴포넌트 ──────────────────────────────────────
export default function ChickenGame() {
  const [money, setMoney] = useState(0);
  const [totalChickens, setTotalChickens] = useState(0);
  const [owned, setOwned] = useState<Record<string, number>>(() =>
    Object.fromEntries(UPGRADES.map((u) => [u.id, 0]))
  );
  const [particles, setParticles] = useState<FloatParticle[]>([]);
  const [isClicking, setIsClicking] = useState(false);
  const particleId = useRef(0);
  const moneyRef = useRef(0);
  const totalRef = useRef(0);
  const ownedRef = useRef(owned);
  const initialized = useRef(false);

  // 현재 CPS 계산
  const cps = UPGRADES.reduce((sum, u) => sum + u.cps * (owned[u.id] ?? 0), 0);

  // ─ 초기 로드 ─
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const save = loadSave();
    if (save) {
      setMoney(save.money);
      moneyRef.current = save.money;
      setTotalChickens(save.totalChickens);
      totalRef.current = save.totalChickens;
      const mergedOwned = { ...Object.fromEntries(UPGRADES.map((u) => [u.id, 0])), ...save.upgrades };
      setOwned(mergedOwned);
      ownedRef.current = mergedOwned;
    }
  }, []);

  // ─ ref 동기화 ─
  useEffect(() => { moneyRef.current = money; }, [money]);
  useEffect(() => { totalRef.current = totalChickens; }, [totalChickens]);
  useEffect(() => { ownedRef.current = owned; }, [owned]);

  // ─ 자동 저장 (5초마다) ─
  useEffect(() => {
    const id = setInterval(() => {
      writeSave({
        money: moneyRef.current,
        totalChickens: totalRef.current,
        upgrades: ownedRef.current,
      });
    }, 5_000);
    return () => clearInterval(id);
  }, []);

  // ─ 자동 생산 루프 (100ms 단위로 돌려 부드럽게) ─
  useEffect(() => {
    const TICK = 100; // ms
    const id = setInterval(() => {
      const curOwned = ownedRef.current;
      const tickCps = UPGRADES.reduce((sum, u) => sum + u.cps * (curOwned[u.id] ?? 0), 0);
      const gain = tickCps * (TICK / 1000);
      if (gain > 0) {
        setMoney((m) => m + gain);
        setTotalChickens((t) => t + gain);
      }
    }, TICK);
    return () => clearInterval(id);
  }, []);

  // ─ 치킨 클릭 ─
  const handleChickenClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    setMoney((m) => m + 1);
    setTotalChickens((t) => t + 1);

    // 애니메이션
    setIsClicking(true);
    setTimeout(() => setIsClicking(false), 180);

    // 파티클 (클릭 위치 기준)
    const id = ++particleId.current;
    const x = e.clientX + (Math.random() * 30 - 15);
    const y = e.clientY - 10;
    setParticles((prev) => [...prev, { id, x, y }]);
    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
    }, 900);
  }, []);

  // ─ 업그레이드 구매 ─
  const handleBuy = useCallback((upgrade: Upgrade) => {
    const curOwned = ownedRef.current[upgrade.id] ?? 0;
    const cost = calcCost(upgrade.baseCost, curOwned);
    setMoney((m) => {
      if (m < cost) return m;
      const newOwned = { ...ownedRef.current, [upgrade.id]: curOwned + 1 };
      setOwned(newOwned);
      ownedRef.current = newOwned;
      return m - cost;
    });
  }, []);

  // ─ 초기화 ─
  const handleReset = useCallback(() => {
    if (!confirm("정말로 처음부터 다시 시작할까요?")) return;
    localStorage.removeItem(SAVE_KEY);
    const fresh = Object.fromEntries(UPGRADES.map((u) => [u.id, 0]));
    setMoney(0);
    setTotalChickens(0);
    setOwned(fresh);
    moneyRef.current = 0;
    totalRef.current = 0;
    ownedRef.current = fresh;
  }, []);

  const chickenPrice = 1; // 치킨 1마리 = 1원 (돈이 곧 치킨 수)

  return (
    <div className="min-h-screen bg-amber-50 flex flex-col">
      {/* 상단 헤더 */}
      <header className="bg-red-600 text-white py-3 px-4 shadow-lg">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-black tracking-tight">🍗 치킨 클리커</h1>
          <button
            onClick={handleReset}
            className="text-xs text-red-200 hover:text-white underline transition"
          >
            초기화
          </button>
        </div>
      </header>

      <main className="flex flex-col lg:flex-row flex-1 max-w-5xl mx-auto w-full gap-0">
        {/* ── 왼쪽: 클릭 영역 ── */}
        <section className="flex-1 flex flex-col items-center justify-center gap-6 py-10 px-4">
          {/* 돈 표시 */}
          <div className="text-center">
            <p className="text-5xl font-black text-amber-700 tabular-nums">
              {formatNumber(money)}
              <span className="text-2xl ml-1">원</span>
            </p>
            <p className="text-sm text-amber-500 mt-1">
              총 {formatNumber(totalChickens)}마리 판매
            </p>
          </div>

          {/* CPS 표시 */}
          <div className="bg-amber-100 rounded-full px-5 py-2 text-amber-700 font-semibold text-sm shadow-inner">
            {cps > 0 ? (
              <>초당 <span className="font-black text-red-500">{formatNumber(cps)}</span>마리 생산 중</>
            ) : (
              "아직 자동 생산 없음"
            )}
          </div>

          {/* 치킨 클릭 버튼 */}
          <div className="relative">
            <button
              onClick={handleChickenClick}
              className={`
                text-[130px] leading-none select-none
                hover:scale-105 active:scale-95
                transition-transform duration-75
                drop-shadow-xl cursor-pointer
                ${isClicking ? "chicken-click" : ""}
              `}
              style={{ WebkitTapHighlightColor: "transparent" }}
              aria-label="치킨 클릭"
            >
              🍗
            </button>
            <p className="text-center text-xs text-amber-400 mt-2">
              클릭해서 치킨 생산!
            </p>
          </div>

          {/* 통계 카드 */}
          <div className="grid grid-cols-2 gap-3 w-full max-w-xs text-center">
            <div className="bg-white rounded-xl p-3 shadow">
              <p className="text-xs text-gray-400">총 생산</p>
              <p className="text-lg font-black text-amber-600">{formatNumber(totalChickens)}마리</p>
            </div>
            <div className="bg-white rounded-xl p-3 shadow">
              <p className="text-xs text-gray-400">초당 생산</p>
              <p className="text-lg font-black text-red-500">{formatNumber(cps)}마리</p>
            </div>
          </div>
        </section>

        {/* ── 오른쪽: 업그레이드 목록 ── */}
        <aside className="lg:w-80 bg-white border-l border-amber-100 flex flex-col">
          <div className="px-4 py-3 border-b border-amber-100 bg-amber-50">
            <h2 className="font-black text-amber-800 text-base">🏪 업그레이드</h2>
            <p className="text-xs text-amber-500">치킨 제국을 키워보세요</p>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-amber-50">
            {UPGRADES.map((upgrade) => {
              const count = owned[upgrade.id] ?? 0;
              const cost = calcCost(upgrade.baseCost, count);
              const canAfford = money >= cost;

              return (
                <button
                  key={upgrade.id}
                  onClick={() => handleBuy(upgrade)}
                  disabled={!canAfford}
                  className={`
                    w-full text-left px-4 py-3 flex items-center gap-3
                    transition-all duration-150
                    ${canAfford
                      ? "hover:bg-amber-50 cursor-pointer upgrade-affordable"
                      : "opacity-50 cursor-not-allowed bg-gray-50"
                    }
                  `}
                >
                  <span className="text-3xl leading-none flex-shrink-0">{upgrade.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-sm text-gray-800 truncate">
                        {upgrade.name}
                      </span>
                      {count > 0 && (
                        <span className="bg-red-500 text-white text-xs font-black rounded-full px-2 py-0.5 flex-shrink-0">
                          {count}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 truncate">{upgrade.description}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs font-semibold text-amber-600">
                        +{formatNumber(upgrade.cps)}/초
                      </span>
                      <span
                        className={`text-xs font-black ${canAfford ? "text-red-500" : "text-gray-400"}`}
                      >
                        {formatNumber(cost)}원
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 하단 저장 안내 */}
          <div className="px-4 py-2 bg-amber-50 border-t border-amber-100">
            <p className="text-xs text-amber-400 text-center">5초마다 자동 저장됩니다</p>
          </div>
        </aside>
      </main>

      {/* 파티클 레이어 */}
      {particles.map((p) => (
        <span
          key={p.id}
          className="float-up text-2xl font-black text-red-500 select-none"
          style={{ left: p.x, top: p.y }}
        >
          +1 🍗
        </span>
      ))}
    </div>
  );
}
