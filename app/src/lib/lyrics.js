// Lyric timing + validation. Pure functions, shared by the room screen and the admin editor.
// Format: { songId, lines: [{ line, start, end, jp, en, words: [{ t, reading, romaji, meaning, note?, start? }] }] }

// Each word starts at its own "start" if given, otherwise the line duration is spread evenly across words.
export function wordStarts(line) {
  const step = (line.end - line.start) / line.words.length;
  return line.words.map((w, i) => (typeof w.start === 'number' ? w.start : line.start + i * step));
}

// Which line is being sung at time t (seconds), how many of its words have started, and the next line to come.
// Outside a line's start–end (intro, instrumental breaks, outro) cur is -1, so screens show no stale text.
export function lyricAt(lines, t) {
  if (!lines?.length) return { cur: -1, sung: 0, next: -1 };
  const next = lines.findIndex((l) => l.start > t);
  const i = (next === -1 ? lines.length : next) - 1;     // the last line that has started
  if (i < 0 || t >= lines[i].end) return { cur: -1, sung: 0, next };
  return { cur: i, sung: wordStarts(lines[i]).filter((s) => s <= t).length, next };
}
// Seconds before a line starts that it appears as a preview during an instrumental break.
export const LEAD_IN = 2;

// Mirrors validate_lyrics() in api/index.php. Returns a list of problems (empty = valid).
export function validateLyrics(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.lines) || !d.lines.length) return ['"lines" must be a non-empty array'];
  const errs = [];
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  const str = (v) => typeof v === 'string' && v.trim() !== '';
  let prev = -1;
  d.lines.forEach((l, i) => {
    const n = `Line ${i + 1}`;
    if (!l || typeof l !== 'object') return errs.push(`${n}: must be an object`);
    if (!num(l.start) || !num(l.end) || l.end <= l.start) return errs.push(`${n}: needs numeric start < end`);
    if (l.start < prev) errs.push(`${n}: starts before the previous line`);
    prev = l.start;
    if (!str(l.jp)) errs.push(`${n}: "jp" is required`);
    if (typeof l.en !== 'string') errs.push(`${n}: "en" must be a string`);
    if (!Array.isArray(l.words) || !l.words.length) return errs.push(`${n}: "words" must be a non-empty array`);
    l.words.forEach((w, j) => {
      const wn = `${n} word ${j + 1}`;
      if (!w || !str(w.t)) return errs.push(`${wn}: "t" is required`);
      // reading / romaji / meaning / note are optional (imported lyrics fill them in later), but must be text
      for (const k of ['reading', 'romaji', 'meaning', 'note']) if (w[k] != null && typeof w[k] !== 'string') errs.push(`${wn} (${w.t}): "${k}" must be text`);
      if (w.start != null && (!num(w.start) || w.start < l.start || w.start >= l.end)) errs.push(`${wn}: "start" must be inside the line`);
    });
  });
  return errs;
}

export const mmss = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
