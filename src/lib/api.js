// Backend data with bundled-seed fallback: the app works standalone/offline,
// and upgrades itself when VITE_API_URL points at a live vedaLearnBackendApi.
import seed from '../data/nepali-a1-seed.json';

export const API_URL = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '');

async function fetchJson(path, timeoutMs = 3500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const asArray = (v, key) => (Array.isArray(v) ? v : Array.isArray(v?.[key]) ? v[key] : null);

/**
 * Try GET /languages/:code/units (+ /units/:id/lessons when lessons aren't inline).
 * Any failure or unexpected shape returns the bundled seed untouched.
 */
export async function fetchCurriculum(code = 'ne') {
  if (!API_URL) return { data: seed, source: 'seed' };
  try {
    const unitsRaw = await fetchJson(`/languages/${code}/units`);
    let units = asArray(unitsRaw, 'units');
    if (!units?.length) throw new Error('no units');
    units = await Promise.all(units.map(async (unit) => {
      if (unit.lessons?.length && unit.lessons[0]?.exercises) return unit;
      try {
        const lessonsRaw = await fetchJson(`/units/${unit.id}/lessons`);
        const lessons = asArray(lessonsRaw, 'lessons') || unit.lessons || [];
        const full = await Promise.all(lessons.map(async (lesson) => {
          if (lesson.exercises) return lesson;
          try { return { ...lesson, ...(await fetchJson(`/lessons/${lesson.id}`)) }; }
          catch { return lesson; }
        }));
        return { ...unit, lessons: full };
      } catch {
        return { ...unit, lessons: unit.lessons || [] };
      }
    }));
    if (!units.some((u) => u.lessons?.some((l) => l.exercises?.length))) throw new Error('no playable lessons');
    return { data: { language: seed.language, units }, source: 'api' };
  } catch {
    return { data: seed, source: 'seed' };
  }
}

/** Fire-and-forget progress sync; localStorage remains the source of truth offline. */
export async function postAttempt(lessonId, payload) {
  if (!API_URL) return false;
  try {
    const res = await fetch(`${API_URL}/lessons/${lessonId}/attempts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch { return false; }
}

export async function postFlashcardReview(wordKey, know) {
  if (!API_URL) return false;
  try {
    const res = await fetch(`${API_URL}/me/flashcards/${encodeURIComponent(wordKey)}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ know }),
    });
    return res.ok;
  } catch { return false; }
}

export { seed };
