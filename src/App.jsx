import React, { useEffect, useMemo, useState } from 'react';
import { fetchCurriculum, postAttempt, postFlashcardReview, seed } from './lib/api.js';
import { speak, devanagariPart } from './lib/speech.js';
import {
  loadProgress, saveProgress, computeStreak, completeLesson, isUnitUnlocked,
  nextLesson, reviewFlashcard, dueFlashcards, checkExercise, searchPhrases,
  lastNDays, dateKey,
} from './lib/progress.js';
import { UPCOMING_UNITS, LANGUAGES, PHRASEBOOK } from './data/content.js';

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

export default function App() {
  const [view, setView] = useState('home');
  const [curriculum, setCurriculum] = useState(seed);
  const [source, setSource] = useState('seed');
  const [progress, setProgress] = useState(() => loadProgress());
  const [activeLesson, setActiveLesson] = useState(null);

  useEffect(() => { saveProgress(progress); }, [progress]);
  useEffect(() => {
    let alive = true;
    fetchCurriculum('ne').then(({ data, source: s }) => {
      if (alive) { setCurriculum(data); setSource(s); }
    });
    return () => { alive = false; };
  }, []);

  const units = useMemo(() => {
    const seeded = curriculum.units || [];
    const ids = new Set(seeded.map((u) => u.id));
    return [...seeded, ...UPCOMING_UNITS.filter((u) => !ids.has(u.id))]
      .sort((a, b) => (a.order || 99) - (b.order || 99));
  }, [curriculum]);

  const allWords = useMemo(
    () => units.flatMap((u) => (u.lessons || []).flatMap((l) => l.words || [])),
    [units],
  );
  const streak = computeStreak(progress.history);
  const todayXp = progress.history[dateKey()] || 0;
  const say = (text) => { if (progress.audio) speak(text, curriculum.language?.ttsLocale || 'ne-NP'); };
  const startLesson = (unit, lesson) => { setActiveLesson({ unit, lesson, nonce: Date.now() }); setView('lesson'); };

  const finishLesson = (lesson, score, total) => {
    const xpEarned = Math.max(2, Math.round((lesson.xp || 10) * (score / Math.max(total, 1))));
    setProgress((p) => completeLesson(p, lesson.id, score, total, xpEarned));
    postAttempt(lesson.id, { score, total, xp: xpEarned, at: new Date().toISOString() });
    return xpEarned;
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">व</span> VedaLearn</div>
        <div className="top-stats" aria-label="Your streak and XP">
          <span title="Day streak">🔥 {streak}</span>
          <span title="Total XP">⭐ {progress.xp} XP</span>
        </div>
      </header>

      <main className="main">
        {view === 'home' && (
          <Home units={units} progress={progress} setProgress={setProgress} streak={streak}
            todayXp={todayXp} source={source} onStart={startLesson} go={setView} say={say} />
        )}
        {view === 'path' && <Path units={units} progress={progress} onStart={startLesson} />}
        {view === 'lesson' && activeLesson && (
          <LessonPlayer key={activeLesson.nonce} unit={activeLesson.unit}
            lesson={activeLesson.lesson} roman={progress.roman} say={say}
            onFinish={finishLesson} onExit={() => setView('path')} go={setView} />
        )}
        {view === 'flashcards' && (
          <Flashcards words={allWords} progress={progress} setProgress={setProgress} say={say} />
        )}
        {view === 'phrasebook' && <Phrasebook roman={progress.roman} say={say} />}
        {view === 'progress' && (
          <ProgressView progress={progress} setProgress={setProgress} streak={streak} words={allWords} />
        )}
      </main>

      <nav className="bottomnav" aria-label="Main">
        {[['home', '🏠', 'Home'], ['path', '🗺️', 'Path'], ['flashcards', '🃏', 'Cards'],
          ['phrasebook', '📖', 'Phrases'], ['progress', '📈', 'Progress']].map(([id, icon, label]) => (
          <button key={id} className={view === id || (id === 'path' && view === 'lesson') ? 'active' : ''}
            onClick={() => setView(id)} aria-current={view === id ? 'page' : undefined}>
            <span aria-hidden="true">{icon}</span>{label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function GoalRing({ todayXp, goal }) {
  const pct = Math.min(100, Math.round((todayXp / Math.max(goal, 1)) * 100));
  const r = 34; const c = 2 * Math.PI * r;
  return (
    <div className="goal-ring" role="img" aria-label={`Daily goal: ${todayXp} of ${goal} XP`}>
      <svg viewBox="0 0 84 84" width="84" height="84">
        <circle cx="42" cy="42" r={r} className="ring-bg" />
        <circle cx="42" cy="42" r={r} className="ring-fg" strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100} />
      </svg>
      <div className="ring-label"><strong>{todayXp}/{goal}</strong><span>XP today</span></div>
    </div>
  );
}

function Home({ units, progress, setProgress, streak, todayXp, source, onStart, go, say }) {
  const next = nextLesson(units, progress.completedLessons);
  const due = dueFlashcards(
    units.flatMap((u) => (u.lessons || []).flatMap((l) => l.words || [])), progress.flashcards).length;
  return (
    <section>
      <p className="eyebrow">नेपाली · Nepali A1</p>
      <h1>नमस्ते! Ready to learn?</h1>
      <p className="lede">Learn Nepal&apos;s local languages the way people actually speak them — five minutes at a time.</p>

      <div className="card hero">
        <GoalRing todayXp={todayXp} goal={progress.dailyGoal} />
        <div>
          <p className="hero-stat">🔥 {streak}-day streak · ⭐ {progress.xp} XP</p>
          <label className="goal-picker">Daily goal
            <select value={progress.dailyGoal} aria-label="Daily XP goal"
              onChange={(e) => setProgress((p) => ({ ...p, dailyGoal: Number(e.target.value) }))}>
              {[10, 20, 30, 50].map((g) => <option key={g} value={g}>{g} XP</option>)}
            </select>
          </label>
          <p className="muted">{todayXp >= progress.dailyGoal ? 'Goal smashed for today 🎉' : `${progress.dailyGoal - todayXp} XP to today's goal`}</p>
        </div>
      </div>

      {next && (
        <div className="card continue">
          <p className="eyebrow">{next.replay ? 'All caught up — replay' : 'Continue'} · {next.unit.level} Unit {next.unit.order}: {next.unit.title}</p>
          <h2>{next.lesson.title}</h2>
          <p className="muted">{(next.lesson.words || []).length} new words · {(next.lesson.exercises || []).length} exercises · +{next.lesson.xp || 10} XP</p>
          <button className="btn primary big" onClick={() => onStart(next.unit, next.lesson)}>
            {next.replay ? '↻ Replay lesson' : '▶ Continue lesson'}
          </button>
        </div>
      )}

      <div className="quick-grid">
        <button className="card quick" onClick={() => go('flashcards')}>🃏<strong>Flashcards</strong><span>{due} due today</span></button>
        <button className="card quick" onClick={() => go('phrasebook')}>📖<strong>Phrasebook</strong><span>Market, bus, emergency…</span></button>
      </div>

      <h2 className="section-title">Language</h2>
      <div className="lang-grid" aria-label="Choose a language">
        {LANGUAGES.map((lang) => (
          <button key={lang.code} disabled={!lang.available}
            className={`lang ${progress.language === lang.code ? 'selected' : ''}`}
            onClick={() => setProgress((p) => ({ ...p, language: lang.code }))}>
            <span className="devanagari">{lang.nativeName}</span>
            <span>{lang.name}</span>
            {!lang.available && <span className="soon">Coming soon</span>}
          </button>
        ))}
      </div>

      <h2 className="section-title">Settings</h2>
      <div className="card settings">
        <Toggle label="Romanisation helper (namaste)" checked={progress.roman}
          onChange={(v) => setProgress((p) => ({ ...p, roman: v }))} />
        <Toggle label="Audio pronunciation" checked={progress.audio}
          onChange={(v) => setProgress((p) => ({ ...p, audio: v }))} />
        <button className="btn ghost" onClick={() => say('नमस्ते, तपाईं कस्तो हुनुहुन्छ?')}>🔊 Test Nepali voice</button>
        <p className="muted small">{source === 'api' ? 'Connected to VedaLearn API.' : 'Offline mode — bundled Nepali A1 lessons. Progress is saved on this device.'}</p>
      </div>
    </section>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden="true" />
    </label>
  );
}

function Path({ units, progress, onStart }) {
  return (
    <section>
      <p className="eyebrow">A1 → A2 → B1</p>
      <h1>Your path</h1>
      <div className="path">
        {units.map((unit, i) => {
          const unlocked = isUnitUnlocked(units, i, progress.completedLessons) && unit.lessons?.length > 0;
          const done = unit.lessons?.length > 0 && unit.lessons.every((l) => progress.completedLessons[l.id]);
          return (
            <article key={unit.id} className={`card unit ${unlocked ? '' : 'locked'}`}>
              <div className="unit-head">
                <span className="unit-node" aria-hidden="true">{done ? '✓' : unlocked ? unit.order : '🔒'}</span>
                <div>
                  <h2>{unit.level} · Unit {unit.order}: {unit.title}</h2>
                  <p className="muted">{unit.subtitle}</p>
                </div>
              </div>
              {unit.lessons?.length ? unit.lessons.map((lesson) => {
                const record = progress.completedLessons[lesson.id];
                return (
                  <button key={lesson.id} className="lesson-row" disabled={!unlocked}
                    onClick={() => onStart(unit, lesson)}>
                    <span>{record ? '✅' : '▶️'} {lesson.title}</span>
                    <span className="muted">{record ? `${record.score}/${record.total} · replay` : `+${lesson.xp || 10} XP`}</span>
                  </button>
                );
              }) : <p className="muted">Lessons coming soon — finish the units above to unlock the road ahead.</p>}
              {!unlocked && unit.lessons?.length > 0 && <p className="muted">Finish the previous unit to unlock.</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function LessonPlayer({ unit, lesson, roman, say, onFinish, onExit, go }) {
  const exercises = lesson.exercises || [];
  const [step, setStep] = useState(-1);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [earned, setEarned] = useState(null);

  const answer = (ok, explanation) => {
    if (feedback) return;
    if (ok) setScore((s) => s + 1);
    setFeedback({ ok, text: explanation });
  };
  const next = () => {
    setFeedback(null);
    if (step + 1 >= exercises.length) {
      setEarned(onFinish(lesson, score, exercises.length));
      setStep(exercises.length);
    } else setStep(step + 1);
  };

  if (step === -1) {
    return (
      <section>
        <button className="btn ghost" onClick={onExit}>← Path</button>
        <p className="eyebrow">{unit.title}</p>
        <h1>{lesson.title}</h1>
        <p className="lede">Meet the words first. Tap 🔊 to hear each one.</p>
        <div className="word-list">
          {(lesson.words || []).map((w) => (
            <div key={w.devanagari} className="card word">
              <span className="devanagari big-dev">{w.devanagari}</span>
              {roman && <span className="roman">{w.roman}</span>}
              <span>{w.english}</span>
              <button className="btn icon" aria-label={`Listen to ${w.devanagari}`} onClick={() => say(w.devanagari)}>🔊</button>
            </div>
          ))}
        </div>
        <button className="btn primary big sticky-cta" onClick={() => setStep(0)}>Start exercises →</button>
      </section>
    );
  }

  if (step >= exercises.length) {
    return (
      <section className="done">
        <div className="done-emoji" aria-hidden="true">🎉</div>
        <h1>धेरै राम्रो! Well done</h1>
        <p className="lede">You scored {score}/{exercises.length} and earned <strong>+{earned} XP</strong>.</p>
        {(lesson.dialogue || []).length > 0 && (
          <>
            <h2 className="section-title">Mini-dialogue</h2>
            <div className="card dialogue">
              {lesson.dialogue.map((line, i) => (
                <p key={i}><strong>{line.speaker}:</strong> <span className="devanagari">{line.devanagari}</span>
                  {roman && <span className="roman"> {line.roman}</span>}
                  <span className="muted"> — {line.english}</span>
                  <button className="btn icon" aria-label="Listen" onClick={() => say(line.devanagari)}>🔊</button></p>
              ))}
            </div>
          </>
        )}
        <div className="cta-row">
          <button className="btn primary big" onClick={onExit}>Back to path</button>
          <button className="btn big" onClick={() => go('flashcards')}>🃏 Review flashcards</button>
        </div>
      </section>
    );
  }

  const exercise = exercises[step];
  return (
    <section>
      <div className="player-head">
        <button className="btn ghost" onClick={onExit} aria-label="Exit lesson">✕</button>
        <div className="progress-bar" role="progressbar" aria-valuenow={step + 1} aria-valuemax={exercises.length}>
          <div style={{ width: `${((step + (feedback ? 1 : 0)) / exercises.length) * 100}%` }} />
        </div>
        <span className="muted">{step + 1}/{exercises.length}</span>
      </div>
      <Exercise key={step} exercise={exercise} roman={roman} say={say}
        answered={!!feedback} onAnswer={answer} />
      {feedback && (
        <div className={`feedback ${feedback.ok ? 'ok' : 'bad'}`} role="status">
          <p>{feedback.ok ? '✅ Correct!' : '💪 Not quite.'} {feedback.text}</p>
          <button className="btn primary big" onClick={next}>
            {step + 1 >= exercises.length ? 'Finish lesson' : 'Next →'}
          </button>
        </div>
      )}
    </section>
  );
}

function Exercise({ exercise, roman, say, answered, onAnswer }) {
  if (exercise.type === 'match') return <MatchExercise exercise={exercise} say={say} onAnswer={onAnswer} />;
  if (exercise.type === 'build_sentence') return <BuildExercise exercise={exercise} say={say} answered={answered} onAnswer={onAnswer} />;

  const promptDev = devanagariPart(exercise.prompt || exercise.sentence || '');
  const titles = {
    listen_choose: 'Listen and choose',
    fill_blank: 'Fill the blank',
    choose_translation: 'Choose the translation',
  };
  return (
    <div>
      <p className="eyebrow">{titles[exercise.type] || 'Exercise'}</p>
      {exercise.type === 'fill_blank' ? (
        <>
          <p className="devanagari prompt-dev">{exercise.sentence}</p>
          <p className="muted">{exercise.english}</p>
        </>
      ) : (
        <>
          <p className="prompt-text">{exercise.prompt}</p>
          <button className="btn listen" onClick={() => say(promptDev)}>🔊 Listen</button>
        </>
      )}
      <div className="options">
        {exercise.options.map((option, i) => (
          <button key={option} className="option" disabled={answered}
            onClick={() => {
              const ok = checkExercise(exercise, i);
              onAnswer(ok, ok ? '' : `The answer is “${exercise.options[exercise.answer]}”.`);
              if (exercise.type === 'fill_blank') say(exercise.sentence.replace('___', exercise.options[exercise.answer]));
            }}>
            <span className={/[\u0900-\u097F]/.test(option) ? 'devanagari' : ''}>{option}</span>
          </button>
        ))}
      </div>
      {roman && exercise.type === 'choose_translation' && <p className="muted small">Tip: tap Listen and say it out loud before answering.</p>}
    </div>
  );
}

function MatchExercise({ exercise, say, onAnswer }) {
  const [left, setLeft] = useState(null);
  const [matched, setMatched] = useState([]);
  const [wrong, setWrong] = useState(null);
  const rights = useMemo(() => shuffle(exercise.pairs.map((p) => p[1])), [exercise]);
  const mistakes = React.useRef(0);

  const pickRight = (right) => {
    if (!left || matched.includes(left)) return;
    const pair = exercise.pairs.find((p) => p[0] === left);
    if (pair[1] === right) {
      say(left);
      const now = [...matched, left];
      setMatched(now); setLeft(null); setWrong(null);
      if (now.length === exercise.pairs.length) {
        onAnswer(mistakes.current === 0, mistakes.current ? 'All matched — a couple of retries, and that is how it sticks.' : 'Perfect matching!');
      }
    } else {
      mistakes.current += 1;
      setWrong(right);
    }
  };

  return (
    <div>
      <p className="eyebrow">Match the pairs</p>
      <p className="prompt-text">Tap a Nepali word, then its meaning.</p>
      <div className="match-grid">
        <div>
          {exercise.pairs.map(([dev]) => (
            <button key={dev} disabled={matched.includes(dev)}
              className={`option devanagari ${left === dev ? 'selected' : ''} ${matched.includes(dev) ? 'matched' : ''}`}
              onClick={() => { setLeft(dev); say(dev); }}>{dev}</button>
          ))}
        </div>
        <div>
          {rights.map((right) => {
            const done = exercise.pairs.some(([d, e]) => e === right && matched.includes(d));
            return (
              <button key={right} disabled={done}
                className={`option ${done ? 'matched' : ''} ${wrong === right ? 'shake' : ''}`}
                onClick={() => pickRight(right)}>{right}</button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function BuildExercise({ exercise, say, answered, onAnswer }) {
  const [built, setBuilt] = useState([]);
  const tiles = useMemo(() => shuffle(exercise.tiles), [exercise]);
  const usedCount = (tile) => built.filter((t) => t === tile).length;
  const tileTotal = (tile) => tiles.filter((t) => t === tile).length;

  return (
    <div>
      <p className="eyebrow">Build the sentence</p>
      <p className="prompt-text">“{exercise.english}”</p>
      <div className="build-zone" aria-live="polite">
        {built.length ? built.map((tile, i) => (
          <button key={i} className="tile built devanagari" disabled={answered}
            onClick={() => setBuilt(built.filter((_, j) => j !== i))}>{tile}</button>
        )) : <span className="muted">Tap the words in order…</span>}
      </div>
      <div className="tiles">
        {tiles.map((tile, i) => (
          <button key={`${tile}-${i}`} className="tile devanagari"
            disabled={answered || usedCount(tile) >= tileTotal(tile)}
            onClick={() => { setBuilt([...built, tile]); say(tile); }}>{tile}</button>
        ))}
      </div>
      <button className="btn primary big" disabled={!built.length || answered}
        onClick={() => {
          const ok = checkExercise(exercise, built);
          say(exercise.answer.join(' '));
          onAnswer(ok, ok ? '' : `It is: ${exercise.answer.join(' ')}`);
        }}>Check</button>
    </div>
  );
}

function Flashcards({ words, progress, setProgress, say }) {
  const [queue, setQueue] = useState(() => shuffle(dueFlashcards(words, progress.flashcards)));
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const card = queue[0];

  const review = (know) => {
    setProgress((p) => reviewFlashcard(p, card.devanagari, know));
    postFlashcardReview(card.devanagari, know);
    setReviewed((r) => r + 1);
    setFlipped(false);
    setQueue((q) => (know ? q.slice(1) : [...q.slice(1), q[0]]));
  };

  if (!words.length) return <p className="lede">Finish a lesson first — its words become your flashcards.</p>;
  if (!card) {
    return (
      <section className="done">
        <div className="done-emoji" aria-hidden="true">🌿</div>
        <h1>All caught up!</h1>
        <p className="lede">{reviewed ? `You reviewed ${reviewed} card${reviewed > 1 ? 's' : ''}. ` : ''}Nothing is due right now — spaced repetition will bring words back just before you forget them (1 → 3 → 7 → 16 → 35 days).</p>
        <button className="btn primary big" onClick={() => setQueue(shuffle(words))}>Practice all {words.length} words anyway</button>
      </section>
    );
  }
  const meta = progress.flashcards[card.devanagari];
  return (
    <section>
      <p className="eyebrow">Flashcards · {queue.length} in this session</p>
      <h1>Do you know this word?</h1>
      <button className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)}
        aria-label={flipped ? 'Hide meaning' : 'Reveal meaning'}>
        <span className="devanagari flash-dev">{card.devanagari}</span>
        {progress.roman && <span className="roman">{card.roman}</span>}
        {flipped ? (
          <>
            <span className="flash-meaning">{card.english}</span>
            {card.example && <span className="muted"><span className="devanagari">{card.example.devanagari}</span> — {card.example.english}</span>}
          </>
        ) : <span className="muted">Tap to reveal meaning</span>}
        {meta && <span className="muted small">Seen {meta.seen}× · next review {meta.due}</span>}
      </button>
      <div className="cta-row">
        <button className="btn icon big" aria-label="Listen" onClick={() => say(card.devanagari)}>🔊</button>
        <button className="btn danger big" onClick={() => review(false)}>✗ Don&apos;t know</button>
        <button className="btn primary big" onClick={() => review(true)}>✓ Know it</button>
      </div>
    </section>
  );
}

function Phrasebook({ roman, say }) {
  const [query, setQuery] = useState('');
  const packs = searchPhrases(PHRASEBOOK, query);
  return (
    <section>
      <p className="eyebrow">Real-life Nepali</p>
      <h1>Phrasebook</h1>
      <input className="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
        placeholder="Search: taxi, महँगो, cheaper…" aria-label="Search phrases" />
      {packs.length === 0 && <p className="lede">No phrases match “{query}”.</p>}
      {packs.map((pack) => (
        <article key={pack.id} className="card pack">
          <h2>{pack.icon} {pack.title}</h2>
          {pack.phrases.map((phrase) => (
            <div key={phrase.devanagari} className="phrase">
              <div>
                <p className="devanagari phrase-dev">{phrase.devanagari}</p>
                {roman && <p className="roman">{phrase.roman}</p>}
                <p className="muted">{phrase.english}</p>
              </div>
              <button className="btn icon" aria-label={`Listen: ${phrase.english}`} onClick={() => say(phrase.devanagari)}>🔊</button>
            </div>
          ))}
        </article>
      ))}
    </section>
  );
}

function ProgressView({ progress, setProgress, streak, words }) {
  const week = lastNDays(progress.history, 7);
  const max = Math.max(10, ...week.map((d) => d.xp));
  const calendar = lastNDays(progress.history, 28);
  const known = words.filter((w) => (progress.flashcards[w.devanagari]?.known || 0) > 0).length;
  const accuracy = progress.attempts ? Math.round((progress.correct / progress.attempts) * 100) : null;
  return (
    <section>
      <p className="eyebrow">तपाईंको प्रगति</p>
      <h1>Your progress</h1>
      <div className="stat-grid">
        <div className="card stat"><strong>🔥 {streak}</strong><span>day streak</span></div>
        <div className="card stat"><strong>⭐ {progress.xp}</strong><span>total XP</span></div>
        <div className="card stat"><strong>{known}/{words.length}</strong><span>words known</span></div>
        <div className="card stat"><strong>{accuracy === null ? '—' : `${accuracy}%`}</strong><span>accuracy</span></div>
      </div>

      <h2 className="section-title">XP this week</h2>
      <div className="card chart" role="img" aria-label={`XP per day: ${week.map((d) => d.xp).join(', ')}`}>
        {week.map((day) => (
          <div key={day.date} className="bar-col">
            <span className="bar-value">{day.xp || ''}</span>
            <div className="bar" style={{ height: `${Math.max(4, (day.xp / max) * 110)}px` }} />
            <span className="muted">{day.label}</span>
          </div>
        ))}
      </div>

      <h2 className="section-title">Streak calendar · last 28 days</h2>
      <div className="card calendar">
        {calendar.map((day) => (
          <span key={day.date} title={`${day.date}: ${day.xp} XP`}
            className={`cal-day ${day.xp > 0 ? 'on' : ''} ${day.date === dateKey() ? 'today' : ''}`}>
            {Number(day.date.slice(8))}
          </span>
        ))}
      </div>

      <h2 className="section-title">Settings</h2>
      <div className="card settings">
        <Toggle label="Romanisation helper" checked={progress.roman}
          onChange={(v) => setProgress((p) => ({ ...p, roman: v }))} />
        <Toggle label="Audio pronunciation" checked={progress.audio}
          onChange={(v) => setProgress((p) => ({ ...p, audio: v }))} />
        <label className="goal-picker">Daily goal
          <select value={progress.dailyGoal} aria-label="Daily XP goal"
            onChange={(e) => setProgress((p) => ({ ...p, dailyGoal: Number(e.target.value) }))}>
            {[10, 20, 30, 50].map((g) => <option key={g} value={g}>{g} XP</option>)}
          </select>
        </label>
      </div>
    </section>
  );
}
