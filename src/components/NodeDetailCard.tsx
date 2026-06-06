import { Minus, Plus, Settings2 } from "lucide-react";
import { RuneNode } from "../lib/types";
import { RUNE_EDGES, RUNES_DATABASE } from "../lib/data";
import { cn, formatCompactNumber } from "../lib/utils";

interface NodeDetailCardProps {
  node: RuneNode | undefined;
  currentLevel: number;
  isAccessible: boolean;
  onIncrement: () => void;
  onDecrement: () => void;
  isDark: boolean;
  analysisTip?: string | null;
  lang: string;
  dict: any;
}

export function NodeDetailCard({
  node,
  currentLevel,
  isAccessible,
  onIncrement,
  onDecrement,
  isDark,
  analysisTip,
  lang,
  dict,
}: NodeDetailCardProps) {
  if (!node) {
    return (
      <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700/50 rounded-lg p-6 shadow-sm transition-colors min-h-[300px] flex flex-col items-center justify-center text-center">
        <Settings2 className="w-8 h-8 text-stone-300 dark:text-stone-700 mb-3" />
        <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 uppercase tracking-widest">
          {dict.selectNodeFromMap || "Select a node from the map"}
          <br />
          {dict.toViewDetails || "to view details"}
        </p>
      </div>
    );
  }

  // Find leads to (children nodes)
  const childrenIds = RUNE_EDGES.filter(([u]) => u === node.id).map(
    ([, v]) => v,
  );
  const leadsTo = childrenIds
    .map((id) => RUNES_DATABASE.find((n) => n.id === id)?.name)
    .filter(Boolean);

  let activeColor = isDark ? "#a8a29e" : "#57534e";
  let activeBg = isDark
    ? "bg-stone-800 text-stone-400 border border-stone-700/50"
    : "bg-stone-50 text-stone-700 border border-stone-200/50";

  if (node.category === "Hero") {
    activeBg = isDark
      ? "bg-[#ef4444]/20 text-[#fca5a5] border border-[#ef4444]/30"
      : "bg-[#ef4444]/10 text-[#ef4444] border border-[#ef4444]/20";
    activeColor = isDark ? "#fca5a5" : "#ef4444";
  } else if (node.category === "Slots") {
    activeBg = isDark
      ? "bg-[#4ade80]/20 text-[#86efac] border border-[#4ade80]/30"
      : "bg-[#4ade80]/10 text-[#22c55e] border border-[#4ade80]/20";
    activeColor = isDark ? "#86efac" : "#4ade80";
  } else if (node.category === "Gold") {
    activeBg = isDark
      ? "bg-[#f5c518]/20 text-[#fde047] border border-[#f5c518]/30"
      : "bg-[#f5c518]/10 text-[#d97706] border border-[#f5c518]/20";
    activeColor = isDark ? "#fde047" : "#f5c518";
  } else if (node.category === "Cube") {
    activeBg = isDark
      ? "bg-[#818cf8]/20 text-[#a5b4fc] border border-[#818cf8]/30"
      : "bg-[#818cf8]/10 text-[#6366f1] border border-[#818cf8]/20";
    activeColor = isDark ? "#a5b4fc" : "#818cf8";
  } else if (node.category === "EXP") {
    activeBg = isDark
      ? "bg-[#38bdf8]/20 text-[#7dd3fc] border border-[#38bdf8]/30"
      : "bg-[#38bdf8]/10 text-[#0284c7] border border-[#38bdf8]/20";
    activeColor = isDark ? "#7dd3fc" : "#38bdf8";
  } else if (node.category === "Offline") {
    activeBg = isDark
      ? "bg-[#22d3ee]/20 text-[#67e8f9] border border-[#22d3ee]/30"
      : "bg-[#22d3ee]/10 text-[#0891b2] border border-[#22d3ee]/20";
    activeColor = isDark ? "#67e8f9" : "#22d3ee";
  } else if (node.category === "Chests") {
    activeBg = isDark
      ? "bg-[#a855f7]/20 text-[#c084fc] border border-[#a855f7]/30"
      : "bg-[#a855f7]/10 text-[#9333ea] border border-[#a855f7]/20";
    activeColor = isDark ? "#c084fc" : "#a855f7";
  } else if (node.category === "Combat") {
    activeBg = isDark
      ? "bg-[#f97316]/20 text-[#fdba74] border border-[#f97316]/30"
      : "bg-[#f97316]/10 text-[#ea580c] border border-[#f97316]/20";
    activeColor = isDark ? "#fdba74" : "#f97316";
  }

  const nextLevelInfo =
    currentLevel < node.maxLvl && node.levels
      ? node.levels[currentLevel]
      : null;

  return (
    <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg p-6 shadow-sm transition-colors flex flex-col">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-extrabold font-serif text-stone-800 dark:text-stone-100 uppercase tracking-widest">
            {node.name}
          </h3>
          <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-1 uppercase tracking-widest font-semibold flex items-center gap-1.5">
            <span className={`px-1.5 py-0.5 rounded ${activeBg}`}>
              {dict[`cat${node.category}`] || node.category}
            </span>
            <span>· {dict.maxLv || "Max Lv"} {node.maxLvl}</span>
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
            #{String(RUNES_DATABASE.findIndex(r => r.id === node.id) + 1).padStart(3, "0")}
          </span>
        </div>
      </div>

      <p className="text-xs text-stone-600 dark:text-stone-300 mb-5 font-mono leading-relaxed pb-4 border-b border-stone-100 dark:border-stone-700">
        {node.desc && (
          <span className="block mb-2 font-sans font-medium text-stone-500">
            {node.desc}
          </span>
        )}
        <span className="font-bold text-stone-800 dark:text-stone-200">
          {dict.totalEffectAtCurrentLevel || "Total effect at current level:"}{" "}
        </span>
        {currentLevel > 0 ? `+${node.val * currentLevel}` : "0"}
      </p>

      {!isAccessible && currentLevel === 0 && (
        <div className="bg-red-50 dark:bg-rose-500/10 text-red-600 dark:text-rose-400 border border-red-200 dark:border-rose-500/30 rounded p-3 text-[10px] uppercase tracking-widest font-bold text-center mb-5">
          {dict.unlockPreviousPath || "Unlock previous path to upgrade"}
        </div>
      )}

      {/* Plan Level Controls */}
      <div className="mb-5 bg-stone-50 dark:bg-stone-800/50 rounded-lg p-4 border border-stone-200/50 dark:border-stone-700">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-stone-500 dark:text-stone-400">
            {dict.planLevel || "Plan Level"}
          </span>
          <div className="flex items-center space-x-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-full px-2 py-1">
            <button
              onClick={onDecrement}
              disabled={currentLevel === 0}
              className="p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono font-bold text-stone-800 dark:text-stone-100 min-w-[30px] text-center">
              {currentLevel}{" "}
              <span className="text-stone-500 dark:text-stone-400">
                / {node.maxLvl}
              </span>
            </span>
            <button
              onClick={onIncrement}
              disabled={!isAccessible || currentLevel === node.maxLvl}
              className="p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {analysisTip && (
          <div className="mt-3 p-3 rounded-md bg-amber-50 dark:bg-amber-500/10 border border-amber-200/50 dark:border-amber-500/20">
            <span className="block text-[9px] font-extrabold uppercase tracking-widest text-amber-600 dark:text-amber-500/80 mb-1">
              {dict.tacticalAnalysis || "Tactical Analysis"}
            </span>
            <p className="text-[11px] font-mono leading-relaxed text-amber-800 dark:text-amber-200/90">
              {analysisTip}
            </p>
          </div>
        )}

        {/* Level Cost Breakdown */}
        <div className="mt-3">
          <div className="grid grid-cols-3 text-[9px] font-extrabold text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-1.5 px-2">
            <span>{dict.lv || "Lv"}</span>
            <span className="text-center">{dict.effect || "Effect"}</span>
            <span className="text-right">{dict.cost || "Cost"}</span>
          </div>
          <div className="max-h-[160px] overflow-y-auto custom-scrollbar rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 border-opacity-50">
            {node.levels?.map((lvl) => {
              const isUpgraded = currentLevel >= lvl.level;
              return (
                <div
                  key={lvl.level}
                  className={cn(
                    "grid grid-cols-3 text-[10px] font-mono p-2 border-b border-stone-100 dark:border-stone-800 last:border-0",
                    isUpgraded
                      ? "bg-amber-50/80 dark:bg-amber-500/10 text-stone-800 dark:text-stone-100 font-bold"
                      : "text-stone-500 dark:text-stone-400",
                  )}
                >
                  <span>{lvl.level}</span>
                  <span className="text-center">
                    {lvl.value || `+${node.val}`}
                  </span>
                  <span className="text-right text-amber-600 dark:text-amber-500/70">
                    {formatCompactNumber(lvl.cost)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-auto">
        <div className="bg-stone-50 dark:bg-stone-800/50 rounded border border-stone-100 dark:border-stone-700 p-3">
          <span className="block text-[9px] font-extrabold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-1">
            {dict.totalToMax || "Total to max"}
          </span>
          <span className="text-sm font-mono font-bold text-amber-600 dark:text-amber-400">
            {node.totalCost.toLocaleString()} {dict.gold || "gold"}
          </span>
        </div>
        <div className="bg-stone-50 dark:bg-stone-800/50 rounded border border-stone-100 dark:border-stone-700 p-3">
          <span className="block text-[9px] font-extrabold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-1">
            {dict.leadsTo || "Leads to"}
          </span>
          {leadsTo.length > 0 ? (
            <div className="flex flex-col gap-0.5">
              {leadsTo.map((name, i) => (
                <span
                  key={i}
                  className="text-[10px] font-medium text-stone-500 dark:text-stone-400 truncate"
                >
                  {name}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[10px] font-medium text-stone-400 italic">
              {dict.none || "None"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
