"""Build timeline.json: scene durations, rule times and caption windows fitted to the voice clips."""
import json, subprocess, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = [12, 13, 11, 11, 12, 12, 14]
GAP = 0.35


def dur(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


lines = json.load(open(os.path.join(HERE, 'lines.json')))
for ln in lines:
    ln['dur'] = dur(os.path.join(HERE, 'vo', ln['id'] + '.mp3'))

intro = next(l for l in lines if l['scene'] == -1)
intro_end = intro['at'] + intro['dur'] + 0.3

scenes = []
start = 0.0
for s in range(7):
    evs = sorted([l for l in lines if l['scene'] == s], key=lambda l: l['at'])
    prev_end = intro_end - GAP if s == 0 else 0.2
    placed = []
    for e in evs:
        st = max(e['at'], prev_end + GAP)
        placed.append((e, st))
        prev_end = st + e['dur']
    D = max(BASE[s], prev_end / 0.84 if s == 6 else prev_end + 0.9)
    caps, rule_at = [], None
    for k, (e, st) in enumerate(placed):
        e['start_abs'] = start + st
        if e.get('rule'):
            rule_at = st
            continue
        nxt = placed[k + 1][1] if k + 1 < len(placed) else D
        caps.append({'at': round(st, 3), 'end': round(min(st + e['dur'] + 0.3, nxt - 0.1), 3), 'who': e['who'], 'text': e['text']})
    scenes.append({'dur': round(D, 3), 'start': round(start, 3), 'rule_at': rule_at, 'caps': caps})
    start += D
intro['start_abs'] = intro['at']

tl = {'introEnd': round(intro_end, 3), 'total': round(start, 3), 'scenes': scenes,
      'voices': [{'id': l['id'], 'start': round(l['start_abs'], 3), 'fx': l['fx'], 'dur': l['dur']} for l in lines]}
json.dump(tl, open(os.path.join(HERE, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print('total', tl['total'], 'scene durs', [s['dur'] for s in scenes])
