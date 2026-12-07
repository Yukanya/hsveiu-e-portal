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
      files.forEach((file, index) => store.add(file, references[index]));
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
