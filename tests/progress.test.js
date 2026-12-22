import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  defaultProgress, computeStreak, completeLesson, isUnitUnlocked, nextLesson,
  reviewFlashcard, dueFlashcards, checkExercise, searchPhrases, lastNDays, dateKey,
} from '../src/lib/progress.js';
import { devanagariPart } from '../src/lib/speech.js';
import { PHRASEBOOK, UPCOMING_UNITS } from '../src/data/content.js';

const seed = JSON.parse(readFileSync(new URL('../src/data/nepali-a1-seed.json', import.meta.url)));
const units = [...seed.units, ...UPCOMING_UNITS];
const today = new Date(2026, 11, 22); // 2026-12-22 local

test('seed has two playable A1 units with all five exercise types', () => {
  assert.equal(seed.language.code, 'ne');
  assert.equal(seed.units.length, 2);
  const types = new Set(seed.units.flatMap((u) => u.lessons.flatMap((l) => l.exercises.map((e) => e.type))));
  assert.deepEqual([...types].sort(), ['build_sentence', 'choose_translation', 'fill_blank', 'listen_choose', 'match']);
  for (const unit of seed.units) for (const lesson of unit.lessons) {
    assert.ok(lesson.words.length >= 8);
    assert.ok(lesson.phrases.length >= 4);
    assert.ok(lesson.dialogue.length >= 3);
  }
});

test('streak counts consecutive days ending today or yesterday', () => {
  assert.equal(computeStreak({}, today), 0);
  assert.equal(computeStreak({ '2026-12-22': 10, '2026-12-21': 10, '2026-12-20': 5 }, today), 3);
  assert.equal(computeStreak({ '2026-12-21': 10, '2026-12-20': 5 }, today), 2);
  assert.equal(computeStreak({ '2026-12-22': 10, '2026-12-20': 5 }, today), 1);
});

test('completing a lesson awards XP, records history, replay earns half', () => {
  const p1 = completeLesson(defaultProgress(), 'ne-a1-u1-l1', 5, 5, 10, today);
  assert.equal(p1.xp, 10);
  assert.equal(p1.history[dateKey(today)], 10);
  assert.equal(p1.completedLessons['ne-a1-u1-l1'].score, 5);
  const p2 = completeLesson(p1, 'ne-a1-u1-l1', 3, 5, 10, today);
  assert.equal(p2.xp, 15); // half XP on replay
  assert.equal(p2.completedLessons['ne-a1-u1-l1'].score, 5); // best score kept
  assert.equal(p2.attempts, 10);
  assert.equal(p2.correct, 8);
});

test('units unlock sequentially; upcoming units stay locked', () => {
  assert.equal(isUnitUnlocked(units, 0, {}), true);
  assert.equal(isUnitUnlocked(units, 1, {}), false);
  const done1 = { 'ne-a1-u1-l1': { score: 5, total: 5 } };
  assert.equal(isUnitUnlocked(units, 1, done1), true);
  assert.equal(isUnitUnlocked(units, 2, done1), false);
  assert.equal(nextLesson(units, {}).lesson.id, 'ne-a1-u1-l1');
  assert.equal(nextLesson(units, done1).lesson.id, 'ne-a1-u2-l1');
  const allDone = { ...done1, 'ne-a1-u2-l1': { score: 5, total: 5 } };
  assert.equal(nextLesson(units, allDone).replay, true);
});

test('flashcard SRS intervals advance 1→3→7 and reset on dont-know', () => {
  let p = defaultProgress();
  p = reviewFlashcard(p, 'नमस्ते', true, today);
  assert.equal(p.flashcards['नमस्ते'].due, '2026-12-25'); // box 1 = 3 days
  p = reviewFlashcard(p, 'नमस्ते', true, today);
  assert.equal(p.flashcards['नमस्ते'].due, '2026-12-29'); // box 2 = 7 days
  p = reviewFlashcard(p, 'नमस्ते', false, today);
  assert.equal(p.flashcards['नमस्ते'].box, 0);
  assert.equal(p.flashcards['नमस्ते'].due, '2026-12-23'); // tomorrow
  assert.equal(p.flashcards['नमस्ते'].seen, 3);
});

test('due flashcards include new words, exclude future reviews', () => {
  const words = seed.units[0].lessons[0].words;
  assert.equal(dueFlashcards(words, {}, today).length, words.length);
  const cards = { 'नमस्ते': { box: 1, due: '2026-12-25', seen: 1, known: 1 } };
  assert.equal(dueFlashcards(words, cards, today).length, words.length - 1);
});

test('exercise checking covers choice and build-sentence', () => {
  const [listen, , fill, build, translate] = seed.units[0].lessons[0].exercises;
  assert.equal(checkExercise(listen, 0), true);
  assert.equal(checkExercise(listen, 1), false);
  assert.equal(checkExercise(fill, fill.answer), true);
  assert.equal(checkExercise(build, ['म', 'सन्चै', 'छु']), true);
  assert.equal(checkExercise(build, ['छु', 'म', 'सन्चै']), false);
  assert.equal(checkExercise(translate, translate.answer), true);
});

test('phrasebook search matches English, roman and Devanagari', () => {
  assert.ok(searchPhrases(PHRASEBOOK, 'taxi').length >= 1);
  assert.ok(searchPhrases(PHRASEBOOK, 'mahango')[0].phrases.some((p) => p.devanagari.includes('महँगो')));
  assert.ok(searchPhrases(PHRASEBOOK, 'अस्पताल').length >= 1);
  assert.equal(searchPhrases(PHRASEBOOK, 'zzzz').length, 0);
  assert.equal(searchPhrases(PHRASEBOOK, '').length, PHRASEBOOK.length);
});

test('lastNDays and devanagari extraction', () => {
  const week = lastNDays({ '2026-12-22': 20 }, 7, today);
  assert.equal(week.length, 7);
  assert.equal(week[6].xp, 20);
  assert.equal(devanagariPart('What does नमस्ते mean?'), 'नमस्ते');
  assert.equal(devanagariPart('फेरि भेटौंला।'), 'फेरि भेटौंला।');
});
