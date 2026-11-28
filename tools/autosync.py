"""Auto-sync a song's lyrics to its vocals: every word gets the time it is actually sung.

How: Whisper transcribes the vocal track with word timestamps, both the transcript and the lyrics are turned into
hiragana, and the two are matched in order character by character (so a misheard word or a different kanji doesn't
break it). Each lyric word takes the time of its matched characters; words between matches are spread by length.
Lines that never appear in the recording (e.g. lyrics of the full song on a short cut) are dropped and listed.
English lines can't be matched against a Japanese transcript, so one sitting between two sung lines is placed in the gap
between them (its words spread by length) instead of being dropped.

Setup (once):  python -m venv venv && venv/Scripts/pip install torch --index-url https://download.pytorch.org/whl/cpu
               venv/Scripts/pip install stable-ts av pykakasi
Use:           venv/Scripts/python tools/autosync.py --api https://your-site/api --song 10        → 10.synced.json
               venv/Scripts/python tools/autosync.py vocal.mp3 lyrics.json                       → lyrics.synced.json
Then load the .synced.json in /admin → the song → Lyrics, check it in the preview, and Publish.
Or add --upload with TOMOSHIBI_USER / TOMOSHIBI_PASSWORD (an admin) set, to publish it straight away.
"""
import argparse, json, os, re, sys, tempfile, urllib.parse, urllib.request

KEEP = re.compile(r'[ぁ-ゖa-z0-9]')
JAPANESE = re.compile(r'[ぁ-ゖァ-ヶ一-龯々]')


def hira(s):
    """Katakana → hiragana, lowercase, keep only kana/latin/digits (what we match on)."""
    s = ''.join(chr(ord(ch) - 0x60) if 'ァ' <= ch <= 'ヶ' else ch for ch in s.lower())
    return ''.join(KEEP.findall(s))


def load_audio(path):
    """Any audio file → 16 kHz mono float32 (what Whisper expects). PyAV bundles its own decoder, no ffmpeg needed."""
    import av, numpy as np
    out = []
    with av.open(path) as f:
        rs = av.AudioResampler(format='flt', layout='mono', rate=16000)
        for frame in f.decode(audio=0):
            out += [r.to_ndarray().reshape(-1) for r in rs.resample(frame)]
        out += [r.to_ndarray().reshape(-1) for r in rs.resample(None)]
    return np.concatenate(out)


def transcript_chars(result, kks):
    """Whisper words → [(kana char, start, end)], each word's time split evenly over its kana."""
    chars = []
    for seg in result.segments:
        for w in seg.words:
            k = hira(''.join(x['hira'] for x in kks.convert(w.word)))
            for i, ch in enumerate(k):
                span = (w.end - w.start) / len(k)
                chars.append((ch, w.start + i * span, w.start + (i + 1) * span))
    return chars


def align(a, b):
    """Global alignment of two strings (match +2, mismatch/gap -1, free gaps at b's ends). Returns {i_in_a: j_in_b} for matches."""
    n, m = len(a), len(b)
    score = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        score[i][0] = -i
    for i in range(1, n + 1):
        ai, row, prev = a[i - 1], score[i], score[i - 1]
        for j in range(1, m + 1):
            row[j] = max(prev[j - 1] + (2 if ai == b[j - 1] else -1), prev[j] - 1, row[j - 1] - 1)
    # free trailing gap in b: end anywhere on the last row
    i, j = n, max(range(m + 1), key=lambda j: score[n][j])
    pairs = {}
    while i > 0 and j > 0:
        s = score[i][j]
        if s == score[i - 1][j - 1] + (2 if a[i - 1] == b[j - 1] else -1):
            if a[i - 1] == b[j - 1]:
                pairs[i - 1] = j - 1
            i, j = i - 1, j - 1
        elif s == score[i - 1][j] - 1:
            i -= 1
        else:
            j -= 1
    return pairs


