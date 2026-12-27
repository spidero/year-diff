// Pure calculations. No network, no DOM.
const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const DAY = 86400000;
const toTime = (iso) => Date.parse(`${iso}T00:00:00Z`);

// Both years end on the same calendar day, so an unfinished year is compared fairly.
export function windows(year, today = isoDate(new Date())) {
  const end = `${year}-12-31`;
  const to = today < end ? today : end;
  let day = to.slice(5);
  if (day === '02-29') day = '02-28';
  return {
    cur: { from: `${year}-01-01`, to },
    prev: { from: `${year - 1}-01-01`, to: `${year - 1}-${day}` },
    partial: to !== end,
  };
}

const inside = (iso, w) => iso >= w.from && iso <= w.to;

// The commit search keeps the author's own UTC offset, so the first characters
// of the timestamp are the author's local day and hour.
//
// The search lists a commit once per repository that contains it, so copies and
// mirrors inflate the total. Each commit counts once: for the author's own
// repository if there is one, otherwise for the oldest repository.
export function tallyCommits(items, window, login) {
  const days = {};
  const hours = Array(24).fill(0);
  const repos = {};
  const mine = `${login.toLowerCase()}/`;
  const rank = (i) => (i.repo.toLowerCase().startsWith(mine) ? 0 : i.repoId);
  const unique = new Map();
  for (const item of items) {
    const known = unique.get(item.sha);
    if (!known || rank(item) < rank(known)) unique.set(item.sha, item);
  }
  let total = 0;
  for (const { date, repo } of unique.values()) {
    const day = date.slice(0, 10);
    if (!inside(day, window)) continue;
    total += 1;
    days[day] = (days[day] || 0) + 1;
    hours[Number(date.slice(11, 13))] += 1;
    repos[repo] = (repos[repo] || 0) + 1;
  }
  return { total, days, hours, repos };
}

export function rhythm(days, window) {
  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0); // Monday first
  let total = 0, active = 0, run = 0, streak = 0, best = null;
  for (let t = toTime(window.from); t <= toTime(window.to); t += DAY) {
    const date = new Date(t);
    const iso = date.toISOString().slice(0, 10);
    const n = days[iso] || 0;
    run = n ? run + 1 : 0;
    streak = Math.max(streak, run);
    if (!n) continue;
    total += n;
    active += 1;
    months[date.getUTCMonth()] += n;
    weekdays[(date.getUTCDay() + 6) % 7] += n;
    if (!best || n > best.count) best = { date: iso, count: n };
  }
  return { months, weekdays, total, active, streak, best };
}

export const countCreated = (repos, w) =>
  repos.filter((r) => !r.fork && inside(r.created.slice(0, 10), w)).length;

export function topLanguages(repos) {
  const sums = {};
  for (const r of repos) if (r.lang) sums[r.lang] = (sums[r.lang] || 0) + r.count;
  return Object.entries(sums).map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

const share = (part, whole) => (whole ? part / whole : 0);
const sum = (list) => list.reduce((a, b) => a + b, 0);

// Every title has a visible rule: the page prints the share that earned it.
export function yearTitle(data) {
  const { counts, hours, repos, login } = data;
  const commits = counts.commits?.[1] ?? 0;
  if (hours && sum(hours) >= 20) {
    const all = sum(hours);
    const night = share(sum(hours.slice(22)) + sum(hours.slice(0, 5)), all);
    const morning = share(sum(hours.slice(5, 9)), all);
    if (night >= 0.3) return { id: 'owl', share: night };
    if (morning >= 0.3) return { id: 'early', share: morning };
    const week = rhythm(data.days, data.window.cur);
    const weekend = share(week.weekdays[5] + week.weekdays[6], week.total);
    if (weekend >= 0.4) return { id: 'weekend', share: weekend };
  }
  if (repos?.length && commits >= 20) {
    const mine = `${login.toLowerCase()}/`;
    const away = share(sum(repos.filter((r) => !r.name.toLowerCase().startsWith(mine)).map((r) => r.count)),
      sum(repos.map((r) => r.count)));
    if (away >= 0.5) return { id: 'guest', share: away };
  }
  const opened = counts.prs?.[1] ?? 0;
  const merged = Math.min(1, share(counts.merged?.[1] ?? 0, opened));
  if (opened >= 10 && merged >= 0.8) return { id: 'closer', share: merged };
  if (data.days) {
    const { active } = rhythm(data.days, data.window.cur);
    const length = (toTime(data.window.cur.to) - toTime(data.window.cur.from)) / DAY + 1;
    if (active / length >= 0.5) return { id: 'steady', share: active / length };
  }
  return null;
}

// 0 = empty, 1-4 = quarters of the busiest day on a square-root scale,
// so one huge day does not wash out the rest.
export function heatLevel(count, max) {
  return count ? Math.max(1, Math.ceil(4 * Math.sqrt(count / max))) : 0;
}
