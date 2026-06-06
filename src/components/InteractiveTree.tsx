import React, { useState, useRef, useEffect, useCallback, memo } from "react";
import { cn } from "../lib/utils";
import { RUNE_EDGES, RUNES_DATABASE, RUNE_NUMBERING } from "../lib/data";

interface InteractiveTreeProps {
  nodeLevels: Record<number, number>;
  accessibleNodes: Set<number>;
  selectedNodeId: number | null;
  activeCategory?: string | null;
  onSelect: (id: number) => void;
  centerMapTrigger?: { id: number; timestamp: number } | null;
  zoomScale: number;
  onZoomChange: React.Dispatch<React.SetStateAction<number>>;
  isDark: boolean;
}

const getCategoryColor = (category: string) => {
  const colors: Record<string, string> = {
    Chests: "#a855f7",
    Combat: "#f97316",
    Cube: "#818cf8",
    EXP: "#38bdf8",
    Gold: "#f5c518",
    Hero: "#ef4444",
    Offline: "#22d3ee",
    Slots: "#4ade80",
  };
  return colors[category] || "#94a3b8";
};

const RuneEdgeComponent = memo(({ u, v, uLevel, vLevel, nodeCategory, isDark }: {
  u: number;
  v: number;
  uLevel: number;
  vLevel: number;
  nodeCategory: string;
  isDark: boolean;
}) => {
  const nodeU = RUNES_DATABASE.find((n) => n.id === u);
  const nodeV = RUNES_DATABASE.find((n) => n.id === v);
  if (!nodeU || !nodeV) return null;

  const edgeActive = uLevel > 0 && vLevel > 0;
  const edgeAccessible = uLevel > 0;

  let edgeColor = isDark ? "#ffffff20" : "#e2e8f0"; // inactive
  if (edgeActive) edgeColor = getCategoryColor(nodeCategory);
  else if (edgeAccessible)
    edgeColor = getCategoryColor(nodeCategory) + "80";

  return (
    <line
      x1={nodeU.x + 40}
      y1={nodeU.y + 40}
      x2={nodeV.x + 40}
      y2={nodeV.y + 40}
      stroke={edgeColor}
      strokeWidth={edgeActive ? 4 : 2}
      className="transition-colors duration-300 pointer-events-none"
    />
  );
});

