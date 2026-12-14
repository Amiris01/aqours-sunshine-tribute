"""Arrange the group shots so nobody's face is hidden behind someone else's arms.

    python -I scripts/arrange-groups.py

Rebuilds each group (hero day row and phone rows; night stage row and phone rows) with the
real card art and the measured faces (src/content/faces.ts), measures how much of each girl's
face and upper body is covered by the others, and searches every placement and front-to-back
order for the least covered. Copy the printed members and z values into FaceGroup.tsx.
Needs Pillow and numpy.
"""
import json, re, sys, itertools, time
import numpy as np
from PIL import Image
sys.stdout.reconfigure(encoding='utf-8')
from pathlib import Path
ROOT = str(Path(__file__).resolve().parent.parent)
cards = json.load(open(f'{ROOT}/src/content/cards.json', encoding='utf-8'))
faces_src = open(f'{ROOT}/src/content/faces.ts', encoding='utf-8').read()
FACES = {int(i): (float(x), float(y), float(w)) for i, x, y, w in re.findall(r'(\d+): \{ x: ([\d.]+), y: ([\d.]+), w: ([\d.]+) \}', faces_src)}
CAST = {'day': 'Thanksgiving Pick-up URs', 'stage': 'Fantastic Departure!', 'units': '6th Anniversary Limited URs'}
def cast(slug, role):
    return next(c['id'] for c in cards if c['set'] == CAST[role] and c['members'] == [slug])

W = 1200  # analysis resolution (px per container width)
def masks(role, members, slots, aspect):
    H = int(W / aspect)
    out = []
    for slug, (cx, cy, fw) in zip(members, slots):
        cid = cast(slug, role); fx, fy, fwi = FACES[cid]
        size = fw / fwi; left = cx - fx * size; top = cy - fy * size
        px = int(round(size * W))
        a = np.array(Image.open(f'{ROOT}/public/assets/cards/{cid}.png').getchannel('A').resize((px, px))) > 40
        m = np.zeros((H, W), bool)
        x0, y0 = int(round(left * W)), int(round(top * W))
        sx0, sy0 = max(0, -x0), max(0, -y0)
        dx0, dy0 = max(0, x0), max(0, y0)
        w = min(px - sx0, W - dx0); h = min(px - sy0, H - dy0)
        if w > 0 and h > 0: m[dy0:dy0+h, dx0:dx0+w] = a[sy0:sy0+h, sx0:sx0+w]
        # Regions: face box and upper body (face down to ~2.4 face widths), in container px.
        f = fw * W
        face = (int(cx*W - f*0.6), int(cy*W - f*0.65), int(cx*W + f*0.6), int(cy*W + f*0.6))
        body = (int(cx*W - f*1.1), int(cy*W - f*0.65), int(cx*W + f*1.1), int(cy*W + f*2.6))
        out.append((slug, m, face, body))
    return out, H

def hidden(mi, box, mj):
    x0, y0, x1, y1 = [max(0, v) for v in box]
    reg_i = mi[y0:y1, x0:x1]; reg_j = mj[y0:y1, x0:x1]
    n = reg_i.sum()
    return 0.0 if n == 0 else float((reg_i & reg_j).sum()) / n


MEMBERS = ['chika', 'you', 'riko', 'hanamaru', 'ruby', 'yoshiko', 'kanan', 'dia', 'mari']

def pair_table(role, slots, aspect, fw_weight, body_w):
    """cost[(a,sa),(b,sb)] = weighted share of a hidden when b (at slot sb) is drawn in front of a (at sa)."""
    n = len(slots)
    # A mask per (member, slot).
    ms = {}
    for s, slot in enumerate(slots):
        got, _ = masks(role, MEMBERS, [slot] * 9, aspect)
        for (slug, m, face, body) in got: ms[(slug, s)] = (m, face, body)
    cost = {}
    for sa in range(n):
        for sb in range(n):
            if sa == sb: continue
            for a in MEMBERS:
                ma, fa, ba = ms[(a, sa)]
                for b in MEMBERS:
                    if a == b: continue
                    mb = ms[(b, sb)][0]
                    cost[(a, sa, b, sb)] = fw_weight * hidden(ma, fa, mb) + body_w * hidden(ma, ba, mb)
    return cost

