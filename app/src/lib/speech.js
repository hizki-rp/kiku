import { useMemo } from 'react';
import * as Speech from 'expo-speech';
import { useSession } from './session';

// Japanese text-to-speech for kana, words and sentences (phone TTS on native, speechSynthesis on web).
export function say(text, slow) {
  Speech.stop();
  sayAfter(text, slow);
}
// Same, but queued after whatever is speaking (e.g. the partner answering after your reply).
export const sayAfter = (text, slow) => Speech.speak(text, { language: 'ja-JP', rate: slow ? 0.6 : 0.9 });

// My words as a lookup set, plus a one-tap save of a word token ({ t, reading, romaji, meaning }).
// save() resolves to a short message for the screen; extra can add context, or { missed: true } for a quiz miss.
export function useSavedWords() {
  const { words, saveWord } = useSession();
  const saved = useMemo(() => new Set((words || []).map((w) => w.word)), [words]);
  const save = (w, extra = {}) => saveWord({ word: w.t, reading: w.reading, romaji: w.romaji, meaning: w.meaning, ...extra })
    .then(() => (extra.missed ? `${w.t} will come back in your review` : `Saved ${w.t} to My words`), (e) => e.message);
  return { saved, list: words || [], save };
}
