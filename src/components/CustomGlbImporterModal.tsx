import { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  RefreshCw,
  Trash2,
  Play,
  Pause,
  SlidersHorizontal,
  HardDrive,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import {
  evictCustomGlb,
  parseGlbBlob,
  preloadDracoDecoder,
  seedCustomGlbEntry,
} from '../game/three/customGlbCache.ts';
import {
  BOBO_ANIM_CATALOG,
  TUNG_ANIM_CATALOG,
  type AnyCharAnimState,
} from '../game/three/characterAnimationSystem.ts';
import type { RigInspectionReport } from '../game/three/characterRigInspector.ts';
import {
  DEFAULT_GLB_TRANSFORM,
  formatBytes,
  getCustomGlbMeta,
  getStorageEstimate,
  MAX_GLB_BYTES,
  removeCustomGlb,
  saveCustomGlb,
  updateCustomGlbMeta,
  validateGlbFile,
  type CustomGlbMeta,
  type CustomGlbSlot,
  type CustomGlbTransform,
  type StorageEstimateInfo,
} from '../game/three/customGlbStorage.ts';
import { GlbPreviewCanvas } from './GlbPreviewCanvas.tsx';

function GlbSlotPanel({
  slot,
  title,
  accentClass,
  onStorageChanged,
}: {
  slot: CustomGlbSlot;
  title: string;
  accentClass: string;
  onStorageChanged: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [meta, setMeta] = useState<CustomGlbMeta | null>(null);
  const [modelVersion, setModelVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [statusText, setStatusText] = useState<string>('Checking saved model...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [showTransform, setShowTransform] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const [draftTransform, setDraftTransform] = useState<CustomGlbTransform>(DEFAULT_GLB_TRANSFORM);
  const [selectedAnim, setSelectedAnim] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<AnyCharAnimState>('idle');
  const [rigReport, setRigReport] = useState<RigInspectionReport | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const animCatalog = slot === 'bobo' ? BOBO_ANIM_CATALOG : TUNG_ANIM_CATALOG;
  const animGroups = Array.from(new Set(animCatalog.map((a) => a.group)));

  const loadMeta = useCallback(async () => {
    const saved = await getCustomGlbMeta(slot);
    if (saved) {
      setMeta(saved);
      setDraftTransform(saved.transform);
      setSelectedAnim(saved.selectedAnimation ?? saved.animations[0] ?? null);
      setModelVersion(saved.updatedAt);
      setStatusText('Loaded from persistent storage');
    } else {
      setMeta(null);
      setDraftTransform(DEFAULT_GLB_TRANSFORM);
      setSelectedAnim(null);
      setModelVersion(0);
      setStatusText('No custom model imported');
    }
  }, [slot]);

  useEffect(() => {
    void loadMeta();
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [loadMeta]);

  const handleFile = async (file: File | undefined) => {
    if (!file || busy) return;
    setErrorMsg(null);
    setConfirmRemove(false);
    setBusy(true);
    setProgressPct(4);
    setStatusText('Validating GLB header...');

    try {
      const validation = await validateGlbFile(file);
      if (!validation.ok) {
        setErrorMsg(validation.error);
        setStatusText('Validation failed');
        setProgressPct(0);
        return;
      }

      setProgressPct(18);
      setStatusText('Parsing model & embedded assets...');

      // Parse safely via GLTFLoader before committing so broken GLBs never overwrite a valid saved model!
      const parsed = await parseGlbBlob(file, (pct, stage) => {
        setProgressPct(18 + Math.round(pct * 0.42));
        setStatusText(stage);
      });

      const animations = parsed.stats.animations;
      const defaultAnim = animations.length > 0 ? animations[0] : null;
      const existingTransform = meta?.transform ?? DEFAULT_GLB_TRANSFORM;

      const savedMeta = await saveCustomGlb(
        slot,
        file,
        {
          glbVersion: validation.version,
          animations,
          selectedAnimation: defaultAnim,
          meshCount: parsed.stats.meshCount,
          triangleCount: parsed.stats.triangleCount,
          transform: existingTransform,
        },
        (pct, stage) => {
          setProgressPct(60 + Math.round(pct * 0.4));
          setStatusText(stage);
        },
      );

      // Seed the parsed GLTF directly into the shared cache (avoids re-parsing up to 512 MB!)
      seedCustomGlbEntry(slot, savedMeta, parsed.gltf, parsed.stats);
      setMeta(savedMeta);
      setDraftTransform(savedMeta.transform);
      setSelectedAnim(savedMeta.selectedAnimation);
      setPlaying(true);
      setModelVersion(savedMeta.updatedAt);
      setStatusText('Saved & ready on Main Menu');
      onStorageChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to import GLB model.');
      setStatusText('Import failed');
      setProgressPct(0);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    setConfirmRemove(false);
    try {
      await removeCustomGlb(slot);
      evictCustomGlb(slot);
      setMeta(null);
      setDraftTransform(DEFAULT_GLB_TRANSFORM);
      setSelectedAnim(null);
      setModelVersion(0);
      setStatusText('Removed — default 3D model restored');
      onStorageChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove stored model.');
    } finally {
      setBusy(false);
    }
  };

  const handleAnimChange = async (next: string) => {
    setSelectedAnim(next);
    if (!meta) return;
    try {
      const updated = await updateCustomGlbMeta(slot, { selectedAnimation: next });
      if (updated) setMeta(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save animation selection.');
    }
  };

  const scheduleSaveTransform = (next: CustomGlbTransform) => {
    setDraftTransform(next);
    if (!meta) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void updateCustomGlbMeta(slot, { transform: next }).then((u) => {
        if (u) setMeta(u);
      });
    }, 180);
  };

  const resetTransform = () => {
    scheduleSaveTransform({ ...DEFAULT_GLB_TRANSFORM });
  };

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        const f = e.dataTransfer.files?.[0];
        void handleFile(f);
      }}
      className={`flex flex-col gap-3 rounded-xl border bg-[#091522] p-3.5 sm:p-4 transition-colors ${
        dragActive ? 'border-teal-400 bg-[#0d2232]' : 'border-slate-700/80'
      }`}
    >
      {/* Section Heading */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className={`font-display text-base sm:text-lg font-bold tracking-wide ${accentClass}`}>
            {title}
          </h3>
          <p className="text-[11px] text-slate-400">
            Max 512 MB · Binary glTF 2.0 (.glb, Draco supported)
          </p>
        </div>
        <span className="text-[11px] font-medium text-slate-300 text-right truncate max-w-[160px]">
          {meta ? formatBytes(meta.fileSize) : 'Empty slot'}
        </span>
      </div>

      {/* Interactive 3D Preview */}
      <GlbPreviewCanvas
        slot={slot}
        modelVersion={modelVersion}
        selectedAnimation={selectedAnim}
        animState={previewState}
        playing={playing}
        transform={draftTransform}
        onPickFile={() => inputRef.current?.click()}
        onRigReport={setRigReport}
      />

      {/* Hidden File Input */}
      <input
        ref={inputRef}
        type="file"
        accept=".glb,model/gltf-binary"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {/* Progress / Status / Error */}
      {busy && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] text-teal-200">
            <span className="truncate">{statusText}</span>
            <span className="tabular-nums shrink-0">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-teal-400 transition-all duration-150"
              style={{ width: `${Math.max(5, progressPct)}%` }}
            />
          </div>
        </div>
      )}

      {!busy && errorMsg && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/45 bg-rose-950/50 px-3 py-2 text-[11px] text-rose-100">
          <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Model Details Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 border-t border-slate-800 pt-2.5">
        <div className="min-w-0 flex-1">
          {meta ? (
            <>
              <div className="flex items-center gap-1.5 font-semibold text-slate-100 truncate">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{meta.fileName}</span>
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400 tabular-nums">
                {formatBytes(meta.fileSize)} · {meta.meshCount} meshes · {meta.triangleCount.toLocaleString()} tris ·{' '}
                {meta.animations.length} anim{meta.animations.length === 1 ? '' : 's'} · {statusText}
              </div>
            </>
          ) : (
            <div className="text-slate-400">Status: {statusText}</div>
          )}
        </div>

        {/* Upload / Replace / Remove buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-teal-400/50 bg-teal-900/70 px-3 text-[11px] font-bold text-teal-100 hover:bg-teal-800/80 disabled:opacity-50"
          >
            {meta ? <RefreshCw className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
            <span>{meta ? 'Replace' : 'Upload GLB'}</span>
          </button>

          {meta && !confirmRemove && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmRemove(true)}
              className="flex h-8 cursor-pointer items-center gap-1 rounded-md border border-rose-500/45 bg-rose-950/60 px-2.5 text-[11px] font-bold text-rose-200 hover:bg-rose-900/70 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          )}

          {meta && confirmRemove && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRemove()}
                className="h-8 cursor-pointer rounded-md bg-rose-700 px-2.5 text-[11px] font-bold text-white hover:bg-rose-600"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="h-8 cursor-pointer rounded-md border border-slate-600 px-2 text-[11px] font-semibold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Rig Inspection Report & Animation State Tester (only shown when a GLB is loaded) */}
      {meta && (
        <div className="flex flex-col gap-2 border-t border-slate-800 pt-2.5">
          {rigReport && (
            <div className="rounded-lg border border-slate-800 bg-[#050e18] px-2.5 py-2 text-[10px] text-slate-300 flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-teal-200">{rigReport.statusLabel}</span>
                <span className="tabular-nums text-slate-400">
                  {rigReport.activeBoneCount} bones · {rigReport.skinnedMeshCount} skinned · {rigReport.embeddedClips.length} embedded clip{rigReport.embeddedClips.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-slate-400">
                {slot === 'bobo' && (
                  <span>Wings: {rigReport.hasLeftWing || rigReport.hasRightWing ? 'Detected & animated' : 'Not named in GLB'}</span>
                )}
                {slot === 'tung_tung' && (
                  <span>Bat/Weapon: {rigReport.hasWeapon ? 'Detected & hand-attached' : 'Not named in GLB'}</span>
                )}
                <span>Blink Morphs: {rigReport.hasBlinkMorph ? 'Yes' : 'None in GLB'}</span>
                <span>Expressions: {rigReport.hasFaceMorphs ? 'Yes' : 'None in GLB'}</span>
              </div>
            </div>
          )}

          {/* Full Animation State Tester */}
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label={`${title} animation state`}
              value={previewState}
              onChange={(e) => {
                setPlaying(true);
                setPreviewState(e.target.value as AnyCharAnimState);
              }}
              className="h-8 flex-1 min-w-[165px] rounded-md border border-teal-500/40 bg-slate-900 px-2 text-[11px] font-semibold text-teal-100 focus:border-teal-300 focus:outline-none"
            >
              {animGroups.map((grp) => (
                <optgroup key={grp} label={grp}>
                  {animCatalog
                    .filter((item) => item.group === grp)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              title={playing ? 'Pause animation' : 'Play animation'}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-600 bg-slate-900 text-slate-200 hover:border-teal-400"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setShowTransform((s) => !s)}
              className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold transition-colors ${
                showTransform
                  ? 'border-amber-400/60 bg-amber-900/40 text-amber-100'
                  : 'border-slate-600 bg-slate-900 text-slate-200 hover:border-slate-400'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Adjust</span>
            </button>
          </div>

          {/* Embedded GLB clip selector when model includes its own clips */}
          {meta.animations.length > 0 && (
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <span className="shrink-0">Embedded clip:</span>
              <select
                aria-label={`${title} embedded clip`}
                value={selectedAnim ?? meta.animations[0]}
                onChange={(e) => void handleAnimChange(e.target.value)}
                className="h-7 flex-1 rounded-md border border-slate-700 bg-slate-900 px-2 text-[11px] font-medium text-slate-200 focus:border-teal-400 focus:outline-none"
              >
                {meta.animations.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          )}

          {showTransform && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2 rounded-lg bg-[#050d17] p-2.5 border border-slate-800 text-[10px]">
              <label className="flex flex-col gap-0.5 text-slate-300">
                <span className="flex justify-between">
                  <span>Scale</span>
                  <span className="tabular-nums text-amber-200">{draftTransform.scale.toFixed(2)}×</span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.05}
                  value={draftTransform.scale}
                  onChange={(e) => scheduleSaveTransform({ ...draftTransform, scale: Number(e.target.value) })}
                  className="accent-teal-400"
                />
              </label>

              <label className="flex flex-col gap-0.5 text-slate-300">
                <span className="flex justify-between">
                  <span>Rotate Y</span>
                  <span className="tabular-nums text-amber-200">{draftTransform.rotY}°</span>
                </span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={draftTransform.rotY}
                  onChange={(e) => scheduleSaveTransform({ ...draftTransform, rotY: Number(e.target.value) })}
                  className="accent-teal-400"
                />
              </label>

              <label className="flex flex-col gap-0.5 text-slate-300">
                <span className="flex justify-between">
                  <span>Rotate X</span>
                  <span className="tabular-nums text-amber-200">{draftTransform.rotX}°</span>
                </span>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  step={1}
                  value={draftTransform.rotX}
                  onChange={(e) => scheduleSaveTransform({ ...draftTransform, rotX: Number(e.target.value) })}
                  className="accent-teal-400"
                />
              </label>

              <label className="flex flex-col gap-0.5 text-slate-300">
                <span className="flex justify-between">
                  <span>Pos X</span>
                  <span className="tabular-nums text-amber-200">{draftTransform.posX.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={-1.5}
                  max={1.5}
                  step={0.05}
                  value={draftTransform.posX}
                  onChange={(e) => scheduleSaveTransform({ ...draftTransform, posX: Number(e.target.value) })}
                  className="accent-teal-400"
                />
              </label>

              <label className="flex flex-col gap-0.5 text-slate-300">
                <span className="flex justify-between">
                  <span>Pos Y</span>
                  <span className="tabular-nums text-amber-200">{draftTransform.posY.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={-1.5}
                  max={1.5}
                  step={0.05}
                  value={draftTransform.posY}
                  onChange={(e) => scheduleSaveTransform({ ...draftTransform, posY: Number(e.target.value) })}
                  className="accent-teal-400"
                />
              </label>

              <label className="flex flex-col gap-0.5 text-slate-300">
                <span className="flex justify-between">
                  <span>Pos Z</span>
                  <span className="tabular-nums text-amber-200">{draftTransform.posZ.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={-1.5}
                  max={1.5}
                  step={0.05}
                  value={draftTransform.posZ}
                  onChange={(e) => scheduleSaveTransform({ ...draftTransform, posZ: Number(e.target.value) })}
                  className="accent-teal-400"
                />
              </label>

              <div className="col-span-2 sm:col-span-3 flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-slate-300">
                  <span>Rotate Z</span>
                  <input
                    type="range"
                    min={-90}
                    max={90}
                    step={1}
                    value={draftTransform.rotZ}
                    onChange={(e) => scheduleSaveTransform({ ...draftTransform, rotZ: Number(e.target.value) })}
                    className="w-28 accent-teal-400"
                  />
                  <span className="tabular-nums text-amber-200">{draftTransform.rotZ}°</span>
                </label>

                <button
                  type="button"
                  onClick={resetTransform}
                  className="flex cursor-pointer items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Custom 3D GLB Model Importer containing EXACTLY TWO character sections:
 * 1. BOBO GLB (up to 512 MB)
 * 2. TUNG TUNG GLB (up to 512 MB)
 */
export function CustomGlbImporterModal({ onClose }: { onClose: () => void }) {
  const [storageInfo, setStorageInfo] = useState<StorageEstimateInfo | null>(null);

  const refreshStorage = useCallback(() => {
    void getStorageEstimate().then(setStorageInfo);
  }, []);

  useEffect(() => {
    refreshStorage();
    preloadDracoDecoder();
  }, [refreshStorage]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Custom 3D GLB Model Importer"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#040911]/90 p-2 sm:p-4"
    >
      <div className="flex max-h-[95dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#060f19] shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-amber-200 truncate">
              3D GLB Model Importer
            </h2>
            <p className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>512 MB limit per model · Saved persistently in IndexedDB</span>
              {storageInfo?.supported && storageInfo.quota > 0 && (
                <span className="inline-flex items-center gap-1 text-teal-300 tabular-nums">
                  <HardDrive className="h-3 w-3" />
                  {formatBytes(storageInfo.available)} free of {formatBytes(storageInfo.quota)}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close GLB importer"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-300/60 hover:text-amber-100 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Exactly TWO Main Sections: BOBO GLB & TUNG TUNG GLB */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 overflow-y-auto p-3 sm:p-5">
          <GlbSlotPanel
            slot="bobo"
            title="BOBO GLB"
            accentClass="text-cyan-300"
            onStorageChanged={refreshStorage}
          />
          <GlbSlotPanel
            slot="tung_tung"
            title="TUNG TUNG GLB"
            accentClass="text-amber-300"
            onStorageChanged={refreshStorage}
          />
        </div>
      </div>
    </div>
  );
}
