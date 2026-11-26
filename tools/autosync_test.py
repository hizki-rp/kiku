# Run: python tools/autosync_test.py   (no Whisper needed: fake transcript characters)
from autosync import align, hira, sync

assert hira('カラオケ Ok!') == 'からおけok'
assert align('abc', 'xxabcxx') == {0: 2, 1: 3, 2: 4}

w = lambda t, r: {'t': t, 'reading': r, 'romaji': '', 'meaning': 'm'}
doc = {'lines': [
    {'line': 1, 'start': 0, 'end': 4, 'jp': '雨 の 中', 'en': '', 'words': [w('雨', 'あめ'), w('の', 'の'), w('中', 'なか')]},
    {'line': 2, 'start': 4, 'end': 8, 'jp': '夢', 'en': '', 'words': [w('夢', 'ゆめ')]},          # never sung below
    {'line': 3, 'start': 8, 'end': 12, 'jp': '空 へ', 'en': '', 'words': [w('空', 'そら'), w('へ', 'へ')]},
]}
# transcript: intro noise, line 1 at 10 s (with 'の' misheard as 'も'), 20 s of music, line 3 at 40 s
chars = [('ら', 1, 1.2)] + [(c, 10 + i * 0.25, 10.25 + i * 0.25) for i, c in enumerate('あめもなか')] \
      + [(c, 40 + i * 0.3, 40.3 + i * 0.3) for i, c in enumerate('そらへ')]
out, dropped = sync(doc, chars)
L = out['lines']
assert dropped == [2], dropped
assert [l['line'] for l in L] == [1, 2]
assert L[0]['start'] == 10 and L[0]['words'][1]['start'] == 10.5 and L[0]['words'][2]['start'] == 10.75, L[0]
assert abs(L[0]['end'] - 11.55) < 0.01                       # last word ends 11.25, held 0.3 s: no text during the music
assert L[1]['start'] == 40 and L[1]['words'][1]['start'] == 40.6
assert all(l['start'] <= w['start'] < l['end'] for l in L for w in l['words'])
print('ok')
