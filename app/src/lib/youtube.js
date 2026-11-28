// The video id from any YouTube link people paste (watch?v=, youtu.be/, shorts/, embed/, live/, m. and music.), or a bare id.
// Plain regex, not URL(): React Native's URL has no searchParams. Returns null for anything else.
export function youtubeId(text) {
  const s = String(text || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})(?:[?&#/]|$)/i);
  return m ? m[1] : null;
}