const RuneNodeComponent = memo(({
  node,
  currentLevel,
  isAccessible,
  isSelected,
  isMaxed,
  isHighlighted,
  dimOthers,
  isDark,
  hoveredNodeId,
  onSelect,
  setHoveredNodeId,
  activeCategory
}: {
  node: typeof RUNES_DATABASE[0];
  currentLevel: number;
  isAccessible: boolean;
  isSelected: boolean;
  isMaxed: boolean;
  isHighlighted: boolean;
  dimOthers: boolean;
  isDark: boolean;
  hoveredNodeId: number | null;
  onSelect: (id: number) => void;
  setHoveredNodeId: (id: number | null) => void;
  activeCategory: string | null | undefined;
}) => {
  const baseColor = getCategoryColor(node.category);

  let strokeColor = isDark ? "#ffffff10" : "#e2e8f0";
  let fillColor = "transparent";
  let nodeOpacity = 1;
  let textColor = "";

  if (activeCategory) {
    if (isHighlighted) {
      nodeOpacity = 1;
      strokeColor = baseColor;
      fillColor = baseColor; // Warnanya muncul penuh
      textColor = "#ffffff";
    } else {
      nodeOpacity = 0.05;
      strokeColor = baseColor + "40";
      fillColor = "transparent";
      textColor = isDark ? "#52525b" : "#94a3b8";
    }
  } else if (isAccessible && currentLevel === 0) {
    // Belum aktif (bisa dibeli) / tidak aktif
    nodeOpacity = 0.95;
    strokeColor = baseColor; 
    fillColor = baseColor + "40"; // warna circle sesuai warna kategori
    textColor = baseColor;
  } else if (!isAccessible) {
    // Tidak bisa dijangkau / locked
    nodeOpacity = 0.8;
    strokeColor = baseColor + "aa"; // warna circle sesuai warna kategori (agak timbul)
    fillColor = baseColor + "15"; // slightly visible fill
    textColor = isDark ? baseColor + "90" : baseColor + "99";
  } else {
    // Sudah aktif (Lebih cerah)
    strokeColor = "#ffffff";
    fillColor = baseColor;
    nodeOpacity = 1;
    textColor = "#ffffff";
  }

  if (isSelected && !activeCategory) {
    strokeColor = "#ffffff";
    fillColor = baseColor;
    nodeOpacity = 1;
    textColor = "#ffffff";
  } else if (hoveredNodeId === node.id && !dimOthers) {
    nodeOpacity = 1;
    if (fillColor === "transparent" || fillColor.length > 7) {
        fillColor = baseColor + "80"; // Preview fill when hovered
    }
  }

  return (
    <g
      className={cn(
        "transition-all duration-300 pointer-events-auto cursor-pointer group"
      )}
      style={{ opacity: nodeOpacity }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={() => onSelect(node.id)}
      onPointerEnter={() => setHoveredNodeId(node.id)}
      onPointerLeave={() => setHoveredNodeId(null)}
      transform={`translate(${node.x + 40}, ${node.y + 40})`}
    >
      {/* Starting Node Highlight */}
      {node.id === 1 && (
        <>
          <circle
            cx="0"
            cy="0"
            r="32"
            fill="none"
            stroke={baseColor}
            strokeWidth="2"
            className="animate-ping opacity-40"
          />
          <circle
            cx="0"
            cy="0"
            r="28"
            fill="none"
            stroke={baseColor}
            strokeWidth="1"
            className="opacity-50"
          />
        </>
      )}
      {/* Selection Highlight */}
      {isSelected && (
        <circle
          cx="0"
          cy="0"
          r="22"
          fill="none"
          stroke={baseColor}
          strokeWidth="2"
          strokeDasharray="4 2"
          className="animate-pulse"
        />
      )}

      <circle
        cx="0"
        cy="0"
        r="16"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="2"
        className={cn(
          "transition-all duration-300",
          isAccessible && "group-hover:scale-110",
          isMaxed && "shadow-lg shadow-emerald-500/50",
        )}
      />
      <text
        x="0"
        y="3.5"
        fill={textColor}
        fontSize="8"
        fontWeight="700"
        textAnchor="middle"
        className="font-mono pointer-events-none transition-colors duration-300"
      >
        {currentLevel > 0 ? (isMaxed ? "★" : currentLevel) : RUNE_NUMBERING[node.id]}
      </text>
    </g>
  );
});

export function InteractiveTree({
  nodeLevels,
  accessibleNodes,
  selectedNodeId,
  activeCategory,
  onSelect,
  centerMapTrigger,
  zoomScale,
  onZoomChange,
  isDark,
}: InteractiveTreeProps) {
  // SVG base bounding area
  const contentWidth = 2500;
  const contentHeight = 1250;

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Center tree on mount
  useEffect(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const scaleX = rect.width / (contentWidth + 200);
      const scaleY = rect.height / (contentHeight + 200);
      const initialScale = Math.max(0.4, Math.min(scaleX, scaleY, 1));
      onZoomChange(initialScale);

      setPan({
        x: (rect.width - contentWidth * initialScale) / 2,
        y: (rect.height - contentHeight * initialScale) / 2,
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const clampPan = useCallback(
    (currentPan: { x: number; y: number }, currentScale: number) => {
      if (!containerRef.current) return currentPan;
      const rect = containerRef.current.getBoundingClientRect();
      const scaledWidth = contentWidth * currentScale;
      const scaledHeight = contentHeight * currentScale;

      let x = currentPan.x;
      let y = currentPan.y;

      if (scaledWidth <= rect.width) {
        x = (rect.width - scaledWidth) / 2;
      } else {
        const minX = rect.width - scaledWidth - 100; // 100px padding
        const maxX = 100;
        x = Math.min(maxX, Math.max(minX, x));
      }

      if (scaledHeight <= rect.height) {
        y = (rect.height - scaledHeight) / 2;
      } else {
        const minY = rect.height - scaledHeight - 100;
        const maxY = 100;
        y = Math.min(maxY, Math.max(minY, y));
      }

      return { x, y };
    },
    [],
  );

  useEffect(() => {
    if (centerMapTrigger && containerRef.current) {
      const node = RUNES_DATABASE.find((n) => n.id === centerMapTrigger.id);
      if (node) {
        const rect = containerRef.current.getBoundingClientRect();
        // node.x, node.y are the top-left of the node box (80x80 size roughly since +40 in lines)
        // Center of the node is node.x + 40, node.y + 40
        const nodeCenterX = node.x + 40;
        const nodeCenterY = node.y + 40;

        const targetX = rect.width / 2 - nodeCenterX * zoomScale;
        const targetY = rect.height / 2 - nodeCenterY * zoomScale;
        setPan(clampPan({ x: targetX, y: targetY }, zoomScale));
      }
    }
  }, [centerMapTrigger, zoomScale, clampPan]);

  useEffect(() => {
    setPan((p) => clampPan(p, zoomScale));
  }, [zoomScale, clampPan]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    setIsDragging(true);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    setPan((p) => clampPan({ x: p.x + dx, y: p.y + dy }, zoomScale));
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      // Only intercept wheel for zooming if we are inside map container
      e.preventDefault();
      const zoomSensitivity = 0.001;
      const delta = e.deltaY * -zoomSensitivity;

      // Avoid calling setPan inside the state updater to preserve purity
      const currentScale = zoomScale;
      const newScale = Math.min(Math.max(0.25, currentScale + delta), 2.0);

      onZoomChange(newScale);

      if (containerRef.current && newScale !== currentScale) {
        const rect = containerRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const ratio = newScale / currentScale;
        setPan((prevPan) => {
          const newPanX = mouseX - (mouseX - prevPan.x) * ratio;
          const newPanY = mouseY - (mouseY - prevPan.y) * ratio;
          return clampPan({ x: newPanX, y: newPanY }, newScale);
        });
      }
    },
    [zoomScale, onZoomChange, clampPan],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (el) {
      el.addEventListener("wheel", handleWheel, { passive: false });
      return () => el.removeEventListener("wheel", handleWheel);
    }
  }, [handleWheel]);

  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full h-full bg-[#f8fafc] dark:bg-stone-900 overflow-hidden select-none outline-none touch-none",
        isDragging ? "cursor-grabbing" : "cursor-grab",
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Background Pattern */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <defs>
          <pattern
            id="treeDot"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="2"
              cy="2"
              r="1"
              className={isDark ? "fill-white/10" : "fill-stone-300"}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#treeDot)" />
      </svg>

      <div
        className="absolute origin-top-left"
        style={{
          width: contentWidth,
          height: contentHeight,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomScale})`,
          transition: isDragging ? "none" : "transform 0.1s ease-out",
        }}
      >
        <svg
          viewBox={`0 0 ${contentWidth} ${contentHeight}`}
          className="w-full h-full pointer-events-none"
        >
          {/* Edges */}
          {RUNE_EDGES.map(([u, v], i) => {
            const nodeV = RUNES_DATABASE.find((n) => n.id === v);
            if (!nodeV) return null;
            return (
              <RuneEdgeComponent
                key={i}
                u={u}
                v={v}
                uLevel={nodeLevels[u] || 0}
                vLevel={nodeLevels[v] || 0}
                nodeCategory={nodeV.category}
                isDark={isDark}
              />
            );
          })}

          {/* Nodes */}
          {RUNES_DATABASE.map((node) => {
            const currentLevel = nodeLevels[node.id] || 0;
            const isAccessible = accessibleNodes.has(node.id);
            const isSelected = selectedNodeId === node.id;
            const isMaxed = currentLevel >= node.maxLvl;

            const isHighlighted = activeCategory
              ? node.category === activeCategory
              : false;
            const dimOthers = activeCategory ? !isHighlighted : false;

            return (
              <RuneNodeComponent
                key={node.id}
                node={node}
                currentLevel={currentLevel}
                isAccessible={isAccessible}
                isSelected={isSelected}
                isMaxed={isMaxed}
                isHighlighted={isHighlighted}
                dimOthers={dimOthers}
                isDark={isDark}
                hoveredNodeId={hoveredNodeId}
                onSelect={onSelect}
                setHoveredNodeId={setHoveredNodeId}
                activeCategory={activeCategory}
              />
            );
          })}
        </svg>
      </div>

      {hoveredNodeId !== null &&
        (() => {
          const hoveredNode = RUNES_DATABASE.find(
            (n) => n.id === hoveredNodeId,
          );
          if (!hoveredNode) return null;
          const currentLevel = nodeLevels[hoveredNode.id] || 0;
          const isMaxed = currentLevel >= hoveredNode.maxLvl;

          // Calculate screen position
          // Base SVG translate = pan.x, pan.y
          // Scale = zoomScale
          // Node SVG coord = hoveredNode.x + 40, hoveredNode.y + 40
          const screenX = pan.x + (hoveredNode.x + 40) * zoomScale;
          const screenY = pan.y + (hoveredNode.y + 40) * zoomScale;

          return (
            <div
              className="absolute z-50 p-3 w-48 bg-white/95 dark:bg-stone-800/95 backdrop-blur-md border border-stone-200 dark:border-stone-700 shadow-xl rounded-lg pointer-events-none transform -translate-x-1/2 mt-4"
              style={{
                left: Math.max(
                  96,
                  Math.min(
                    screenX,
                    (containerRef.current?.clientWidth || 500) - 96,
                  ),
                ),
                top: screenY + 20 * zoomScale,
              }}
            >
              <div className="flex items-center space-x-2 mb-1.5">
                <span
                  className={cn("inline-block w-2 h-2 rounded-full")}
                  style={{
                    backgroundColor: getCategoryColor(hoveredNode.category),
                  }}
                />
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  {hoveredNode.category}
                </span>
              </div>
              <h4 className="font-bold text-sm text-stone-800 dark:text-white mb-1 leading-tight">
                {hoveredNode.name}
              </h4>
              <p className="text-[10px] text-stone-500 dark:text-stone-400 mb-2 font-mono">
                {hoveredNode.desc}
              </p>
              <div className="flex justify-between items-center pt-2 border-t border-stone-100 dark:border-stone-700">
                <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
                  Lv.{" "}
                  <span
                    className={cn(
                      "font-bold text-stone-700 dark:text-white",
                      isMaxed && "text-emerald-500",
                    )}
                  >
                    {currentLevel}
                  </span>
                  /{hoveredNode.maxLvl}
                </span>
                <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-1 py-0.5 rounded">
                  {hoveredNode.totalCost.toLocaleString()} G
                </span>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