def sync(doc, chars, min_match=0.4):
    """Rewrite doc's line/word times from matched transcript chars. Returns (new_doc, dropped_line_numbers)."""
    # one kana string for all lyric words, remembering which word each char belongs to
    lyric, owner = [], []
    for li, line in enumerate(doc['lines']):
        for wi, w in enumerate(line['words']):
            k = hira(w.get('reading') or w['t']) or hira(w['t'])
            lyric += k
            owner += [(li, wi)] * len(k)
    pairs = align(lyric, [c[0] for c in chars])

    # per word: start/end from its matched chars (None when nothing matched)
    times = {}
    for i, j in pairs.items():
        key = owner[i]
        s, e = chars[j][1], chars[j][2]
        lo, hi = times.get(key, (s, e))
        times[key] = (min(lo, s), max(hi, e))

    lines, dropped, english = [], [], []
    for li, line in enumerate(doc['lines']):
        n_chars = sum(1 for o in owner if o[0] == li)
        n_hit = sum(1 for i in pairs if owner[i][0] == li)
        if not n_chars or n_hit / n_chars < min_match:
            if not JAPANESE.search(line.get('jp', '')) and re.search(r'[A-Za-z]', line.get('jp', '')):
                english.append(li)   # placed below, once its neighbours have times
            else:
                dropped.append(line.get('line', li + 1))
            continue
        words = [dict(w) for w in line['words']]
        known = [times.get((li, wi)) for wi in range(len(words))]
        weights = [max(1, len(hira(w.get('reading') or w['t']))) for w in words]
        # fill unmatched words by length between their nearest matched neighbours
        for wi in range(len(words)):
            if known[wi]:
                continue
            a = next((k for k in range(wi - 1, -1, -1) if known[k]), None)
            b = next((k for k in range(wi + 1, len(words)) if known[k]), None)
            t0 = known[a][1] if a is not None else known[b][0] - 0.3 * sum(weights[wi:b])
            t1 = known[b][0] if b is not None else known[a][1] + 0.3 * sum(weights[a + 1:wi + 1])
            run = [k for k in range(a + 1 if a is not None else 0, b if b is not None else len(words))]
            total, acc = sum(weights[k] for k in run), 0
            for k in run:
                s = t0 + (t1 - t0) * acc / total
                acc += weights[k]
                known[k] = (s, t0 + (t1 - t0) * acc / total)
        start, end = known[0][0], known[-1][1] + 0.3   # hold the line briefly after its last word
        for w, (s, _) in zip(words, known):
            w['start'] = round(max(start, s), 2)
        lines.append({**line, 'start': round(start, 2), 'end': round(end, 2), 'words': words, '_li': li})

    # English lines: share the gap between the sung lines around them, by length. No gap (or no sung line on one
    # side) means they aren't in this recording, so they're dropped like any other unsung line.
    run = []
    for li in english + [None]:
        if run and (li is None or li != run[-1] + 1):
            before = max((l for l in lines if l['_li'] < run[0]), key=lambda l: l['_li'], default=None)
            after = min((l for l in lines if l['_li'] > run[-1]), key=lambda l: l['_li'], default=None)
            t0, t1 = (before['end'], after['start']) if before and after else (0, 0)
            if t1 - t0 < 1.0 * len(run):
                dropped += [doc['lines'][k].get('line', k + 1) for k in run]
            else:
                sizes = [sum(max(1, len(w['t'])) for w in doc['lines'][k]['words']) for k in run]
                acc, total = 0, sum(sizes)
                for k, size in zip(run, sizes):
                    a, b = t0 + (t1 - t0) * acc / total, t0 + (t1 - t0) * (acc + size) / total
                    acc += size
                    words = [dict(w) for w in doc['lines'][k]['words']]
                    lens = [max(1, len(w['t'])) for w in words]
                    pos = 0
                    for w, n in zip(words, lens):
                        w['start'] = round(a + (b - a - 0.3) * pos / sum(lens), 2)
                        pos += n
                    lines.append({**doc['lines'][k], 'start': round(a, 2), 'end': round(b, 2), 'words': words, '_li': k})
            run = []
        if li is not None:
            run.append(li)
    lines.sort(key=lambda l: l['_li'])
    for l in lines:
        del l['_li']
    dropped.sort()

    # keep lines in order and non-overlapping; word starts inside their line
    for k, line in enumerate(lines):
        if k and line['start'] < lines[k - 1]['end']:
            lines[k - 1]['end'] = max(round(lines[k - 1]['start'] + 0.2, 2), line['start'])
        if line['end'] <= line['start']:
            line['end'] = round(line['start'] + 0.5, 2)
    for k, line in enumerate(lines):
        line['line'] = k + 1
        if k + 1 < len(lines):
            line['end'] = min(line['end'], lines[k + 1]['start'])
        last = round(line['end'] - 0.01, 2)
        prev = line['start']
        for w in line['words']:
            w['start'] = prev = min(max(w['start'], prev), last)
    return {**doc, 'lines': lines}, dropped


