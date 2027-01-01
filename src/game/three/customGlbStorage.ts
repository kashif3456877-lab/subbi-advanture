export type CustomGlbSlot = 'bobo' | 'tung_tung';

/** Maximum allowed size PER individual model: exactly 512 MB (536,870,912 bytes). */
export const MAX_GLB_BYTES = 512 * 1024 * 1024;

const DB_NAME = 'subbi_custom_glb_db_v1';
const DB_VERSION = 1;
const STORE_BLOBS = 'blobs';
const STORE_META = 'meta';

export const CUSTOM_GLB_EVENT = 'subbi-custom-glb-changed';

export interface CustomGlbTransform {
  /** Multiplier applied on top of auto-fit normalized base scale. */
  scale: number;
  /** Degrees */
  rotX: number;
  /** Degrees */
  rotY: number;
  /** Degrees */
  rotZ: number;
  /** World units offset */
  posX: number;
  posY: number;
  posZ: number;
}

export const DEFAULT_GLB_TRANSFORM: CustomGlbTransform = {
  scale: 1,
  rotX: 0,
  rotY: 0,
  rotZ: 0,
  posX: 0,
  posY: 0,
  posZ: 0,
};

export interface CustomGlbMeta {
  slot: CustomGlbSlot;
  fileName: string;
  fileSize: number;
  mimeType: string;
  updatedAt: number;
  glbVersion: number;
  animations: string[];
  selectedAnimation: string | null;
  meshCount: number;
  triangleCount: number;
  transform: CustomGlbTransform;
}

export interface StorageEstimateInfo {
  supported: boolean;
  usage: number;
  quota: number;
  available: number;
  persisted: boolean;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function emitCustomGlbChanged(slot: CustomGlbSlot, action: 'saved' | 'removed' | 'updated'): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CUSTOM_GLB_EVENT, { detail: { slot, action } }));
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser. Custom GLB persistence is not supported here.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open persistent 3D model storage.'));
    req.onblocked = () => reject(new Error('Model storage database is blocked by another open tab. Close duplicate tabs and retry.'));
  });
}

export async function getStorageEstimate(): Promise<StorageEstimateInfo> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { supported: false, usage: 0, quota: 0, available: Infinity, persisted: false };
  }
  try {
    const est = await navigator.storage.estimate();
    const usage = est.usage ?? 0;
    const quota = est.quota ?? 0;
    const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    return {
      supported: true,
      usage,
      quota,
      available: quota > 0 ? Math.max(0, quota - usage) : Infinity,
      persisted,
    };
  } catch {
    return { supported: false, usage: 0, quota: 0, available: Infinity, persisted: false };
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // non-fatal
  }
  return false;
}

/**
 * Validates that a file is a genuine binary GLB (glTF 2.0) within the 512 MB per-model limit.
 * Reads ONLY the first 12 header bytes so huge files validate instantaneously without freezing memory.
 */
export async function validateGlbFile(file: File): Promise<{ ok: true; version: number } | { ok: false; error: string }> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.glb')) {
    return {
      ok: false,
      error: `Only binary .glb files are supported. Selected file "${file.name}" is not a .glb model.`,
    };
  }

  if (file.size <= 12) {
    return {
      ok: false,
      error: 'The selected .glb file is empty or corrupted (smaller than the 12-byte GLB header).',
    };
  }

  if (file.size > MAX_GLB_BYTES) {
    return {
      ok: false,
      error: `File size (${formatBytes(file.size)}) exceeds the 512 MB per-model limit.`,
    };
  }

  try {
    const headerSlice = file.slice(0, 12);
    const buffer = await headerSlice.arrayBuffer();
    const view = new DataView(buffer);
    // GLB binary header: magic = 0x46546C67 ("glTF"), version = uint32 LE, totalLength = uint32 LE
    const magic = view.getUint32(0, true);
    const version = view.getUint32(4, true);
    const totalLength = view.getUint32(8, true);

    if (magic !== 0x46546c67) {
      return {
        ok: false,
        error: 'Invalid GLB signature. This file does not appear to be a valid binary glTF (.glb) model.',
      };
    }

    if (version !== 2) {
      return {
        ok: false,
        error: `Unsupported GLB version (${version}). Please export your model as glTF 2.0 binary (.glb).`,
      };
    }

    if (totalLength < 20 || totalLength > file.size + 4) {
      return {
        ok: false,
        error: `GLB header length (${formatBytes(totalLength)}) does not match actual file size (${formatBytes(file.size)}). The file may be truncated or corrupted.`,
      };
    }

    return { ok: true, version };
  } catch (err) {
    return {
      ok: false,
      error: `Could not read GLB header: ${err instanceof Error ? err.message : 'Unknown read error.'}`,
    };
  }
}

