export const MAX_UPLOAD_MB = 100;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1_000_000;

const DATABASE = 'hsv-eiu-review-uploads';
const FILES = 'files';
const REFERENCE = /^hsv-upload:[0-9a-f-]{36}$/i;

export function isUploadReference(source?: string): boolean {
  return Boolean(source && REFERENCE.test(source));
}

function openUploads() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(FILES);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function storeUploads(files: Blob[]) {
  if (!files.length) return [];
  const references = files.map(() => `hsv-upload:${crypto.randomUUID()}`);
  const database = await openUploads();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(FILES, 'readwrite');
      const store = transaction.objectStore(FILES);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      files.forEach((file, index) => {
        store.add(file, references[index]);
        store.add(Date.now(), 'created:' + references[index]);
      });
    });
    return references;
  } finally {
    database.close();
  }
}

export async function readUpload(reference: string): Promise<Blob | undefined> {
  if (!isUploadReference(reference)) return;
  const database = await openUploads();
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const request = database.transaction(FILES).objectStore(FILES).get(reference);
      request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : undefined);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

export function uploadRefs(raw: string | null) {
  return new Set(raw?.match(/hsv-upload:[0-9a-f-]{36}/gi) ?? []);
}

// Keep references from all local drafts, historical versions, reports and moderation snapshots.
function retained() {
  const refs = new Set<string>();
  for (const key of Object.keys(localStorage)) {
    const raw = localStorage.getItem(key);
    if (raw?.includes('hsv-upload:')) for (const ref of uploadRefs(raw)) refs.add(ref);
  }
  return refs;
}

export type FileSummary = { refs: string[]; bytes: number };

async function inspectUploads(
  mode: 'scan' | 'confirmed' | 'auto',
  candidates?: Set<string>
): Promise<FileSummary> {
  const db = await openUploads();
  try {
    return await new Promise<FileSummary>((resolve, reject) => {
      const tx = db.transaction(FILES, mode === 'scan' ? 'readonly' : 'readwrite');
      const store = tx.objectStore(FILES);
      const summary: FileSummary = { refs: [], bytes: 0 };
      tx.oncomplete = () => resolve(summary);
      tx.onabort = () => reject(tx.error);
      const keys = store.getAllKeys();
      keys.onsuccess = () => {
        const all = new Set(keys.result);
        const used = retained();
        for (const ref of candidates ?? all) {
          if (typeof ref !== 'string' || !isUploadReference(ref) || used.has(ref) || !all.has(ref)) continue;
          const recent = all.has('created:' + ref);
          if (recent !== (mode === 'auto')) continue;
          if (mode === 'scan') {
            const file = store.get(ref);
            file.onsuccess = () => {
              summary.refs.push(ref);
              summary.bytes += file.result.size;
            };
          } else {
            store.delete(ref);
            store.delete('created:' + ref);
            summary.refs.push(ref);
          }
        }
      };
    });
  } finally {
    db.close();
  }
}

export const scanLegacyUploads = () => inspectUploads('scan');
export const removeLegacyUploads = (refs: string[]) => inspectUploads('confirmed', new Set(refs));
export function releaseUploads(refs: Iterable<string>) {
  const candidates = new Set(refs);
  if (candidates.size)
    void inspectUploads('auto', candidates).catch(() => {
      console.warn('Chưa dọn được tệp không còn sử dụng.');
    });
}

export function releaseRemoved(before: string | null, after: string) {
  if (!before?.includes('hsv-upload:')) return;
  const removed = uploadRefs(before);
  for (const ref of uploadRefs(after)) removed.delete(ref);
  releaseUploads(removed);
}
