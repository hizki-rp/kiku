// Run: npm test   (plain node, no framework). Every way people paste a YouTube link.
import assert from 'node:assert';
import { youtubeId } from './youtube.js';

const ID = 'dQw4w9WgXcQ';
for (const link of [
  `https://www.youtube.com/watch?v=${ID}`, `https://youtube.com/watch?v=${ID}&t=42s`, `youtube.com/watch?feature=share&v=${ID}`,
  `https://youtu.be/${ID}`, `https://youtu.be/${ID}?si=abc123`, `https://www.youtube.com/shorts/${ID}`, `https://m.youtube.com/watch?v=${ID}`,
  `https://music.youtube.com/watch?v=${ID}&list=RD${ID}`, `https://www.youtube.com/embed/${ID}`, `https://www.youtube-nocookie.com/embed/${ID}?rel=0`,
  `https://www.youtube.com/live/${ID}`, `  ${ID}  `, `HTTPS://WWW.YOUTUBE.COM/watch?v=${ID}`,
]) assert.equal(youtubeId(link), ID, link);
for (const bad of ['', 'hello', 'https://www.youtube.com/channel/UC123', `https://example.com/watch?v=${ID}`, `https://youtu.be/${ID}x`,
  'https://www.youtube.com/watch?v=short', `https://evil.com/youtube.com/watch?v=${ID}`, null]) assert.equal(youtubeId(bad), null, String(bad));
console.log('ok');
