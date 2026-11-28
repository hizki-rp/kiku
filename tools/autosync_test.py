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
# English lines can't match a Japanese transcript: between two sung lines they fill the gap instead of being dropped
doc2 = {'lines': [doc['lines'][0],
    {'line': 2, 'start': 4, 'end': 6, 'jp': "I don't need you", 'en': '', 'words': [w('I', ''), w("don't", ''), w('need', ''), w('you', '')]},
    {**doc['lines'][1], 'line': 3}, {**doc['lines'][2], 'line': 4},
    {'line': 5, 'start': 20, 'end': 22, 'jp': 'Bye bye', 'en': '', 'words': [w('Bye', ''), w('bye', '')]}]}   # after the last sung line: dropped
out, dropped = sync(doc2, chars)
L = out['lines']
assert dropped == [3, 5], dropped                                            # the unsung Japanese line, and the trailing English one
assert [l['jp'] for l in L] == ['雨 の 中', "I don't need you", '空 へ'], [l['jp'] for l in L]
e = L[1]
assert L[0]['end'] <= e['start'] and e['end'] <= L[2]['start'], (L[0]['end'], e['start'], e['end'], L[2]['start'])
assert [x['start'] for x in e['words']] == sorted(x['start'] for x in e['words']) and e['words'][0]['start'] == e['start']
assert all(l['start'] <= x['start'] < l['end'] for l in L for x in l['words'])
assert [l['line'] for l in L] == [1, 2, 3]
print('ok')
