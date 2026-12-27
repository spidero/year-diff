// Finished anonymous results only. Results made with a token are never stored.
const PREFIX = 'year-diff:1:';
const TTL = 6 * 3600 * 1000;
const key = (login, year) => `${PREFIX}${login.toLowerCase()}:${year}`;

export function read(login, year, today, now = Date.now()) {
  try {
    const hit = JSON.parse(localStorage.getItem(key(login, year)));
    return hit && now - hit.at < TTL && hit.today === today ? hit.data : null;
  } catch { return null; }
}

export function write(login, year, today, data) {
  try {
    const stored = Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));
    if (stored.length > 30) stored.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(key(login, year), JSON.stringify({ at: Date.now(), today, data }));
  } catch { /* private mode or full storage: the page works without a cache */ }
}
