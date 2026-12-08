const KEY = 'lucky-anatomy/academy-v1';
const DAY = 86_400_000;

export function dayKey(time = Date.now()) {
  const date = new Date(time);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function read(store, key, fallback) {
  try { const value = store?.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
}

export function createProgress(storage, onChange = () => {}) {
  const raw = read(storage, KEY, null);
  const base = {
    version: 1, xp: 0, stars: 0, attempts: 0, correct: 0, cards: 0, correct3d: 0,
    bossWins: 0, timedWins: 0, completed: 0, dailyWins: 0, lessons: {},
    daily: {}, saved: [], reviews: {}, wrong: {}, ink: {},
    prefs: { qPy: true, qTh: false, oPy: true, oTh: false, difficulty: 'mixed' }
  };
  const state = raw?.version === 1 ? {...base, ...raw, prefs: {...base.prefs, ...raw.prefs}} : base;
  if (!raw) {
    const fav = read(storage, 'lucky-favs', []), known = read(storage, 'lucky-mastered-v3', []);
    if (Array.isArray(fav)) state.saved = [...new Set(fav.filter(id => typeof id === 'string'))];
    if (Array.isArray(known)) for (const id of known) {
      if (typeof id === 'string') state.reviews[id] = { repetitions: 1, interval: 3, due: Date.now() + 3 * DAY };
    }
  }
  let persisted = true;
  function stats() {
    const level = Math.min(100, 1 + Math.floor(state.xp / 120));
    return { ...state, level, next: level < 100 ? (level * 120 - state.xp) : 0, persisted };
  }
  function commit() {
    try {
      if (!storage) throw new Error('Storage unavailable');
      storage.setItem(KEY, JSON.stringify(state)); persisted = true;
    } catch { persisted = false; }
    onChange(stats());
  }
  function daily() {
    const today = dayKey();
    if (state.daily.date !== today) state.daily = {date: today, correct: 0, earned: false};
    return state.daily;
  }
  function recordAnswer(ref, ok) {
    state.attempts++;
    if (ok) {
      state.correct++; state.xp += 20;
      if (ref.kind === 'model') state.correct3d++;
      delete state.wrong[ref.key];
      const task = daily(); task.correct++;
      if (!task.earned && task.correct >= 3) { task.earned = true; state.xp += 30; state.stars++; state.dailyWins++; }
    } else {
      state.wrong[ref.key] = {kind: ref.kind, id: ref.id, key: ref.key, at: Date.now(), chosen: ref.chosen ?? null};
    }
    commit();
  }
  function finish(mode, hits, total, lesson) {
    const ratio = total ? hits / total : 0;
    const stars = ratio >= 1 ? 3 : ratio >= .8 ? 2 : ratio >= .6 ? 1 : 0;
    state.completed++; state.stars += stars;
    const bossWon = mode === 'boss' && ratio >= .8;
    if (bossWon) { state.bossWins++; state.xp += 45; }
    if (mode === 'timed' && ratio >= .8) state.timedWins++;
    if (lesson) state.lessons[lesson] = Math.max(state.lessons[lesson] || 0, stars);
    commit();
    return { stars, bossWon };
  }
  function review(id, rating, now = Date.now()) {
    const previous = state.reviews[id] || {repetitions: 0, interval: 0};
    let interval;
    if (rating === 'again') interval = 0;
    else if (rating === 'hard') interval = Math.max(1, Math.round(previous.interval * 1.2));
    else if (rating === 'easy') interval = Math.max(4, Math.round(previous.interval * 2.6));
    else interval = previous.repetitions === 0 ? 1 : Math.max(3, Math.round(previous.interval * 2));
    interval = Math.min(365, interval);
    const repetitions = rating === 'again' ? 0 : previous.repetitions + 1;
    state.reviews[id] = {repetitions, interval, due: now + (interval ? interval * DAY : 600_000)};
    state.cards++;
    if (rating !== 'again' && (!previous.due || previous.due <= now)) state.xp += 8;
    commit(); return state.reviews[id];
  }
  function toggleSaved(id) {
    const saved = new Set(state.saved);
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    state.saved = [...saved]; commit(); return saved.has(id);
  }
  function storeInk(id, strokes) {
    delete state.ink[id];
    if (strokes.length) state.ink[id] = strokes;
    const keys = Object.keys(state.ink);
    if (keys.length > 30) delete state.ink[keys[0]];
    commit();
  }
  return {state, stats, daily, recordAnswer, finish, review, toggleSaved, storeInk,
    preference(key, value) { if (Object.hasOwn(base.prefs, key)) { state.prefs[key] = value; commit(); } }
  };
}

export function availableCards(terms, state, now = Date.now()) {
  const due = terms.filter(t => state.reviews[t.id] && state.reviews[t.id].due <= now)
    .sort((a,b) => state.reviews[a.id].due - state.reviews[b.id].due);
  const fresh = terms.filter(t => !state.reviews[t.id]);
  return [...due, ...fresh];
}
