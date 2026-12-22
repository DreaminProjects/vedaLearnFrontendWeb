// Pure progress / SRS logic — unit-tested in tests/progress.test.js
export const STORAGE_KEY = 'vedalearn-progress-v1';
export const SRS_INTERVALS_DAYS = [1, 3, 7, 16, 35]; // SM-2-lite per spec

export const defaultProgress = () => ({
  xp: 0,
  completedLessons: {}, // lessonId -> {score, total, at}
  history: {}, // 'YYYY-MM-DD' -> xp earned that day
  dailyGoal: 20,
  roman: true,
  audio: true,
  language: 'ne',
  attempts: 0,
  correct: 0,
  flashcards: {}, // wordKey -> {box, due (ISO date), seen, known}
});

export function dateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function loadProgress(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    return { ...defaultProgress(), ...JSON.parse(raw) };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress, storage = globalThis.localStorage) {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch { /* offline/private mode */ }
  return progress;
}

/** Consecutive days with XP>0 ending today (or yesterday if today not yet done). */
export function computeStreak(history, today = new Date()) {
  let streak = 0;
  const cursor = new Date(today);
  if (!history[dateKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
  while (history[dateKey(cursor)] > 0) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function awardXp(progress, amount, today = new Date()) {
  const key = dateKey(today);
  return {
    ...progress,
    xp: progress.xp + amount,
    history: { ...progress.history, [key]: (progress.history[key] || 0) + amount },
  };
}

export function completeLesson(progress, lessonId, score, total, xpEarned, today = new Date()) {
  const already = progress.completedLessons[lessonId];
  // Replays earn half XP so the path can't be farmed, first clear earns full.
  const earned = already ? Math.ceil(xpEarned / 2) : xpEarned;
  const next = awardXp(progress, earned, today);
  return {
    ...next,
    completedLessons: {
      ...progress.completedLessons,
      [lessonId]: { score: Math.max(score, already?.score || 0), total, at: dateKey(today) },
    },
    attempts: progress.attempts + total,
    correct: progress.correct + score,
    earned,
  };
}

/** A unit unlocks when every lesson in the previous unit is completed. Unit 1 always open. */
export function isUnitUnlocked(units, index, completedLessons) {
  if (index === 0) return true;
  const prev = units[index - 1];
  if (!prev?.lessons?.length) return false;
  return prev.lessons.every((l) => completedLessons[l.id]);
}

export function nextLesson(units, completedLessons) {
  for (let i = 0; i < units.length; i += 1) {
    if (!isUnitUnlocked(units, i, completedLessons)) break;
    const lesson = (units[i].lessons || []).find((l) => !completedLessons[l.id]);
    if (lesson) return { unit: units[i], lesson };
  }
  // All done: offer replay of the last lesson.
  const lastUnit = [...units].reverse().find((u) => u.lessons?.length);
  return lastUnit ? { unit: lastUnit, lesson: lastUnit.lessons[lastUnit.lessons.length - 1], replay: true } : null;
}

/** Review a flashcard. know=true advances the box; false resets to box 0, due tomorrow. */
export function reviewFlashcard(progress, wordKey, know, today = new Date()) {
  const prev = progress.flashcards[wordKey] || { box: 0, seen: 0, known: 0 };
  const box = know ? Math.min(prev.box + 1, SRS_INTERVALS_DAYS.length - 1) : 0;
  const due = new Date(today);
  due.setDate(due.getDate() + SRS_INTERVALS_DAYS[box]);
  return {
    ...progress,
    flashcards: {
      ...progress.flashcards,
      [wordKey]: { box, due: dateKey(due), seen: prev.seen + 1, known: prev.known + (know ? 1 : 0) },
    },
  };
}

export function dueFlashcards(words, flashcards, today = new Date()) {
  const key = dateKey(today);
  return words.filter((w) => {
    const card = flashcards[w.devanagari];
    return !card || card.due <= key;
  });
}

export function checkExercise(exercise, answer) {
  if (!exercise) return false;
  if (exercise.type === 'build_sentence') {
    return Array.isArray(answer) && answer.join(' ') === exercise.answer.join(' ');
  }
  if (exercise.type === 'match') return answer === true; // player resolves pairs itself
  return answer === exercise.answer;
}

export function searchPhrases(packs, query) {
  const q = query.trim().toLowerCase();
  if (!q) return packs;
  return packs
    .map((pack) => ({
      ...pack,
      phrases: pack.phrases.filter((p) =>
        [p.devanagari, p.roman, p.english, pack.title].some((s) => s?.toLowerCase().includes(q))),
    }))
    .filter((pack) => pack.phrases.length > 0);
}

export function lastNDays(history, n, today = new Date()) {
  const days = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push({ date: dateKey(d), label: d.toLocaleDateString('en', { weekday: 'narrow' }), xp: history[dateKey(d)] || 0 });
  }
  return days;
}