def optimise(name, role, slots, aspect, fixed, body_w):
    t = time.time()
    cost = pair_table(role, slots, aspect, 10, body_w)
    n = len(slots); free_slots = [s for s in range(n) if s not in fixed.values()]
    free_members = [m for m in MEMBERS if m not in fixed]
    best = None
    for perm in itertools.permutations(free_members):
        at = dict(fixed); at.update(zip(perm, free_slots)) if False else None
        place = {**fixed, **dict(zip(perm, free_slots))}  # member -> slot
        who = {s: m for m, s in place.items()}
        c = 0.0
        for sa in range(n):
            for sb in range(sa + 1, n):
                a, b = who[sa], who[sb]
                c += min(cost[(a, sa, b, sb)], cost[(b, sb, a, sa)])  # better of the two layerings
                if best and c >= best[0]: break
            if best and c >= best[0]: break
        if best is None or c < best[0]: best = (c, who)
    c, who = best
    # Exact front-to-back order for that placement (pairwise choices made consistent).
    def total(order):
        pos = {s: p for p, s in enumerate(order)}
        return sum(cost[(who[sa], sa, who[sb], sb)] for sa in range(n) for sb in range(n) if sa != sb and pos[sb] > pos[sa])
    # Greedy insertion + local swaps (exact search is 9! per placement; this converges for rows).
    order = sorted(range(n), key=lambda s: sum(cost[(who[s], s, who[o], o)] for o in range(n) if o != s))
    improved = True
    while improved:
        improved = False
        for i in range(n):
            for j in range(i + 1, n):
                o2 = order[:]; o2[i], o2[j] = o2[j], o2[i]
                if total(o2) < total(order) - 1e-9: order, improved = o2, True
    z = {s: p + 1 for p, s in enumerate(order)}
    print(f'## {name}: pair-cost {c:.2f}, final {total(order):.2f} ({time.time()-t:.0f}s)')
    print('   slots ->', [who[s] for s in range(n)], ' z ->', [z[s] for s in range(n)])
    return {'members': [who[s] for s in range(n)], 'z': [z[s] for s in range(n)]}


def report(name, role, members, slots, aspect, z):
    ms, _ = masks(role, members, slots, aspect)
    n = len(ms)
    parts = []
    for i in range(n):
        f = sum(hidden(ms[i][1], ms[i][2], ms[j][1]) for j in range(n) if j != i and z[j] > z[i])
        parts.append(f'{ms[i][0]} {f * 100:.1f}%')
    print(f'{name}: face hidden — ' + ', '.join(parts))

def rowslots(n, a, b, cy, fw): return [(a + (b - a) * i / (n - 1), cy, fw) for i in range(n)]
def two_rows(back, front, fw): return [(x, back, fw) for x in (0.2, 0.4, 0.6, 0.8)] + [(x, front, fw) for x in (0.1, 0.3, 0.5, 0.7, 0.9)]
GEOMETRY = {
    'day-wide': ('day', rowslots(9, 0.07, 0.93, 0.155, 0.06), 2.3, 1.0),
    'stage-wide': ('stage', rowslots(9, 0.07, 0.93, 0.075, 0.0467), 2.3, 1.0),
    'day-narrow': ('day', two_rows(0.14, 0.34, 0.135), 1.04, 0.2),
    'stage-narrow': ('stage', two_rows(0.15, 0.295, 0.095), 0.97, 0.2),
}
FIXED = {'wide': {'chika': 4, 'kanan': 8}, 'narrow': {'chika': 6, 'kanan': 3}}

if __name__ == '__main__':
    # Search every placement (Chika centre, Kanan at the end) and layering for each group,
    # print the arrangement to copy into src/features/day/FaceGroup.tsx, and how much of
    # each face stays hidden.
    for key, (role, slots, aspect, body_w) in GEOMETRY.items():
        r = optimise(key, role, slots, aspect, FIXED[key.split('-')[1]], body_w)
        report('   ' + key, role, r['members'], slots, aspect, r['z'])
