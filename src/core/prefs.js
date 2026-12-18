// Favourites and recently used tools, kept in this browser only (localStorage).
// Only tool ids are stored: never file names or anything typed into a tool.
const FAV = 'tiho-favourites';
const RECENT = 'tiho-recent';
const MAX_RECENT = 6;

function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function write(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage off (private mode, settings): the feature simply does nothing.
  }
}

export const getFavourites = () => read(FAV);
export const isFavourite = (id) => read(FAV).includes(id);

/** Adds or removes a favourite; returns the new state. */
export function toggleFavourite(id) {
  const list = read(FAV);
  const on = !list.includes(id);
  write(FAV, on ? [...list, id] : list.filter((x) => x !== id));
  return on;
}

export const getRecent = () => read(RECENT);

export function addRecent(id) {
  write(RECENT, [id, ...read(RECENT).filter((x) => x !== id)].slice(0, MAX_RECENT));
}

export function clearRecent() {
  write(RECENT, []);
}
