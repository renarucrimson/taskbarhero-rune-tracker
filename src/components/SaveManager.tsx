import React, { useState, useEffect } from "react";
import {
  Download,
  Upload,
  Trash2,
  Edit2,
  Check,
  X,
  Save,
  Plus,
  FileUp,
  FileDown,
  AlertTriangle,
  Square,
  CheckSquare
} from "lucide-react";
import { cn } from "../lib/utils";
import { TRANSLATIONS } from "../lib/data";

interface SaveProfile {
  id: string;
  name: string;
  nodeLevels: Record<number, number>;
  timestamp: number;
}

interface SaveManagerProps {
  currentNodeLevels: Record<number, number>;
  onLoad: (nodeLevels: Record<number, number>) => void;
  lang: string;
}

export function SaveManager({ currentNodeLevels, onLoad, lang }: SaveManagerProps) {
  const dict = (TRANSLATIONS as any)[lang] || TRANSLATIONS.en;
  const [profiles, setProfiles] = useState<SaveProfile[]>([]);
  const [isEditingId, setIsEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    type: "delete" | "overwrite" | "load" | "bulk_delete";
  } | null>(null);
  
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const stored = localStorage.getItem("tbh_rune_saves");
      if (stored) {
        setProfiles(JSON.parse(stored));
      }
    } catch (e) {}
  }, []);

  const saveToStorage = (newProfiles: SaveProfile[]) => {
    setProfiles(newProfiles);
    localStorage.setItem("tbh_rune_saves", JSON.stringify(newProfiles));
  };

  const handleCreate = () => {
    const newProfile: SaveProfile = {
      id: Date.now().toString(),
      name: `Save ${profiles.length + 1}`,
      nodeLevels: { ...currentNodeLevels },
      timestamp: Date.now(),
    };
    saveToStorage([newProfile, ...profiles]);
  };

  const handleDelete = (id: string) => {
    saveToStorage(profiles.filter((p) => p.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setConfirmAction(null);
  };
  
  const handleBulkDelete = () => {
    saveToStorage(profiles.filter((p) => !selectedIds.has(p.id)));
    setSelectedIds(new Set());
    setConfirmAction(null);
  };

  const handleExportSelected = () => {
    const toExport = profiles.filter(p => selectedIds.has(p.id));
    if (toExport.length === 0) return;
    
    // Download a file for each selected profile
    toExport.forEach(profile => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify([profile]));
      const downloadAnchorNode = document.createElement("a");
      downloadAnchorNode.setAttribute("href", dataStr);
      
      const nodeCount = Object.keys(profile.nodeLevels).length;
      const safeName = profile.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      downloadAnchorNode.setAttribute("download", `tbh_${safeName}_${nodeCount}nodes.json`);
      
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
    });
    
    setSelectedIds(new Set());
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported)) {
          // Merge imported items, generating new IDs for conflicts
          const merged = [...profiles];
          imported.forEach((prof: any) => {
            if (prof.id && prof.name && prof.nodeLevels) {
              merged.push({ ...prof, id: Date.now().toString() + Math.random().toString(36).substr(2, 5) });
            }
          });
          saveToStorage(merged);
        }
      } catch (err) {
        console.error("Import failed: ", err);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const startEdit = (p: SaveProfile) => {
    setIsEditingId(p.id);
    setEditName(p.name);
  };

  const saveEdit = (id: string) => {
    if (!editName.trim()) return;
    saveToStorage(
      profiles.map((p) => (p.id === id ? { ...p, name: editName.trim() } : p)),
    );
    setIsEditingId(null);
  };

  const updateProgress = (id: string) => {
    saveToStorage(
      profiles.map((p) =>
        p.id === id
          ? {
              ...p,
              nodeLevels: { ...currentNodeLevels },
              timestamp: Date.now(),
            }
          : p,
      ),
    );
    setConfirmAction(null);
  };

  const executeLoad = (id: string) => {
    const p = profiles.find((x) => x.id === id);
    if (p) {
      onLoad(p.nodeLevels);
    }
    setConfirmAction(null);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === profiles.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(profiles.map(p => p.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  return (
    <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-sm rounded-lg p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-stone-800 dark:text-white flex items-center gap-2">
          <Save className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          {dict.saveManagerTitle}
        </h3>
        <div className="flex items-center gap-2">
          <label title={dict.importProgress} className="cursor-pointer px-2.5 py-1.5 bg-stone-100 dark:bg-stone-700 hover:bg-stone-200 dark:hover:bg-stone-600 text-stone-600 dark:text-stone-300 text-[10px] font-bold rounded flex items-center gap-1 transition-colors uppercase tracking-widest">
            <FileUp className="w-3 h-3" />
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
          </label>
          <button
            onClick={handleCreate}
            className="px-3 py-1.5 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-[10px] font-bold rounded flex items-center gap-1 transition-colors uppercase tracking-widest"
          >
            <Plus className="w-3 h-3" />
            {dict.createSave}
          </button>
        </div>
      </div>

      {profiles.length > 0 && (
        <div className="flex items-center justify-between bg-stone-50 dark:bg-stone-900/50 p-2 rounded mb-3 border border-stone-100 dark:border-stone-700">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-500 dark:text-stone-400">
            <button 
              onClick={toggleSelectAll}
              className="p-1 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              {selectedIds.size === profiles.length ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
            </button>
            <span className="uppercase tracking-widest">{selectedIds.size} {dict.selectedStr}</span>
          </div>
          
          {selectedIds.size > 0 && confirmAction?.type === "bulk_delete" ? (
             <div className="flex items-center gap-2">
               <span className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">{dict.deleteAsk} {selectedIds.size} ?</span>
               <button onClick={() => handleBulkDelete()} className="px-2 py-1 bg-rose-500 text-white rounded text-[10px] font-bold">{dict.yesBtn}</button>
               <button onClick={() => setConfirmAction(null)} className="px-2 py-1 bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-300 rounded text-[10px] font-bold">{dict.cancelBtn}</button>
             </div>
          ) : selectedIds.size > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportSelected}
                title={dict.exportSelected}
                className="px-2.5 py-1.5 bg-stone-100 dark:bg-stone-700 hover:bg-stone-200 dark:hover:bg-stone-600 text-stone-600 dark:text-stone-300 text-[10px] font-bold rounded flex items-center gap-1 transition-colors uppercase tracking-widest"
              >
                <FileDown className="w-3 h-3" />
                <span className="hidden sm:inline">{dict.exportSelected}</span>
              </button>
              <button
                onClick={() => setConfirmAction({ id: "", type: "bulk_delete" })}
                title={dict.deleteSelected}
                className="px-2.5 py-1.5 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-bold rounded flex items-center gap-1 transition-colors uppercase tracking-widest"
              >
                <Trash2 className="w-3 h-3" />
                <span className="hidden sm:inline">{dict.deleteSelected}</span>
              </button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
        {profiles.length === 0 ? (
          <div className="text-center py-6 text-[10px] text-stone-500 dark:text-stone-400 uppercase tracking-widest font-mono">
            {dict.noSaves}
          </div>
        ) : (
          profiles.map((p) => (
            <div
              key={p.id}
              className={cn(
                "flex flex-col p-2.5 rounded border bg-white dark:bg-stone-800 group transition-colors",
                selectedIds.has(p.id) 
                  ? "border-amber-400/50 dark:border-amber-500/50" 
                  : "border-stone-100 dark:border-stone-700 hover:border-amber-200 dark:hover:border-amber-500/30"
              )}
            >
              {confirmAction?.id === p.id ? (
                <div className="flex flex-col items-center justify-center py-2 space-y-2">
                  <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-xs uppercase tracking-widest">
                    <AlertTriangle className="w-4 h-4" />
                    {confirmAction.type === "delete" && dict.deleteAsk}
                    {confirmAction.type === "overwrite" &&
                      dict.overwriteAsk}
                    {confirmAction.type === "load" &&
                      dict.loadAsk}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setConfirmAction(null)}
                      className="px-3 py-1 bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300 rounded text-xs font-bold uppercase tracking-widest"
                    >
                      {dict.cancelBtn}
                    </button>
                    <button
                      onClick={() => {
                        if (confirmAction.type === "delete") handleDelete(p.id);
                        if (confirmAction.type === "overwrite")
                          updateProgress(p.id);
                        if (confirmAction.type === "load") executeLoad(p.id);
                      }}
                      className="px-3 py-1 bg-rose-500 text-white rounded text-xs font-bold uppercase tracking-widest"
                    >
                      {dict.confirmBtn}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <button 
                    onClick={() => toggleSelect(p.id)}
                    className={cn(
                      "p-1.5 transition-colors shrink-0",
                      selectedIds.has(p.id) ? "text-amber-500" : "text-stone-300 dark:text-stone-600 hover:text-amber-400"
                    )}
                  >
                    {selectedIds.has(p.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  </button>
                  
                  {isEditingId === p.id ? (
                    <div className="flex items-center flex-1 mr-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && saveEdit(p.id)}
                        className="flex-1 bg-white dark:bg-black/20 border border-stone-200 dark:border-stone-700 rounded px-2 py-1 text-xs text-stone-800 dark:text-white focus:outline-none focus:border-amber-500 font-bold"
                        autoFocus
                      />
                      <div className="flex items-center ml-1">
                        <button
                          onClick={() => saveEdit(p.id)}
                          className="p-1 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setIsEditingId(null)}
                          className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 overflow-hidden pr-2 cursor-pointer" onClick={() => toggleSelect(p.id)}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-800 dark:text-white truncate">
                          {p.name}
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); startEdit(p); }}
                          className="text-stone-400 hover:text-amber-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-[9px] font-mono text-stone-500 dark:text-stone-400 mt-0.5">
                        {new Date(p.timestamp).toLocaleDateString()} &bull;
                        Nodes: {Object.keys(p.nodeLevels).length}
                      </div>
                    </div>
                  )}

                  {isEditingId !== p.id && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() =>
                          setConfirmAction({ id: p.id, type: "overwrite" })
                        }
                        title={dict.updateProgress}
                        className="p-1.5 bg-stone-100 dark:bg-stone-700 hover:bg-stone-200 dark:hover:bg-stone-600 text-stone-600 dark:text-stone-300 rounded transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          setConfirmAction({ id: p.id, type: "load" })
                        }
                        title={dict.loadProgress}
                        className="p-1.5 bg-amber-100/50 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/40 text-amber-700 dark:text-amber-400 rounded transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          setConfirmAction({ id: p.id, type: "delete" })
                        }
                        title={dict.deleteSave}
                        className="p-1.5 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
