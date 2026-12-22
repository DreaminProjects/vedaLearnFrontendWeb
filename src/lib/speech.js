// $0 audio: browser speechSynthesis, Nepali voice when available.
export function speak(text, locale = 'ne-NP') {
  if (!text || typeof window === 'undefined' || !window.speechSynthesis) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = locale;
    utter.rate = 0.85; // a touch slow for learners
    const voice = window.speechSynthesis.getVoices()
      .find((v) => v.lang?.toLowerCase().startsWith(locale.slice(0, 2)));
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

/** Pull the Devanagari part out of a mixed prompt like "What does नमस्ते mean?" */
export function devanagariPart(text = '') {
  const match = text.match(/[\u0900-\u097F][\u0900-\u097F\s।?!,]*/);
  return match ? match[0].trim() : text;
}
