#!/usr/bin/env python3
"""The sound of the platforms section (#loud) on apps/audioctor.html: one film (the man beside the highway, js/audioctor-phone.js's),
its mix as it leaves the app's Lab (his voice with the knife on its highs, over a road turned down), at each platform's loudness.
    anywhere: the mix, untouched      tiktok: the mix at -11 LUFS      quiet: Instagram, Facebook and YouTube, -14 LUFS
The targets are the iPhone app's (mobile/Audioctor/Engine/Master.swift, Platform). The gain and the limiter here are ffmpeg's, at the app's
ceiling (-1 dBTP), read at 192 kHz: the numbers beside them are measured on what is written, never assumed.
    ~/.cache/snowstar-enhance/venv/bin/python3 tools/audioctor/loud-media.py
Out: media/audioctor/fx/loud.m4a (the three one after the other, GAP between, as fx-media.py) and loud.json (LUFS, peak and shape of each)."""
import importlib.util, json, os, re, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); s = importlib.util.spec_from_file_location('fx', os.path.join(HERE, 'fx-media.py')); fx = importlib.util.module_from_spec(s); s.loader.exec_module(fx)
SR, GAP, F = fx.SR, fx.GAP, fx.F; raw = lambda x: x.astype(np.float32).tobytes(); IN = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-']

def loud(x):
    """LUFS and true peak (dBTP) of it, read over three rounds of the loop: four seconds are few for the meter's gates."""
    e = subprocess.run([F, '-hide_banner', '-nostats', *IN, '-af', 'ebur128=peak=true', '-f', 'null', '-'], input=raw(np.vstack([x] * 3)), capture_output=True).stderr.decode()
    e = e[e.rindex('Summary:'):]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
def driven(x, db, top=.85):
    p = subprocess.run([F, '-v', 'error', *IN, '-af', f'volume={db}dB,aresample=192000,alimiter=limit={top}:attack=3:release=60:level=false:latency=true,aresample={SR}', '-f', 'f32le', '-'], input=raw(np.vstack([x] * 3)), capture_output=True, check=True).stdout
    y = np.frombuffer(p, np.float32).reshape(-1, 2).astype(np.float64); return y[len(x):2 * len(x)]          # the middle round: the limiter has settled, the loop closes
def at(x, lufs):
    lo, hi = -10., 30.
    for _ in range(14):
        m = (lo + hi) / 2; lo, hi = (m, hi) if loud(driven(x, m))[0] < lufs else (lo, m)
    return driven(x, (lo + hi) / 2)

a, b = fx.D['voice'][:2]; _, r, v = (fx.cut(x, a, b) for x in fx.road())
v = v * 10 ** ((fx.db(fx.cut(fx.f32('snd/voice-0.f32'), a, b)) - fx.db(v)) / 20)
mix = v + r * 10 ** (-20 / 20); mix *= 10 ** ((-19 - loud(mix)[0]) / 20)
P = dict(anywhere=mix, tiktok=at(mix, -11), quiet=at(mix, -14)); told = {}
for k, x in P.items():
    P[k] = x = fx.edge(x, .008, .02); l, p = loud(x); h = [float(np.abs(c).max()) for c in np.array_split(x.mean(1), 120)]
    told[k] = dict(lufs=round(l, 1), peak=round(p, 1), shape=[round(q, 3) for q in h]); print(k, l, 'LUFS', p, 'dBTP')
gap = np.zeros((int(GAP * SR), 2)); out = os.path.join(fx.OUT, 'loud.m4a')
subprocess.run([F, '-v', 'error', '-y', *IN, '-c:a', 'aac_at', '-b:a', '160k', '-movflags', '+faststart', out], input=raw(np.vstack([gap] + [q for x in P.values() for q in (x, gap)])), check=True)
json.dump(dict(len=round(b - a, 3), parts=list(P), **told), open(os.path.join(fx.OUT, 'loud.json'), 'w'), separators=(',', ':'))