export async function getCustomGlbMeta(slot: CustomGlbSlot): Promise<CustomGlbMeta | null> {
  try {
    const db = await openDb();
    return await new Promise<CustomGlbMeta | null>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(slot);
      req.onsuccess = () => {
        const res = req.result as CustomGlbMeta | undefined;
        resolve(res ? { ...res, transform: { ...DEFAULT_GLB_TRANSFORM, ...(res.transform ?? {}) } } : null);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read GLB metadata.'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function getCustomGlbBlob(slot: CustomGlbSlot): Promise<Blob | null> {
  const db = await openDb();
  return await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE_BLOBS, 'readonly');
    const req = tx.objectStore(STORE_BLOBS).get(slot);
    req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to load stored GLB binary.'));
    tx.oncomplete = () => db.close();
  });
}

export async function saveCustomGlb(
  slot: CustomGlbSlot,
  file: File,
  meta: Omit<CustomGlbMeta, 'slot' | 'fileName' | 'fileSize' | 'mimeType' | 'updatedAt'>,
  onProgress?: (pct: number, stage: string) => void,
): Promise<CustomGlbMeta> {
  onProgress?.(10, 'Checking browser storage quota...');

  const existingMeta = await getCustomGlbMeta(slot);
  const existingSize = existingMeta?.fileSize ?? 0;
  const est = await getStorageEstimate();
  if (est.supported && est.quota > 0) {
    // Allow reusing space from the model being replaced plus a small 8MB metadata safety margin
    const effectiveAvailable = est.available + existingSize;
    const required = file.size + 8 * 1024 * 1024;
    if (required > effectiveAvailable) {
      throw new Error(
        `Insufficient browser storage for "${file.name}" (${formatBytes(file.size)}). ` +
          `Available space is approximately ${formatBytes(effectiveAvailable)}. ` +
          `Free device/browser storage or use a smaller .glb file.`,
      );
    }
  }

  // Ask browser not to evict large custom assets under storage pressure (best-effort)
  await requestPersistentStorage();

  onProgress?.(35, 'Saving model persistently to device storage...');

  const fullMeta: CustomGlbMeta = {
    slot,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || 'model/gltf-binary',
    updatedAt: Date.now(),
    glbVersion: meta.glbVersion,
    animations: meta.animations,
    selectedAnimation: meta.selectedAnimation,
    meshCount: meta.meshCount,
    triangleCount: meta.triangleCount,
    transform: { ...DEFAULT_GLB_TRANSFORM, ...meta.transform },
  };

  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_BLOBS, STORE_META], 'readwrite');
      tx.objectStore(STORE_BLOBS).put(file, slot);
      tx.objectStore(STORE_META).put(fullMeta, slot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        const err = tx.error;
        if (err && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
          reject(
            new Error(
              `Storage quota exceeded while saving "${file.name}" (${formatBytes(file.size)}). Your previous model was kept unchanged.`,
            ),
          );
        } else {
          reject(err ?? new Error('Failed to write GLB file to persistent IndexedDB storage.'));
        }
      };
      tx.onabort = () => {
        const err = tx.error;
        if (err && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
          reject(
            new Error(
              `Storage quota exceeded while saving "${file.name}" (${formatBytes(file.size)}). Your previous model was kept unchanged.`,
            ),
          );
        } else {
          reject(err ?? new Error('Saving model was aborted by browser storage.'));
        }
      };
    });
  } finally {
    db.close();
  }

  onProgress?.(100, 'Saved persistently!');
  emitCustomGlbChanged(slot, existingMeta ? 'saved' : 'saved');
  return fullMeta;
}

export async function updateCustomGlbMeta(
  slot: CustomGlbSlot,
  patch: Partial<Pick<CustomGlbMeta, 'selectedAnimation' | 'transform'>>,
): Promise<CustomGlbMeta | null> {
  const current = await getCustomGlbMeta(slot);
  if (!current) return null;
  const updated: CustomGlbMeta = {
    ...current,
    selectedAnimation: patch.selectedAnimation !== undefined ? patch.selectedAnimation : current.selectedAnimation,
    transform: patch.transform ? { ...DEFAULT_GLB_TRANSFORM, ...current.transform, ...patch.transform } : current.transform,
  };

  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(updated, slot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save model settings.'));
    });
  } finally {
    db.close();
  }
  emitCustomGlbChanged(slot, 'updated');
  return updated;
}

export async function removeCustomGlb(slot: CustomGlbSlot): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_BLOBS, STORE_META], 'readwrite');
      tx.objectStore(STORE_BLOBS).delete(slot);
      tx.objectStore(STORE_META).delete(slot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to remove stored model.'));
    });
  } finally {
    db.close();
  }
  emitCustomGlbChanged(slot, 'removed');
}
