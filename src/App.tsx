import { useState, useMemo, useEffect, useRef, lazy, Suspense } from "react";
import { flushSync } from "react-dom";
import {
  Moon,
  Sun,
  Search,
  ArrowRight,
  Zap,
  Target,
  Minus,
  Plus,
  Compass,
  Check,
  Lightbulb,
  Unlock,
  Coins,
  Swords,
  Crown,
  TrendingUp,
  Activity,
  ChevronUp
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "./lib/utils";
import { Language, Theme, RuneNode } from "./lib/types";
import { RUNES_DATABASE, TRANSLATIONS, RUNE_EDGES, RUNE_NUMBERING } from "./lib/data";
const InteractiveTree = lazy(() => import("./components/InteractiveTree").then(m => ({ default: m.InteractiveTree })));
const RadarDashboard = lazy(() => import("./components/RadarDashboard").then(m => ({ default: m.RadarDashboard })));
import { NodeDetailCard } from "./components/NodeDetailCard";
import { SaveManager } from "./components/SaveManager";
import { LanguageSelector } from "./components/LanguageSelector";

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem("lang") as Language;
    if (saved) return saved;
    const browserLang = navigator.language.slice(0, 2).toLowerCase();
    const supported: Language[] = ['de', 'en', 'es', 'fr', 'id', 'ja', 'ko', 'pl', 'pt', 'ru', 'th', 'tl', 'tr', 'vi', 'zh'];
    return supported.includes(browserLang as Language) ? (browserLang as Language) : "en";
  });

  useEffect(() => {
    localStorage.setItem("lang", lang);
  }, [lang]);

  const [theme, setTheme] = useState<Theme>("dark");
  const [nodeLevels, setNodeLevels] = useState<Record<number, number>>({});
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeTabPhase, setActiveTabPhase] = useState<string>("early");
  const [listSearch, setListSearch] = useState("");
  const [filterCat, setFilterCat] = useState("semua");
  const [activeMainTab, setActiveMainTab] = useState<"guide" | "map">("guide");
  const [rightPanelTab, setRightPanelTab] = useState<"inspector" | "saves">("inspector");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const mapTopRef = useRef<HTMLDivElement>(null);

  const dict = TRANSLATIONS[lang] || TRANSLATIONS['en'];

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Initialize theme from localStorage or default to dark
  useEffect(() => {
    const stored = localStorage.getItem("theme") as Theme | null;
    const initialTheme = stored || "dark";
    setTheme(initialTheme);
  }, []);

  // Update theme class on root HTML element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [theme]);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    
    if (!document.startViewTransition) {
      setTheme(newTheme);
      return;
    }

    document.startViewTransition(() => {
      flushSync(() => {
        setTheme(newTheme);
      });
    });
  };

  // Derived current stats
  const calculateStats = (levelsMap: Record<number, number>) => {
    let chests = 0,
      combat = 0,
      cube = 0,
      exp = 0,
      gold = 0,
      hero = 0,
      offline = 0,
      slots = 0;
    const categoryStats: Record<string, Record<string, number>> = {};
    let totalCost = 0;

    RUNES_DATABASE.forEach((node) => {
      const currentLevel = levelsMap[node.id] || 0;
      if (currentLevel === 0) return;

      if (node.levels) {
        for (let i = 0; i < currentLevel; i++) {
          if (node.levels[i]) totalCost += node.levels[i].cost;
        }
      }

      if (node.category === "Chests") chests++;
      if (node.category === "Combat") combat++;
      if (node.category === "Cube") cube++;
      if (node.category === "EXP") exp++;
      if (node.category === "Gold") gold++;
      if (node.category === "Hero") hero++;
      if (node.category === "Offline") offline++;
      if (node.category === "Slots") slots++;

      if (node.stat) {
        if (!categoryStats[node.category]) {
          categoryStats[node.category] = {};
        }
        categoryStats[node.category][node.stat] =
          (categoryStats[node.category][node.stat] || 0) +
          node.val * currentLevel;
      }
    });

    return {
      chests,
      combat,
      cube,
      exp,
      gold,
      hero,
      offline,
      slots,
      totalCost,
      categoryStats,
    };
  };

  const currentStats = useMemo(() => calculateStats(nodeLevels), [nodeLevels]);

  const maxStats = useMemo(() => {
    const allMaxLevels: Record<number, number> = {};
    RUNES_DATABASE.forEach((r) => (allMaxLevels[r.id] = r.maxLvl));
    return calculateStats(allMaxLevels);
  }, []);

  const accessibleNodes = useMemo(() => {
    const parentMap = new Map<number, number[]>();
    RUNE_EDGES.forEach(([u, v]) => {
      if (!parentMap.has(v)) parentMap.set(v, []);
      parentMap.get(v)!.push(u);
    });

    const accessible = new Set<number>();
    accessible.add(1); // root

    RUNES_DATABASE.forEach((node) => {
      const parents = parentMap.get(node.id) || [];
      // A node is accessible if it has no parents OR all its parents have level > 0
      if (parents.length > 0) {
        const allParentsUnlocked = parents.every(
          (p) => (nodeLevels[p] || 0) > 0,
        );
        if (allParentsUnlocked) {
          accessible.add(node.id);
        }
      }
    });

    return accessible;
  }, [nodeLevels]);

  const incrementLevel = (id: number, max: number) => {
    if (!accessibleNodes.has(id)) return;
    setNodeLevels((prev) => {
      const current = prev[id] || 0;
      if (current >= max) return prev;
      return { ...prev, [id]: current + 1 };
    });
  };

  const decrementLevel = (id: number) => {
    setNodeLevels((prev) => {
      const current = prev[id] || 0;
      if (current <= 0) return prev;
      
      if (current === 1) {
        // Prevent decrement if any child relies on this node and is unlocked
        const hasActiveChild = RUNE_EDGES.some(
          ([u, v]) => u === id && (prev[v] || 0) > 0
        );
        if (hasActiveChild) {
            // Can't decrement to 0 if children are active
            return prev;
        }
      }

      const next = { ...prev, [id]: current - 1 };
      if (next[id] === 0) delete next[id];
      return next;
    });
  };

  const [centerMapTrigger, setCenterMapTrigger] = useState<{
    id: number;
    timestamp: number;
  } | null>(null);

  const resetAll = () => {
    setNodeLevels({});
    setSelectedNodeId(null);
  };

  const getAnalysisTip = (nodeId: number): string | null => {
    switch (nodeId) {
      case 1:
        return "Fundamental: The first rune that connects all main paths.";
      case 21:
        return "Unlocks the 2nd hero slot. Top priority for significant early power boost.";
      case 1021:
        return "Unlocks opening all chests at once. Greatly reduces manual clicks (QoL).";
      case 10:
        return "Increases base flat Gold from stage bosses (+10), crucial in early game.";
      case 25:
        return "Grants a flat +15% Gold multiplier with very cheap investment cost.";
      case 201:
        return "Flat +1 Gold from normal monsters. Highly beneficial for early farming efficiency.";
      case 24:
        return "Unlocks the 3rd hero slot. Prioritize this path ASAP before buying expensive stats.";
      case 27:
        return "Unlocks an additional active skill slot to expand combat capabilities.";
      case 203:
        return "Increases maximum flat Gold drop limit from bosses (+30).";
      case 204:
        return "Additional flat Gold per monster kill for high-speed Mid Game farming.";
      case 2031:
        return "Grants an extra +10% Gold from every gear recycle in the Alchemy Cube.";
      case 405:
      case 409:
        return "Essential % increases for base Damage and Attack Speed, vital for difficult enemies.";
      case 208:
      case 210:
      case 212:
        return "Extra +5% Gold multiplier to offset the increasingly expensive cost of other nodes.";
      case 2131:
        return "Additional Gold income (+10%) from selling or recycling high tier gear.";
      case 1171:
        return "Ultimate goal: Permanent Wave duration reduction (-1 wave limit). The pinnacle of Time-to-Kill efficiency.";
      case 214:
      case 215:
        return "Late-game +5% Gold multiplier, recommended only after completing damage nodes.";
      case 2152:
        return "Highest injection point for flat Boss Gold (+50,000).";
      case 4082:
        return "Not recommended: Move Speed provides little to no utility in static idle combat. Consider saving your gold for nodes with better ROI.";
      default:
        return null;
    }
  };

  const { categorizedNodes, optimalPathIds } = useMemo(() => {
    const path: number[] = [];
    const unlocked = new Set<number>();
    const accessible = new Set<number>([1]);

    const edgeMap = new Map<number, number[]>();
    const parentMap = new Map<number, number[]>();
    RUNE_EDGES.forEach(([u, v]) => {
      if (!edgeMap.has(u)) edgeMap.set(u, []);
      if (!parentMap.has(v)) parentMap.set(v, []);
      edgeMap.get(u)!.push(v);
      parentMap.get(v)!.push(u);
    });

    const getNodeScore = (node: RuneNode) => {
      // Priority 1: Avoid Absolute Trap (Rune of the Gale - 4082)
      if (node.id === 4082) return Infinity;

      // Priority 2: Endgame Masterpiece (Rune of Brevity - 1171)
      if (node.id === 1171) return node.totalCost * 0.1; // 90% priority discount

      let multiplier = 1.0;

      // Jalur ketat menuju formasi 3 (Node 24)
      const path24 = [1, 20, 21, 22, 23, 24];
      // Jalur ketat menuju slot skill 2 (Node 27)
      const path27 = [25, 26, 27];

      // Fase 1: Kejar formasi 3 (Node 24) mati-matian
      if (!unlocked.has(24)) {
        if (path24.includes(node.id)) {
          multiplier *= 0.001; // Super prioritas mutlak
        } else if (node.category === "Offline" || node.category === "Chests") {
          multiplier *= 0.8; // Diskon QoL ringan jika sangat murah
        } else {
          multiplier *= 5.0; // Penalty besar untuk stat Hero/Combat/Gold murni sebelum formasi lengkap
        }
      } 
      // Fase 2: Setelah Formasi 3 tercapai, segera kejar Slot Skill 2 (Node 27)
      else if (!unlocked.has(27)) {
        if (path27.includes(node.id)) {
          multiplier *= 0.005; // Prioritas sangat tinggi
        } else if (node.category === "Gold" || node.category === "Cube") {
          multiplier *= 0.9;
        } else {
          multiplier *= 2.0; // Penalty untuk yang lain
        }
      } 
      // Fase 3: Formasi 3 dan Skill 2 sudah lengkap (Node 24 & 27 terbuka)
      else {
        // Kembalikan ke efisiensi alami: pertimbangkan Gold dan Cube untuk mid-late game
        if (node.category === "Gold" || node.category === "Cube") {
          multiplier *= 0.5; // Sangat diprioritaskan sebagai fondasi stats
        } else if (node.category === "Slots") {
          multiplier *= 0.7; // Inventory tetap penting
        } else if (node.category === "Offline" || node.category === "Chests") {
          multiplier *= 0.8;
        } else {
          multiplier *= 1.2; // Combat dan EXP naik perlahan seiring gold tersedia
        }
      }

      return node.totalCost * multiplier;
    };

    while (accessible.size > 0) {
      let bestScore = Infinity;
      let bestNodeId = -1;

      accessible.forEach((id) => {
        const node = RUNES_DATABASE.find((n) => n.id === id);
        if (!node) return;
        const score = getNodeScore(node);

        if (score <= bestScore) {
          if (score < bestScore) {
            bestScore = score;
            bestNodeId = id;
          } else {
            const currentBest = RUNES_DATABASE.find((n) => n.id === bestNodeId);
            if (currentBest && node.totalCost < currentBest.totalCost) {
              bestNodeId = id;
            }
          }
        }
      });

      if (bestNodeId === -1) break;

      path.push(bestNodeId);
      unlocked.add(bestNodeId);
      accessible.delete(bestNodeId);

      // Hukum Sekuensial Kaku: Node anak hanya terbuka jika SEMUA Node prasyarat terbuka.
      edgeMap.get(bestNodeId)?.forEach((child) => {
        const parents = parentMap.get(child) || [];
        const allParentsUnlocked = parents.every((p) => unlocked.has(p));
        if (allParentsUnlocked && !unlocked.has(child)) {
          accessible.add(child);
        }
      });
    }

    RUNES_DATABASE.forEach((n) => {
      if (!unlocked.has(n.id)) {
        path.push(n.id);
      }
    });

    const getTier = (cost: number) => {
      if (cost <= 15000) return 0;
      if (cost <= 500000) return 1;
      if (cost <= 50000000) return 2;
      return 3;
    };

    const nodeTierMap = new Map<number, number>();
    path.forEach((id) => {
      const n = RUNES_DATABASE.find((x) => x.id === id);
      if (!n) return;
      const ownTier = getTier(n.totalCost);
      const parents = parentMap.get(id) || [];
      const inheritedTier =
        parents.length > 0
          ? Math.max(...parents.map((p) => nodeTierMap.get(p) ?? 0))
          : 0;
      nodeTierMap.set(id, Math.max(ownTier, inheritedTier));
    });

    const earlyIds = new Set(path.filter((id) => nodeTierMap.get(id) === 0));
    const midIds = new Set(path.filter((id) => nodeTierMap.get(id) === 1));
    const lateIds = new Set(path.filter((id) => nodeTierMap.get(id) === 2));
    const endgameIds = new Set(path.filter((id) => nodeTierMap.get(id) === 3));

    const nodes = {
      early: [] as RuneNode[],
      mid: [] as RuneNode[],
      late: [] as RuneNode[],
      endgame: [] as RuneNode[],
    };

    path.forEach((id) => {
      const node = RUNES_DATABASE.find((n) => n.id === id);
      if (node) {
        if (earlyIds.has(id)) nodes.early.push(node);
        else if (midIds.has(id)) nodes.mid.push(node);
        else if (lateIds.has(id)) nodes.late.push(node);
        else nodes.endgame.push(node);
      }
    });

    return { categorizedNodes: nodes, optimalPathIds: path };
  }, []);

  const getCategoryProgress = (catId: string) => {
    const nodes = categorizedNodes[catId as keyof typeof categorizedNodes] || [];
    if (nodes.length === 0) return 0;
    
    let totalLevels = 0;
    let currentLevels = 0;
    
    nodes.forEach(n => {
      totalLevels += n.maxLvl;
      currentLevels += Math.min(nodeLevels[n.id] || 0, n.maxLvl);
    });
    
    return totalLevels > 0 ? Math.floor((currentLevels / totalLevels) * 100) : 0;
  };

  const getFilteredList = (list: RuneNode[]) => {
    return list.filter(
      (node) =>
        node.name.toLowerCase().includes(listSearch.toLowerCase()) ||
        node.desc.toLowerCase().includes(listSearch.toLowerCase()),
    );
  };

  // Phase Definitions
  const phases = [
    {
      id: "phase1",
      icon: Unlock,
      title: dict.phaseMeta[1].title,
      desc: dict.phaseMeta[1].desc,
      apply: () => {
        const next: Record<number, number> = {};
        categorizedNodes.early.forEach((node) => (next[node.id] = node.maxLvl));
        setNodeLevels(next);
      },
    },
    {
      id: "phase2",
      icon: Coins,
      title: dict.phaseMeta[2].title,
      desc: dict.phaseMeta[2].desc,
      apply: () => {
        const next: Record<number, number> = {};
        categorizedNodes.early.forEach((node) => (next[node.id] = node.maxLvl));
        categorizedNodes.mid.forEach((node) => (next[node.id] = node.maxLvl));
        setNodeLevels(next);
      },
    },
    {
      id: "phase3",
      icon: Swords,
      title: dict.phaseMeta[3].title,
      desc: dict.phaseMeta[3].desc,
      apply: () => {
        const next: Record<number, number> = {};
        categorizedNodes.early.forEach((node) => (next[node.id] = node.maxLvl));
        categorizedNodes.mid.forEach((node) => (next[node.id] = node.maxLvl));
        categorizedNodes.late.forEach((node) => (next[node.id] = node.maxLvl));
        setNodeLevels(next);
      },
    },
    {
      id: "phase4",
      icon: Crown,
      title: dict.phaseMeta[4].title,
      desc: dict.phaseMeta[4].desc,
      apply: () => {
        const next: Record<number, number> = {};
        RUNES_DATABASE.forEach((r) => (next[r.id] = r.maxLvl));
        setNodeLevels(next);
      },
    },
  ];

  const selectedNode = RUNES_DATABASE.find((n) => n.id === selectedNodeId);

  return (
    <div className="min-h-screen bg-[#FDFDFC] text-stone-900 dark:bg-stone-900 dark:text-stone-100 transition-colors duration-300 font-sans selection:bg-amber-500/30 selection:text-white dark:selection:bg-amber-400/30 dark:selection:text-stone-900">
      <header className="border-b border-stone-200 dark:border-stone-700 bg-white/80 dark:bg-stone-800/80 backdrop-blur-md sticky top-0 z-40 transition-colors">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 group cursor-pointer" onClick={() => { setActiveMainTab("guide"); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 dark:from-amber-400 dark:to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20 dark:shadow-amber-400/20 group-hover:scale-105 transition-transform duration-200">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-wide text-amber-600 dark:text-amber-400 uppercase">
                TBH Tracker
              </span>
              <p className="text-[10px] text-stone-500 dark:text-amber-400/70 font-medium -mt-1 tracking-[0.2em] uppercase">
                Rune Optimizer
              </p>
            </div>
          </div>
          
          {/* Navigation Tabs */}
          <div className="hidden sm:flex absolute left-1/2 -translate-x-1/2 space-x-1 bg-stone-100 dark:bg-stone-800 p-1 rounded-full border border-stone-200 dark:border-stone-700 shadow-sm">
             <button
                onClick={() => setActiveMainTab("guide")}
                className={cn(
                  "px-6 py-2 text-[10px] font-extrabold uppercase tracking-widest rounded-full transition-all",
                  activeMainTab === "guide"
                    ? "bg-white text-amber-700 dark:bg-stone-900 dark:text-amber-400 shadow-sm"
                    : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
                )}
             >
                {dict.progressionGuideTab || "Progression Guide"}
             </button>
             <button
                onClick={() => setActiveMainTab("map")}
                className={cn(
                  "px-6 py-2 text-[10px] font-extrabold uppercase tracking-widest rounded-full transition-all",
                  activeMainTab === "map"
                    ? "bg-white text-amber-700 dark:bg-stone-900 dark:text-amber-400 shadow-sm"
                    : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
                )}
             >
                {dict.runeMapTab || "Rune Map"}
             </button>
          </div>

          <div className="flex items-center space-x-3">
            <LanguageSelector currentLang={lang} onLanguageChange={setLang} />
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-500 dark:text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Tabs */}
      <div className="sm:hidden bg-white/80 dark:bg-stone-800/80 backdrop-blur-md border-b border-stone-200 dark:border-stone-700 sticky top-16 z-30 transition-colors py-3 px-4 shadow-sm">
        <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-full border border-stone-200 dark:border-stone-700 shadow-sm w-full relative">
             <div 
               className="absolute top-1 bottom-1 bg-white dark:bg-stone-900 ring-1 ring-stone-200 dark:ring-stone-600 shadow-sm rounded-full transition-all duration-300"
               style={{
                 width: "calc(50% - 4px)",
                 left: activeMainTab === "guide" ? "4px" : "calc(50%)"
               }}
             />
             <button
                onClick={() => setActiveMainTab("guide")}
                className={cn(
                  "flex-1 px-2 py-2 text-[10px] font-extrabold uppercase tracking-widest rounded-full transition-all text-center relative z-10",
                  activeMainTab === "guide"
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
                )}
             >
                {dict.progressionTab || "Progression"}
             </button>
             <button
                onClick={() => setActiveMainTab("map")}
                className={cn(
                  "flex-1 px-2 py-2 text-[10px] font-extrabold uppercase tracking-widest rounded-full transition-all text-center relative z-10",
                  activeMainTab === "map"
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
                )}
             >
                {dict.runeMapTab || "Rune Map"}
             </button>
        </div>
      </div>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start fade-in">
        {/* Progression Guide (Hero Section, full width when guide tab is active) */}
        {activeMainTab === "guide" && (
          <div className="lg:col-span-3 space-y-12 fade-in">
             {/* Hero Title Section */}
             <div className="text-center max-w-4xl mx-auto space-y-6 pt-12">
                 <h1 className="text-3xl sm:text-5xl font-black text-stone-800 dark:text-stone-100 tracking-tight" dangerouslySetInnerHTML={{ __html: dict.landingTitle }} />
                 <p className="text-sm sm:text-base text-stone-500 dark:text-stone-400 leading-relaxed font-mono max-w-3xl mx-auto" dangerouslySetInnerHTML={{ __html: dict.landingSubtitle }} />
             </div>

             {/* Web Explained & ROI Highlight */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
               <div className="bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/20 rounded-2xl p-8 hover:shadow-xl dark:shadow-amber-500/10 transition-shadow">
                 <h3 className="text-amber-600 dark:text-amber-400 font-extrabold text-lg tracking-wide mb-4 flex items-center">
                   <TrendingUp className="w-5 h-5 mr-3" />
                   {dict.heroFeature1Title || "Sequential ROI Optimization"}
                 </h3>
                 <p className="text-xs text-amber-700/80 dark:text-amber-400/80 leading-relaxed font-mono">
                   {dict.heroFeature1Desc || "Task Bar Hero runes must be unlocked linearly. This utility focuses purely on Cost-vs-Output efficiency, categorizing the massive 197-node network into four distinct impact phases, keeping you from dumping millions of gold into low-return nodes."}
                 </p>
               </div>
               <div className="bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700 rounded-2xl p-8 hover:shadow-xl transition-shadow">
                 <h3 className="text-stone-800 dark:text-stone-100 font-extrabold text-lg tracking-wide mb-4 flex items-center">
                   <Activity className="w-5 h-5 mr-3 text-amber-500" />
                   {dict.heroFeature2Title || "Real-time Mechanics"}
                 </h3>
                 <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed font-mono">
                   {dict.heroFeature2Desc || "Click 'Apply to Map' on any phase below to instantly compile real-time stat thresholds across all 8 standard attribute classes. Observe the exact required gold for each milestone before executing in-game."}
                 </p>
               </div>
             </div>

             <div className="max-w-4xl mx-auto bg-stone-100/50 dark:bg-stone-800/30 border border-stone-200 dark:border-stone-700 rounded-xl p-4 text-center mt-6">
                <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">
                  ⚠️ <strong>Disclaimer:</strong> {dict.landingNotice || "This website is meant to be a helpful reference and may not represent a 100% mathematically perfect path. It serves to provide a complete map of the rune nodes and their total costs, so you can visualize the best path and plan several steps ahead. By seeing what's coming, you can make better decisions on how to spend your gold efficiently."}
                </p>
             </div>

             {/* Phases Grid */}
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto pt-6">
                {phases.map((phase, idx) => {
                  const Icon = phase.icon;
                  return (
                    <div
                      key={phase.id}
                      className="relative bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-md hover:shadow-xl rounded-2xl p-6 flex flex-col hover:border-amber-400 dark:hover:border-amber-500/60 transition-all transform hover:-translate-y-1"
                    >
                      <div className="absolute top-0 left-0 w-full h-1 bg-amber-500/20 rounded-t-2xl group-hover:bg-amber-400 transition-colors" />
                      <div className="flex justify-between items-center mb-4 mt-2">
                        <span className="text-3xl font-black text-stone-200 dark:text-stone-700 select-none">0{idx + 1}</span>
                        <div className="p-2 bg-stone-100 dark:bg-stone-700/50 rounded-lg">
                           <Icon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        </div>
                      </div>
                    <h4 className="text-sm font-extrabold text-stone-800 dark:text-stone-100 uppercase tracking-widest mb-3 line-clamp-2">
                       {phase.title}
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed font-mono mb-6 flex-grow">
                      {phase.desc}
                    </p>
                      <button
                        onClick={() => {
                          phase.apply();
                          setActiveMainTab("map");
                          setTimeout(() => {
                            mapTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }, 100);
                        }}
                        className="w-full py-3 bg-stone-900 dark:bg-stone-100 hover:bg-amber-600 dark:hover:bg-amber-500 text-white dark:text-stone-900 text-xs font-bold rounded-xl flex items-center justify-center uppercase tracking-widest transition-all shadow-lg hover:shadow-amber-500/30"
                      >
                      <span className="mr-2">{dict.applyToMap}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Map Display & Right Column (only active on map tab) */}
        {activeMainTab === "map" && (
          <>
            <div className="lg:col-span-2 space-y-6 fade-in" ref={mapTopRef}>
              <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-sm rounded-lg p-6 transition-colors">
            {/* Map Controls */}
            <div className="flex flex-col mb-6 space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-stone-100 dark:border-stone-700/50 pb-4">
                <div className="flex items-center space-x-2">
                  <Compass className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-stone-800 dark:text-stone-100">
                    {dict.mapTitle}
                  </h3>
                </div>

                <div className="flex items-center space-x-6">
                  {/* Zoom Controls */}
                  <div className="flex items-center space-x-2 bg-stone-100 dark:bg-stone-900/50 rounded-full px-2 py-1">
                    <button
                      onClick={() =>
                        setZoomScale((s) => Math.max(0.25, s - 0.1))
                      }
                      className="w-6 h-6 rounded-full flex items-center justify-center text-stone-500 dark:text-stone-400 hover:bg-white dark:hover:bg-stone-700 transition-colors bg-white dark:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      disabled={zoomScale <= 0.25}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-[10px] font-mono font-bold w-12 text-center text-stone-600 dark:text-stone-300">
                      {Math.round(zoomScale * 100)}%
                    </span>
                    <button
                      onClick={() =>
                        setZoomScale((s) => Math.min(2.0, s + 0.1))
                      }
                      className="w-6 h-6 rounded-full flex items-center justify-center text-stone-500 dark:text-stone-400 hover:bg-white dark:hover:bg-stone-700 transition-colors bg-white dark:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      disabled={zoomScale >= 2.0}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Category Filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-[10px] uppercase font-bold tracking-widest text-stone-500 dark:text-stone-400 mr-2">
                  {dict.labelFilter}
                </span>
                {["Chests", "Combat", "Cube", "EXP", "Gold", "Hero", "Offline", "Slots"].map((cat) => {
                  let catColor = "border-stone-200 text-stone-500 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800";
                  let activeCatColor = "bg-stone-500 text-white border-stone-500 dark:bg-stone-500 dark:text-stone-100 dark:border-stone-500";
                  
                  if (cat === "Hero") {
                    catColor = "border-[#ef4444]/30 text-[#ef4444] hover:bg-[#ef4444]/10 dark:text-[#fca5a5] dark:hover:bg-[#ef4444]/20";
                    activeCatColor = "bg-[#ef4444] text-white border-[#ef4444] dark:bg-[#ef4444] dark:text-stone-900";
                  } else if (cat === "Slots") {
                    catColor = "border-[#4ade80]/30 text-[#22c55e] hover:bg-[#4ade80]/10 dark:text-[#86efac] dark:hover:bg-[#4ade80]/20";
                    activeCatColor = "bg-[#22c55e] text-white border-[#22c55e] dark:bg-[#4ade80] dark:text-stone-900";
                  } else if (cat === "Gold") {
                    catColor = "border-amber-500/30 text-amber-600 hover:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20";
                    activeCatColor = "bg-amber-500 text-white border-amber-500 dark:bg-amber-400 dark:text-stone-900";
                  } else if (cat === "Cube") {
                    catColor = "border-[#818cf8]/30 text-[#6366f1] hover:bg-[#818cf8]/10 dark:text-[#a5b4fc] dark:hover:bg-[#818cf8]/20";
                    activeCatColor = "bg-[#6366f1] text-white border-[#6366f1] dark:bg-[#818cf8] dark:text-stone-900";
                  } else if (cat === "EXP") {
                    catColor = "border-[#38bdf8]/30 text-[#0284c7] hover:bg-[#38bdf8]/10 dark:text-[#7dd3fc] dark:hover:bg-[#38bdf8]/20";
                    activeCatColor = "bg-[#0284c7] text-white border-[#0284c7] dark:bg-[#38bdf8] dark:text-stone-900";
                  } else if (cat === "Offline") {
                    catColor = "border-[#22d3ee]/30 text-[#0891b2] hover:bg-[#22d3ee]/10 dark:text-[#67e8f9] dark:hover:bg-[#22d3ee]/20";
                    activeCatColor = "bg-[#0891b2] text-white border-[#0891b2] dark:bg-[#22d3ee] dark:text-stone-900";
                  } else if (cat === "Chests") {
                    catColor = "border-[#a855f7]/30 text-[#9333ea] hover:bg-[#a855f7]/10 dark:text-[#c084fc] dark:hover:bg-[#a855f7]/20";
                    activeCatColor = "bg-[#9333ea] text-white border-[#9333ea] dark:bg-[#a855f7] dark:text-stone-900";
                  } else if (cat === "Combat") {
                    catColor = "border-[#f97316]/30 text-[#ea580c] hover:bg-[#f97316]/10 dark:text-[#fdba74] dark:hover:bg-[#f97316]/20";
                    activeCatColor = "bg-[#ea580c] text-white border-[#ea580c] dark:bg-[#f97316] dark:text-stone-900";
                  }

                  return (
                  <button
                    key={cat}
                    onClick={() =>
                      setActiveCategory((prev) => (prev === cat ? null : cat))
                    }
                    className={cn(
                      "px-2.5 py-1 text-[10px] uppercase font-bold tracking-widest rounded transition-all border",
                      activeCategory === cat ? activeCatColor : catColor
                    )}
                  >
                    {cat}
                  </button>
                )})}
                {activeCategory && (
                  <button
                    onClick={() => setActiveCategory(null)}
                    className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-[0.2em] rounded-full text-stone-500 bg-stone-100 hover:bg-stone-200 dark:text-stone-400 dark:bg-stone-700 dark:hover:bg-stone-600 dark:hover:text-white transition-all ml-auto"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>

            {/* Tree Container */}
            <div
              className="w-full bg-[#f8f8f8] dark:bg-stone-900 rounded border border-stone-200 dark:border-stone-700 overflow-hidden relative"
              style={{ height: "600px" }}
            >
              <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold uppercase tracking-widest text-stone-500 animate-pulse">Loading Map...</div>}>
                <InteractiveTree
                  nodeLevels={nodeLevels}
                  accessibleNodes={accessibleNodes}
                  selectedNodeId={selectedNodeId}
                  activeCategory={activeCategory}
                  onSelect={setSelectedNodeId}
                  centerMapTrigger={centerMapTrigger}
                  zoomScale={zoomScale}
                  onZoomChange={setZoomScale}
                  isDark={theme === "dark"}
                />
              </Suspense>
            </div>

            <div className="mt-4 flex justify-between items-center">
              <span className="text-[10px] uppercase font-bold tracking-widest text-stone-500 dark:text-stone-400">
                {dict.nodesUnlocked}: {Object.keys(nodeLevels).length} / 197
              </span>
              <button
                onClick={resetAll}
                className="px-4 py-1.5 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-bold rounded transition-all uppercase tracking-widest"
              >
                {dict.resetBtn}
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-sm rounded-lg p-6 transition-colors mt-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 border-b border-stone-100 dark:border-stone-700/50 pb-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-stone-800 dark:text-stone-100">
                {dict.nodeListDetails}
              </h3>
              <div className="relative w-full sm:w-64">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Search className="w-3 h-3" />
                </span>
                <input
                  type="text"
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  placeholder={dict.searchNode}
                  className="w-full bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded px-8 py-1.5 text-[10px] text-stone-800 dark:text-white placeholder-stone-400 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400 font-mono tracking-widest uppercase transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-stone-100 dark:border-stone-700/50 pb-4 mb-4">
              {[
                { id: "early", label: dict.phaseMeta[1].range },
                { id: "mid", label: dict.phaseMeta[2].range },
                { id: "late", label: dict.phaseMeta[3].range },
                { id: "endgame", label: dict.phaseMeta[4].range },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTabPhase(tab.id)}
                  className={cn(
                    "px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] rounded-md transition-all whitespace-nowrap flex items-center gap-2",
                    activeTabPhase === tab.id
                      ? "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
                      : "text-stone-500 hover:bg-stone-50 dark:text-stone-400 dark:hover:bg-stone-700/50",
                  )}
                >
                  <span>{tab.label}</span>
                  <span className={cn(
                    "px-1.5 py-0.5 rounded font-mono text-[9px]",
                    activeTabPhase === tab.id
                      ? "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300"
                      : "bg-stone-100 dark:bg-stone-800 text-stone-400 dark:text-stone-500"
                  )}>
                    {getCategoryProgress(tab.id)}%
                  </span>
                </button>
              ))}
            </div>

            <div className="divide-y divide-stone-100 dark:divide-stone-700/50 h-[400px] overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar">
              {getFilteredList(
                categorizedNodes[
                  activeTabPhase as keyof typeof categorizedNodes
                ] || [],
              ).length === 0 ? (
                <div className="text-center py-8 text-[10px] text-stone-500 dark:text-stone-400 uppercase tracking-widest font-mono">
                  {dict.nodeNotFound}
                </div>
              ) : (
                getFilteredList(
                  categorizedNodes[
                    activeTabPhase as keyof typeof categorizedNodes
                  ] || [],
                ).map((node) => {
                  const currentLevel = nodeLevels[node.id] || 0;
                  const isMaxed = currentLevel >= node.maxLvl;
                  let badgeColor =
                    "bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-700 dark:text-stone-400 dark:border-stone-600";

                  if (node.category === "Hero")
                    badgeColor =
                      "bg-[#ef4444]/10 text-[#ef4444] border-[#ef4444]/20 dark:bg-[#ef4444]/20 dark:text-[#fca5a5] dark:border-[#ef4444]/30";
                  else if (node.category === "Slots")
                    badgeColor =
                      "bg-[#4ade80]/10 text-[#22c55e] border-[#4ade80]/20 dark:bg-[#4ade80]/20 dark:text-[#86efac] dark:border-[#4ade80]/30";
                  else if (node.category === "Gold")
                    badgeColor =
                      "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30";
                  else if (node.category === "Cube")
                    badgeColor =
                      "bg-[#818cf8]/10 text-[#6366f1] border-[#818cf8]/20 dark:bg-[#818cf8]/20 dark:text-[#a5b4fc] dark:border-[#818cf8]/30";
                  else if (node.category === "EXP")
                    badgeColor =
                      "bg-[#38bdf8]/10 text-[#0284c7] border-[#38bdf8]/20 dark:bg-[#38bdf8]/20 dark:text-[#7dd3fc] dark:border-[#38bdf8]/30";
                  else if (node.category === "Offline")
                    badgeColor =
                      "bg-[#22d3ee]/10 text-[#0891b2] border-[#22d3ee]/20 dark:bg-[#22d3ee]/20 dark:text-[#67e8f9] dark:border-[#22d3ee]/30";
                  else if (node.category === "Chests")
                    badgeColor =
                      "bg-[#a855f7]/10 text-[#9333ea] border-[#a855f7]/20 dark:bg-[#a855f7]/20 dark:text-[#c084fc] dark:border-[#a855f7]/30";
                  else if (node.category === "Combat")
                    badgeColor =
                      "bg-[#f97316]/10 text-[#ea580c] border-[#f97316]/20 dark:bg-[#f97316]/20 dark:text-[#fdba74] dark:border-[#f97316]/30";

                  const tip = getAnalysisTip(node.id);

                  return (
                    <div
                      key={node.id}
                      onClick={() => {
                        setSelectedNodeId(node.id);
                        setCenterMapTrigger({
                          id: node.id,
                          timestamp: Date.now(),
                        });
                      }}
                      className={cn(
                        "py-3 flex items-center justify-between transition-all cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-700/50 px-2 rounded-lg",
                        selectedNodeId === node.id &&
                          "bg-amber-100 dark:bg-stone-700/80 ring-1 ring-amber-500/30",
                      )}
                    >
                      <div className="flex-1 min-w-0 pr-4">
                        <div className="flex items-center flex-wrap gap-2 mb-1">
                          <span className="text-[9px] font-mono font-bold text-amber-500 dark:text-amber-400">
                            #{String(RUNE_NUMBERING[node.id]).padStart(3, "0")}
                          </span>
                          <span className="font-bold text-xs text-stone-800 dark:text-white uppercase tracking-widest truncate">
                            {node.name}
                          </span>
                          {tip && (
                            <Lightbulb className="w-3 h-3 text-amber-500 shrink-0" />
                          )}
                          <span
                            className={cn(
                              "text-[9px] border px-1.5 py-0.5 rounded font-bold uppercase tracking-[0.2em]",
                              badgeColor,
                            )}
                          >
                            {node.category}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <p className="text-[10px] text-stone-500 dark:text-stone-400 font-mono truncate">
                            {node.desc}
                          </p>
                          <span className="text-[9px] font-mono whitespace-nowrap text-amber-600 dark:text-amber-400 font-bold bg-amber-500/10 px-1 py-0.5 rounded">
                            {node.totalCost.toLocaleString()} G
                          </span>
                        </div>
                      </div>
                      <div
                        className="flex items-center space-x-1 shrink-0"
                        onClick={(e) => {
                          // Prevent selecting node when interacting with buttons.
                        }}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            decrementLevel(node.id);
                          }}
                          className="p-1 rounded bg-stone-200/50 hover:bg-stone-300 dark:bg-stone-700 dark:hover:bg-stone-600 text-stone-600 dark:text-stone-300 disabled:opacity-30 transition-colors"
                          disabled={currentLevel === 0}
                        >
                          <Minus className="w-3 h-3" />
                        </button>

                        <span className="text-[10px] w-14 font-mono font-bold text-stone-500 dark:text-stone-400 text-center">
                          Lv.
                          <span
                            className={cn(
                              "text-stone-800 dark:text-stone-100 ml-1",
                              isMaxed && "text-emerald-500",
                            )}
                          >
                            {currentLevel}
                          </span>
                          <span className="opacity-50">/{node.maxLvl}</span>
                        </span>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            incrementLevel(node.id, node.maxLvl);
                          }}
                          className="p-1 rounded bg-amber-100/50 hover:bg-amber-200 dark:bg-amber-500/20 dark:hover:bg-amber-500/40 text-amber-600 dark:text-amber-400 disabled:opacity-30 transition-colors"
                          disabled={isMaxed || !accessibleNodes.has(node.id)}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Stats & Detail Card */}
        <div className="space-y-6 fade-in">
              <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-sm rounded-lg p-1.5 flex mb-2">
            <button
              onClick={() => setRightPanelTab("inspector")}
              className={cn(
                "flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded transition-all",
                rightPanelTab === "inspector"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400 shadow-sm ring-1 ring-amber-500/20"
                  : "text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800/50"
              )}
            >
              {dict.infoTab}
            </button>
            <button
              onClick={() => setRightPanelTab("saves")}
              className={cn(
                "flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded transition-all",
                rightPanelTab === "saves"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400 shadow-sm ring-1 ring-amber-500/20"
                  : "text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800/50"
              )}
            >
              {dict.savesTab}
            </button>
          </div>

          <div className={cn("space-y-6 fade-in", rightPanelTab !== "inspector" && "hidden")}>
            <NodeDetailCard
              node={selectedNode}
              currentLevel={selectedNode ? nodeLevels[selectedNode.id] || 0 : 0}
              isAccessible={
                selectedNode ? accessibleNodes.has(selectedNode.id) : false
              }
              onIncrement={() =>
                selectedNode &&
                incrementLevel(selectedNode.id, selectedNode.maxLvl)
              }
              onDecrement={() => selectedNode && decrementLevel(selectedNode.id)}
              isDark={theme === "dark"}
              lang={lang}
              analysisTip={selectedNode ? getAnalysisTip(selectedNode.id) : null}
              dict={dict}
            />

            <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-sm rounded-lg p-6 transition-colors">
              <div className="flex items-center space-x-2.5 mb-5 border-b border-stone-100 dark:border-stone-700/50 pb-4">
                <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.3em] text-stone-800 dark:text-stone-300">
                  {dict.sidebarStatsTitle}
                </h3>
              </div>

              <div className="mb-6 bg-stone-50 dark:bg-stone-900 border border-amber-200/50 dark:border-amber-500/20 rounded-md p-4 group cursor-default transition-all hover:border-amber-400/50">
                <div className="text-center mb-3">
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-500/80 uppercase tracking-[0.2em] block mb-1 hover:text-amber-500 transition-colors">
                    {dict.totalUpgradeCost}
                  </span>
                  <span className="text-xl font-extrabold font-mono text-amber-600 dark:text-amber-400 tracking-tight group-hover:text-amber-300 transition-colors">
                    {currentStats.totalCost.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400 block mt-0.5">
                    / {maxStats.totalCost.toLocaleString()} G
                  </span>
                </div>
                
                <div className="relative pt-1 max-w-xs mx-auto">
                  <div className="flex mb-2 items-center justify-between">
                    <div>
                      <span className="text-[8px] font-semibold inline-block py-0.5 px-2 uppercase rounded-full text-amber-600 bg-amber-100 dark:text-amber-300 dark:bg-amber-500/20 tracking-wider">
                        {dict.progressionLimit || "Progression Limit"}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] font-semibold inline-block text-amber-600 dark:text-amber-400 font-mono">
                        {maxStats.totalCost > 0 ? ((currentStats.totalCost / maxStats.totalCost) * 100).toFixed(2) : 0}%
                      </span>
                    </div>
                  </div>
                  <div className="overflow-hidden h-2 mb-1 text-xs flex rounded-full bg-stone-200 dark:bg-stone-800 border border-stone-300 dark:border-stone-700/50">
                    <div 
                      style={{ width: `${maxStats.totalCost > 0 ? (currentStats.totalCost / maxStats.totalCost) * 100 : 0}%` }} 
                      className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-gradient-to-r from-amber-400 to-amber-600 dark:from-amber-600 dark:to-amber-400 transition-all duration-700 ease-out"
                    ></div>
                  </div>
                </div>
              </div>

              <div className="mb-6 -mx-4 sm:mx-0">
                <Suspense fallback={<div className="w-full h-48 sm:h-56 flex items-center justify-center text-[10px] font-bold uppercase tracking-widest text-stone-500 animate-pulse">Loading Radar...</div>}>
                  <RadarDashboard
                    currentStats={currentStats}
                    maxStats={maxStats}
                    isDark={theme === "dark"}
                    dict={dict}
                  />
                </Suspense>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-500 uppercase tracking-widest block">
                    {dict.unlockedStatistics || "Unlocked Statistics"}
                  </span>
                  <div className="bg-stone-50 dark:bg-stone-900 rounded-md p-4 border border-stone-200 dark:border-stone-700/50 space-y-4 text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 font-mono flex flex-col max-h-[300px] overflow-y-auto w-full custom-scrollbar">
                    {Object.keys(currentStats.categoryStats).length === 0 ? (
                      <div className="text-center opacity-50 pt-2 italic">
                        {dict.upgradeRunesToCalculate || "Upgrade runes to calculate progress."}
                      </div>
                    ) : (
                      Object.entries(currentStats.categoryStats)
                        .sort(([catA], [catB]) => catA.localeCompare(catB))
                        .map(([category, stats]) => (
                          <div key={category} className="space-y-1.5 w-full">
                            <h4 className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400 border-b border-stone-200 dark:border-stone-700 pb-1 mb-2">
                              {dict[`cat${category}`] || category}
                            </h4>
                            {Object.entries(stats)
                              .sort((a, b) => a[0].localeCompare(b[0]))
                              .map(([statName, val]) => {
                              const readableStat = statName
                                .replace(/([A-Z])/g, " $1")
                                .trim();
                              const sampleNode = RUNES_DATABASE.find(
                                (n) => n.stat === statName,
                              );
                              const isPercent =
                                sampleNode?.desc.includes("%") ||
                                sampleNode?.levels?.[0]?.value?.includes("%") ||
                                false;
                              return (
                                <div
                                  key={statName}
                                  className="flex justify-between border-l-2 border-transparent hover:border-amber-200 dark:hover:border-amber-500/20 pl-2 transition-all w-full pr-1 gap-2"
                                >
                                  <span className="truncate pr-2 font-sans font-medium">
                                    {readableStat}
                                  </span>
                                  <span className="font-bold text-stone-800 dark:text-stone-100 shrink-0">
                                    +
                                    {val >= 1000
                                      ? (val / 1000).toFixed(1) + "k"
                                      : val.toLocaleString()}
                                    {isPercent ? "%" : ""}
                                  </span>
                                </div>
                              );
                            })}
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </div>
          </div>

          <div className={cn("space-y-6 fade-in", rightPanelTab !== "saves" && "hidden")}>
            <SaveManager
              currentNodeLevels={nodeLevels}
              lang={lang}
              onLoad={(levels) => {
                setNodeLevels(levels);
                setRightPanelTab("inspector");
                setSelectedNodeId(null);
              }}
            />
          </div>
        </div>
          </>
        )}
      </main>

      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed bottom-6 right-6 p-3 bg-amber-500 hover:bg-amber-400 text-white dark:bg-amber-600 dark:hover:bg-amber-500 rounded-xl shadow-lg hover:shadow-xl hover:shadow-amber-500/20 transition-all z-50 group"
          >
            <ChevronUp className="w-6 h-6 group-hover:-translate-y-0.5 transition-transform" />
          </motion.button>
        )}
      </AnimatePresence>

      <footer className="border-t border-stone-200 dark:border-stone-700 bg-[#FDFDFC] dark:bg-stone-900 py-8 px-4 text-center text-stone-500 dark:text-stone-400 text-[10px]">
        <div className="max-w-4xl mx-auto flex flex-col items-center justify-center space-y-2 opacity-70 uppercase tracking-[0.1em] font-mono leading-relaxed">
          <p>
            Unofficial Fan-made rune optimizer · Map layouts referenced from{" "}
            <a href="https://www.taskbarherowiki.com" target="_blank" rel="noopener noreferrer" className="text-stone-700 dark:text-stone-300 font-bold hover:text-amber-500 dark:hover:text-amber-400 transition-colors">Task Bar Hero Wiki</a>
          </p>
          <p>
            Game content ©{" "}
            <a href="https://www.nugemstudio.com" target="_blank" rel="noopener noreferrer" className="text-stone-700 dark:text-stone-300 font-bold hover:text-amber-500 dark:hover:text-amber-400 transition-colors">Nugem Studio</a>
            {" & "}
            <a href="https://tesseract.studio" target="_blank" rel="noopener noreferrer" className="text-stone-700 dark:text-stone-300 font-bold hover:text-amber-500 dark:hover:text-amber-400 transition-colors">Tesseract Studio</a>
            {" · Not affiliated with the developers"}
          </p>
        </div>
      </footer>
    </div>
  );
}