def fetch(url, path):
    urllib.request.urlretrieve(url, path)
    return path


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('audio', nargs='?', help='vocal track (mp3/wav/m4a…)')
    ap.add_argument('lyrics', nargs='?', help='lyrics JSON')
    ap.add_argument('--api', help='API base, e.g. https://site/api (with --song)')
    ap.add_argument('--song', type=int, help='song id to fetch from the API')
    ap.add_argument('--model', default='turbo', help='Whisper model: turbo (default), small, medium, large-v3')
    ap.add_argument('-o', '--out', help='output JSON path')
    ap.add_argument('--upload', action='store_true', help='publish to the API (needs TOMOSHIBI_USER / TOMOSHIBI_PASSWORD)')
    args = ap.parse_args()

    song = None
    if args.song:
        if not args.api:
            sys.exit('--song needs --api')
        songs = json.load(urllib.request.urlopen(f'{args.api.rstrip("/")}/songs'))
        song = next((s for s in songs if s['id'] == args.song), None) or sys.exit(f'song {args.song} not found (or not published)')
        tmp = tempfile.mkdtemp()
        args.audio = fetch(song['vocal_url'] or song['audio_url'], os.path.join(tmp, 'audio' + os.path.splitext(song['audio_url'].split('?')[0])[1]))
        args.lyrics = fetch(song['lyrics_url'], os.path.join(tmp, 'lyrics.json'))
        args.out = args.out or f'{args.song}.synced.json'
    if not (args.audio and args.lyrics):
        ap.error('give an audio file and a lyrics JSON, or --api and --song')
    out = args.out or re.sub(r'\.json$', '', args.lyrics) + '.synced.json'

    import pykakasi, stable_whisper
    doc = json.load(open(args.lyrics, encoding='utf-8'))
    audio = load_audio(args.audio)
    print(f'{len(audio) / 16000:.0f} s of audio, {len(doc["lines"])} lyric lines. Loading Whisper "{args.model}"…', flush=True)
    model = stable_whisper.load_model(args.model, device='cpu')
    result = model.transcribe(audio, language='ja', word_timestamps=True, condition_on_previous_text=False, regroup=False, verbose=None)
    chars = transcript_chars(result, pykakasi.kakasi())
    synced, dropped = sync(doc, chars)
    json.dump(synced, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'Wrote {out}: {len(synced["lines"])} lines synced.' + (f' Not sung in this recording, dropped: lines {dropped}' if dropped else ''))

    if args.upload:
        if not song:
            sys.exit('--upload needs --api and --song')
        base = args.api.rstrip('/')
        login = urllib.request.Request(f'{base}/auth/login', method='POST', headers={'Content-Type': 'application/json'},
                                       data=json.dumps({'username': os.environ['TOMOSHIBI_USER'], 'password': os.environ['TOMOSHIBI_PASSWORD']}).encode())
        token = json.load(urllib.request.urlopen(login))['token']
        form = {'id': song['id'], 'title': song['title'], 'artist': song['artist'], 'level': song['level'],
                'duration_s': song['duration_s'], 'lyrics': json.dumps(synced, ensure_ascii=False)}
        if song['published']:
            form['published'] = '1'
        req = urllib.request.Request(f'{base}/admin/songs', method='POST', data=urllib.parse.urlencode(form).encode(),
                                     headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/x-www-form-urlencoded'})
        print('Published:', json.load(urllib.request.urlopen(req))['lyrics_url'])


if __name__ == '__main__':
    main()
