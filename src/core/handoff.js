// Passes files from the home page to a tool page. They stay in this browser (IndexedDB),
// are read once by the tool page and deleted straight away; anything older than 10 minutes is ignored.
const DB = 'tiho-handoff';
const STORE = 'files';
const MAX_AGE = 10 * 60 * 1000;

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function run(mode, action) {
  return open().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const result = action(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(result?.result);
        };
        tx.onerror = () => reject(tx.error);
      }),
  );
}

/** Saves files for one tool. Returns false if the browser does not allow it (private mode). */
export async function putHandoff(toolId, files) {
  try {
    await run('readwrite', (store) => store.put({ toolId, files: [...files], at: Date.now() }, 'pending'));
    return true;
  } catch {
    return false;
  }
}

/** Takes files meant for this tool (and removes them). Returns [] if there are none. */
export async function takeHandoff(toolId) {
  try {
    if (!('indexedDB' in window)) return [];
    const entry = await run('readonly', (store) => store.get('pending'));
    if (!entry) return [];
    await run('readwrite', (store) => store.delete('pending'));
    if (entry.toolId !== toolId || Date.now() - entry.at > MAX_AGE) return [];
    return entry.files;
  } catch {
    return [];
  }
}

/** Removes any file waiting from an earlier visit (called when the start page opens). */
export async function clearHandoff() {
  try {
    if (!('indexedDB' in window)) return;
    await run('readwrite', (store) => store.delete('pending'));
  } catch {
    // nothing stored, or storage blocked
  }
}
