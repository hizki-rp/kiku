# Tomoshibi: product ideas and roadmap notes

Saved from the product owner's brief (2026-11-26). This is the source list to come back to. What's built and what's skipped is tracked at the end.

## Core loop (keep it strong)
Missed or tapped words flow into one SRS queue. Rooms make this a different product: solo study plus social practice is what Duolingo can't do.

## 1. Make rooms a learning feature, not a hangout
Beginner voice rooms go quiet because nobody knows what to say, so give rooms structure.
- **Room types:** Karaoke, Roleplay Partner, Study Together, Free Chat. In Roleplay Partner, two learners take the roles from the ramen-ya or konbini scenarios, so a human replaces the rule-based bot.
- **Rooms feed the SRS:** a "save line" button during karaoke or chat that sends the lyric or phrase to My Words with its context.
- **Level tags:** N5-only rooms so beginners aren't intimidated.
- **Scheduled sessions:** "Friday night N5 karaoke" beats hoping people happen to be online. Empty rooms are the biggest risk, so gather users at set times.
- **Safety:** mute, block, report, host controls and kick. Voice is opt-in. Build this before launch.

## 2. Technical points for rooms
- **Karaoke sync:** don't stream audio. Each client plays the track locally, the host broadcasts a timestamp, and clients correct drift every few seconds. (Already how Tomoshibi works.)
- **Voice:** peer-to-peer WebRTC works for about 4–6 people. Beyond that, use an SFU (LiveKit). TURN servers are needed for strict networks either way.
- **Network:** test on mobile data and on slow connections.
- **Accounts:** rooms need a backend, so add auth and cloud-synced SRS together. That also fixes the localStorage-wipe problem.

## 3. Content is the real bottleneck
- Everything is N5, and a few songs and stories get used up quickly. Add N4, plus a pipeline for producing stories and songs.
- Spread the N5 vocabulary across about 15 songs. Original songs avoid licensing problems and are the differentiator.
- **Copyright:** local pasted lyrics are low risk, but sharing copyrighted songs in rooms is not. Keep room karaoke to original or licensed tracks.

## 4. Quality of the learning features
- **Pitch feedback:** use a real pitch detector (YIN or autocorrelation) and real pitch-accent data. Noisy feedback teaches the wrong thing.
- **Shadowing score:** run SpeechRecognition on the recording and compare it to the target text.
- **Roleplay:** rule-based matching feels rigid. Add an optional LLM mode with bring-your-own-key, or human partners in rooms.
- **Progress map:** "you know X of the N5 words, Y% of the way to N4", with a mock-test mode. A clear goal beats streaks.

## 5. Retention and distribution
- Installable PWA with reminders.
- Streak freeze, and a "study with a friend" streak.
- Test with 5–10 real learners before building more: where do they get stuck, and do they come back the next day?
- Suggested order: accounts, then a small set of scheduled rooms with safety controls, then N4 content.

## Second set of ideas

### Learning features still missing
- **Grammar path:** short grammar points (は vs が, particles, て-form), each linking to the stories and roleplay lines where the pattern appears.
- **Writing practice:** kana and kanji stroke order with a canvas to trace, using KanjiVG data. Works offline.
- **Sentence building:** after a story, the learner writes one sentence with a saved word, graded by the mistake linter.
- **Number, time and counter drills:** prices, dates, counters (一つ, 三人). These fit the konbini and ramen scenarios.
- **Minimal-pair listening:** じゅう/じゅ, おばさん/おばあさん, long and short vowels, っ.
- **Placement test:** about 3 minutes on first launch, so advanced users don't bounce off N5 content.

### Smarter use of what exists
- **Weak-spot dashboard:** the kana, particles and kanji the learner misses most, plus a custom drill built from them.
- **Adaptive session builder:** a "3-minute session" that mixes due reviews, one listening item and one speaking item.
- **Interleaving:** mix word types in review.
- **More review modes:** typed answers, audio-only recognition, and "which sentence sounds natural?"

### Rooms, deeper
- **Duets and role assignment:** split karaoke lines between singers.
- **Post-session recap:** the lines you sang or said, with one tap to save the ones you struggled with.
- **Language exchange matching:** a Japanese learner paired with a native speaker learning English, 15 minutes per language.
- **Lightweight reputation:** badges for hosting or helping.
- **Text-only fallback:** join, listen and type, for learners too anxious to speak.

### Product and business
- **The wedge:** "learn Japanese through songs and singing with friends". Lead with it in the name, store listing and demos.
- **Shareable moments:** cards like "I sang my first full song in Japanese."
- **Monetization:** keep core learning free. Charge for cloud sync, private rooms, extra song packs, or AI roleplay credits. No hearts or limits.
- **Creator content:** teachers and musicians publish song packs (lyrics, timestamps, vocabulary) for a revenue share.

### Engineering quality
- **Analytics:** privacy-friendly and event-based (session started, review completed, room joined, day-2 return).
- **Data model:** a versioned schema for SRS data, so migrations and cloud sync don't break decks.
- **Accessibility:** text size, high contrast, no audio-only critical paths, keyboard support.
- **Performance:** lazy-load song and story data.
- **Tests:** for the SRS and conjugation logic.

### If only three
1. Weak-spot dashboard plus adaptive session builder.
2. Placement test plus grammar path.
3. Language exchange matching in rooms.

## Constraints from the product owner
- The app ships on the Play Store to anyone. Keep the install small: heavy processing (e.g. Whisper lyric sync) runs once on an admin's PC or a server, never in the app.
- Prefer simplicity over piling on features. Design as an expert UI/UX designer and Japanese teacher would.
