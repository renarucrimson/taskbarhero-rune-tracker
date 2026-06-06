import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from "recharts";
import { useMemo } from "react";

interface RadarDashboardProps {
  currentStats: {
    chests: number;
    combat: number;
    cube: number;
    exp: number;
    gold: number;
    hero: number;
    offline: number;
    slots: number;
  };
  maxStats: {
    chests: number;
    combat: number;
    cube: number;
    exp: number;
    gold: number;
    hero: number;
    offline: number;
    slots: number;
  };
  isDark: boolean;
  dict: any;
}

export function RadarDashboard({ currentStats, maxStats, isDark, dict }: RadarDashboardProps) {
  const data = useMemo(() => {
    // Normalizing values to 100% max for radar chart aesthetic scaling
    return [
      {
        subject: dict.catChests,
        A: maxStats.chests > 0 ? (currentStats.chests / maxStats.chests) * 100 : 0,
        max: 100,
      },
      {
        subject: dict.catCombat,
        A: maxStats.combat > 0 ? (currentStats.combat / maxStats.combat) * 100 : 0,
        max: 100,
      },
      {
        subject: dict.catCube,
        A: maxStats.cube > 0 ? (currentStats.cube / maxStats.cube) * 100 : 0,
        max: 100,
      },
      {
        subject: dict.catExp,
        A: maxStats.exp > 0 ? (currentStats.exp / maxStats.exp) * 100 : 0,
        max: 100,
      },
      {
        subject: dict.catGold,
        A: maxStats.gold > 0 ? (currentStats.gold / maxStats.gold) * 100 : 0,
        max: 100,
      },
      {
        subject: dict.catHero,
        A: maxStats.hero > 0 ? (currentStats.hero / maxStats.hero) * 100 : 0,
        max: 100,
      },
      {
        subject: dict.catOffline,
        A: maxStats.offline > 0 ? (currentStats.offline / maxStats.offline) * 100 : 0,
        max: 100,
      },
      {
        subject: dict.catSlots,
        A: maxStats.slots > 0 ? (currentStats.slots / maxStats.slots) * 100 : 0,
        max: 100,
      }
    ];
  }, [currentStats, maxStats]);

  const strokeColor = isDark ? "#f59e0b" : "#d97706"; // Amber matched to theme
  const fillColor = isDark ? "#fbbf24" : "#fcd34d";
  const gridColor = isDark ? "rgba(255,255,255,0.1)" : "#e2e8f0";
  const textColor = isDark ? "rgba(255,255,255,0.5)" : "#57534e";

  return (
    <div className="flex flex-col w-full">
      <div className="w-full flex justify-center items-center h-48 sm:h-56">
      <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke={gridColor} />
          <PolarAngleAxis 
            dataKey="subject" 
            tick={{ fill: textColor, fontSize: 11, fontWeight: 700, fontFamily: "JetBrains Mono" }} 
          />
          <PolarRadiusAxis 
            angle={30} 
            domain={[0, 100]} 
            tick={false} 
            axisLine={false} 
          />
          <Radar
            name={dict.maxPotential}
            dataKey="max"
            stroke={isDark ? "rgba(255, 255, 255, 0.2)" : "rgba(0, 0, 0, 0.1)"}
            fill={isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)"}
            fillOpacity={1}
            isAnimationActive={false}
          />
          <Radar
            name={dict.currentStats}
            dataKey="A"
            stroke={strokeColor}
            fill={fillColor}
            fillOpacity={0.6}
            animationBegin={100}
            animationDuration={800}
            animationEasing="ease-out"
          />
          <Tooltip 
            formatter={(value: number) => [`${Math.round(value)}%`, dict.progressionTab || "Progression"]}
            contentStyle={{
              backgroundColor: isDark ? "#1c1917" : "#fff",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "#e7e5e4"}`,
              borderRadius: "0.5rem",
              fontSize: "0.75rem",
              color: isDark ? "#ffffff" : "#1c1917",
              fontFamily: "JetBrains Mono",
              fontWeight: 500
            }}
            itemStyle={{ color: isDark ? "#fbbf24" : strokeColor, fontWeight: 700 }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
    
    <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 px-2">
      {data.map((item) => (
        <div key={item.subject} className="flex flex-col gap-1">
          <div className="flex justify-between items-center">
            <span className="text-[9px] uppercase tracking-widest font-bold text-stone-500 dark:text-stone-400">
              {item.subject}
            </span>
            <span className="text-[10px] font-mono text-stone-800 dark:text-stone-200">
              {Math.round(item.A)}%
            </span>
          </div>
          <div className="w-full bg-stone-100 dark:bg-stone-800 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-amber-500 h-1.5 rounded-full transition-all duration-700 ease-out" 
              style={{ width: `${item.A}%` }}
            />
          </div>
        </div>
      ))}
    </div>
    </div>
  );
}
