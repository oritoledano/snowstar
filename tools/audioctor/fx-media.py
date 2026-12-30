#!/usr/bin/env python3
"""The films and the sound of the effects stage (#effects) and the phone (#iphone) on apps/audioctor.html.

The films are the ones the iPhone app shows behind each effect's "?" (made with Higgsfield, nobody real is in them).
Every "with the effect" sound is the app's own: the effects through its renderer (lab/fx, a Mac build of the app's effect
code), Space and Focus as the app wrote them (snd/*.f32), and the highway film's parts as the app took it apart (cure/voice/*):
Knife is those parts through the app's own crossover (road(), Engine/Reach.swift). Nothing here imitates an effect.
Sources: ~/.cache/snowstar-enhance/site-fx-src (a copy; outside Dropbox and outside git). Run it with the venv's python:
    ~/.cache/snowstar-enhance/venv/bin/python3 tools/audioctor/fx-media.py [name ...]
One m4a per film holds its sounds one after the other, GAP seconds of silence between: the page loops one of them and
fades to another at the same moment (js/audioctor-fx.js reads the same numbers from fx.json).
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../media/audioctor/fx')
SRC = os.path.expanduser('~/.cache/snowstar-enhance/site-fx-src'); MUTRA = os.path.expanduser('~/.cache/snowstar-enhance/in-frame/mobile/Audioctor/MutraClean/')
F, SR, GAP = 'ffmpeg', 48000, 0.25
#            from  to    effect         amount  kinds
D = dict(tape=(1.2, 4.3, 'Tape', 1, 1), tunnel=(2.0, 5.0, 'Tunnel', .85, 1), echo=(1.6, 4.9, 'Echo', .75, 2), phone=(.6, 4.2, 'Phone', 1, 2),
         megaphone=(.6, 4.8, 'Megaphone', 1, 2), radio=(.2, 4.6, 'Radio', 1, 2), cassette=(.02, 4.17, 'Cassette', 1, 2), underwater=(.4, 4.6, 'Underwater', 1, 2),
         door=(.3, 4.7, 'Next Door', 1, 2), thought=(.3, 3.9, 'Thought', 1, 1), slow=(.5, 4.3, 'Slow-Mo', 1, 2), demon=(.5, 4.6, 'Demon', 1, 2),
         voice=(.6, 4.6, None, 1, 1), space=(.4, 4.6, None, 1, 1), dryer=(.4, 4.6, None, 1, 1), focus=(.1, 4.1, None, 1, 2))
f32 = lambda p: np.fromfile(os.path.join(SRC, p), np.float32).reshape(-1, 2).astype(np.float64)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)

def film(n): return os.path.join(SRC, 'src', 'spacewet.mp4' if n in ('space', 'dryer') else f'{n}.mp4')
def cut(x, a, b):
    y = x[int(a * SR):int(a * SR) + int(round((b - a) * SR))]; return np.vstack([y, np.zeros((max(0, int(round((b - a) * SR)) - len(y)), 2))])
def heard(path, a, b):
    p = subprocess.run([F, '-v', 'error', '-ss', str(a), '-t', str(b - a), '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return cut(np.frombuffer(p, np.float32).reshape(-1, 2).astype(np.float64), 0, b - a)
def edge(x, a=.012, b=.12):
    x = x.copy(); k = int(a * SR); x[:k] *= np.linspace(0, 1, k)[:, None]; k = int(b * SR); x[-k:] *= np.linspace(1, 0, k)[:, None]; return x
def write(parts, out, rate, target=-16.0):
    """All the parts turned by one gain, so what is louder in the app is louder here."""
    parts = [edge(p) for p in parts]; z = min(.89 / max(np.abs(p).max() for p in parts), 10 ** ((target - max(db(p) for p in parts)) / 20))
    gap = np.zeros((int(GAP * SR), 2)); x = np.vstack([gap] + [q for p in parts for q in (p * z, gap)]).astype(np.float32)
    subprocess.run([F, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'aac_at', '-b:a', rate, '-movflags', '+faststart', out], input=x.tobytes(), check=True)

def lufs(x):
    e = subprocess.run([F, '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=np.vstack([x] * 3).astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e[e.rindex('Summary:'):])[1])

CUT, ROAD = 3500, -30          # where the knife stands (Hz), and what is left of the road under him (dB)
def road():
    """The man beside the highway: (his recorded voice, the road, his voice with the knife), whole length. voice + road = the film.
    Ori, 2026-12-30: the example sounded degraded. It was the app's sound at the top of the Knife's tube, his whole voice rebuilt, up to 37
    cents off his own pitch, over a plain side with no road in it. The knife is for the highs the road eats: under CUT this is his recorded
    voice, over it the rebuilt one, through the app's third-order crossover. Measured: 2.4 cents off his pitch; the last s of "this",
    which the road took, is back; Whisper reads "you even hear me over all this", where it read "Family, they're near me"."""
    d, r, v = (f32(f'cure/voice/{f}.raw') for f in ('dialogue', 'rest', 'voice')); n = min(map(len, (d, r, v))); d, r, v = d[:n], r[:n], v[:n]
    t = np.arange(n) / SR; w = np.clip((4.0 - t) / .35, 0, 1)[:, None]; d, r, v = d * w, r + d * (1 - w), v * w       # a lorry after his last word stood in his voice: it goes with the road
    s = lambda x, c, k: sosfilt(butter(3, c, k, fs=SR, output='sos'), x, axis=0)
    return d, r, s(d, CUT, 'low') + s(v, CUT, 'high')

def one(n):
    a, b, name, amt, kinds = D[n]; L = b - a
    if name:
        x = heard(MUTRA + 'mutra-cyber-tunnel.mp3', 20, 20 + L) if n == 'door' else heard(film(n), a, b)
        t = os.path.join(SRC, 'tmp', n); x.astype(np.float32).tofile(t + '.in'); parts = [x]
        for k in range(kinds):
            subprocess.run([os.path.join(SRC, 'lab/fx'), t + '.in', f'{t}.{k}', name, str(k), str(amt)] + ([str(.35), str(round(L - .3, 2))] if n == 'slow' else []), check=True, capture_output=True)
            parts.append(cut(np.fromfile(f'{t}.{k}', np.float32).reshape(-1, 2).astype(np.float64), 0, L))
    elif n == 'focus': parts = [cut(f32(f'snd/focus-{i}.f32'), a, b) for i in (0, 1, 2)]
    elif n == 'dryer':
        if os.path.exists(os.path.join(SRC, 'snd/dryer-1.f32')): wet = f32('snd/dryer-1.f32')
        else:                                   # Space leaves 15 % of the recorded voice under the dried one (Engine/Dry.swift share); Dryer leaves none
            p, w = f32('snd/space-0.f32'), f32('snd/space-1.f32'); m = min(len(p), len(w)); p, w = p[:m], w[:m]
            e = np.convolve(np.abs(p).mean(1), np.ones(2400) / 2400, 'same'); loud = e > np.percentile(e, 85); g = (p[loud] * w[loud]).sum() / (p[loud] ** 2).sum(); wet = (w - .15 * g * p) / .85
        parts = [cut(f32('snd/space-0.f32'), a, b), cut(wet, a, b)]
    elif n == 'voice':
        d, r, k = (cut(x, a, b) for x in road()); parts = [d + r, k + sosfilt(butter(3, 110, 'high', fs=SR, output='sos'), r, axis=0) * 10 ** (ROAD / 20)]
        parts[1] *= 10 ** ((lufs(parts[0]) - lufs(parts[1])) / 20)
    else: parts = [cut(f32(f'snd/{n}-{i}.f32'), a, b) for i in (0, 1)]
    write(parts, f'{OUT}/{n}.m4a', '96k')
    if n != 'dryer':
        vf = f'trim={a}:{b},setpts=PTS-STARTPTS,scale=540:-2:flags=lanczos'
        subprocess.run([F, '-v', 'error', '-y', '-i', film(n), '-an', '-vf', vf, '-c:v', 'h264_videotoolbox', '-b:v', '1150k', '-g', '24', '-pix_fmt', 'yuv420p', '-tag:v', 'avc1', '-movflags', '+faststart', f'{OUT}/{n}.mp4'], check=True)
        subprocess.run([F, '-v', 'error', '-y', '-ss', str(a + L * .5), '-i', film(n), '-frames:v', '1', '-vf', 'scale=420:-2:flags=lanczos', '-q:v', '5', f'{OUT}/{n}.jpg'], check=True)
    return n, dict(len=round(L, 3), parts=len(parts), rms=[round(db(p), 1) for p in parts])

def highway():
    """The phone's film: the parts the app made of it. original = voice + road; cured = his recorded voice, freed; knife = with its highs rebuilt."""
    a, b = D['voice'][:2]; d, r, k = (cut(x, a, b) for x in road())
    up = 10 ** ((db(cut(f32('snd/voice-0.f32'), a, b)) - db(d)) / 20); v, k = d * up, k * up
    o = d + r; z = 10 ** ((db(v) - 1.5 - db(o)) / 20)
    # Spectrum's noise: a lorry backing up behind him, made here (the only sound on the page that is), 2.8 kHz, on and off
    t = np.arange(len(v)) / SR; on = ((t % .74) < .34) & (t > .1) & (t < b - a - .1); env = np.convolve(on.astype(float), np.ones(384) / 384, 'same')
    beep = np.repeat((np.sin(2 * np.pi * 2800 * t) * env * 10 ** (-24 / 20))[:, None], 2, 1)
    write([d * z, r * z, v, k, beep], f'{OUT}/highway.m4a', '160k', -17); return 'highway', dict(len=round(b - a, 3), parts=5, rms=[round(db(x), 1) for x in (d * z, r * z, v, k, beep)])

#            name             file                      bpm (Engine/Music.swift)
MUSIC = dict(major=('Do It Major', 'mutra-do-it-major.m4a', 103), cyber=('Cyber Tunnel', 'mutra-cyber-tunnel.mp3', 130), turbo=('Captain Turbo', 'mutra-captain-turbo.mp3', 136), cash=('Cash Flow', 'mutra-cash-flow.mp3', 123))
def music(key):
    """Eight bars of a Mutra track (our own catalogue), cut on its beat, so it goes round; its shape for its cover."""
    name, f, bpm = MUSIC[key]; p = subprocess.run([F, '-v', 'error', '-i', MUTRA + f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(p, np.float32).reshape(-1, 2).astype(np.float64); m = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x.mean(1), 1024)[::480] * np.hanning(1024), axis=1))
    flux = np.maximum(0, np.diff(np.log1p(20 * m), axis=0)).sum(1); flux -= np.convolve(flux, np.ones(60) / 60, 'same'); best = (-1e9, 0, 0)
    for q in np.arange(bpm - .6, bpm + .61, .02):
        step = 6000 / q
        for ph in np.arange(0, step, 1.0):
            i = (ph + step * np.arange(int((len(flux) - ph) / step))).astype(int); s = flux[i].mean()
            if s > best[0]: best = (s, q, ph)
    _, q, ph = best; beat = 60 / q; low = m[:, 1:4].sum(1); bar = max(range(4), key=lambda j: sum(low[int((ph / 100 + (j + 4 * n) * beat) * 100)] for n in range(int(len(x) / SR / beat / 4) - 1)))
    L = 32 * beat; starts = [ph / 100 + (bar + 4 * n) * beat for n in range(200) if ph / 100 + (bar + 4 * n) * beat + L < len(x) / SR - .5] or [ph / 100]
    s0 = max(starts, key=lambda s: db(x[int(s * SR):int((s + L) * SR)]) - (0 if s < 1 else 0)); y = cut(x, max(0, s0 - .012), max(0, s0 - .012) + L)
    y = y * min(.89 / np.abs(y).max(), 10 ** ((-18 - db(y)) / 20)); k = int(.006 * SR); y[:k] *= np.linspace(0, 1, k)[:, None]; y[-k:] *= np.linspace(1, 0, k)[:, None]
    subprocess.run([F, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'aac_at', '-b:a', '96k', '-movflags', '+faststart', f'{OUT}/music-{key}.m4a'], input=np.vstack([np.zeros((int(GAP * SR), 2)), y, np.zeros((int(GAP * SR), 2))]).astype(np.float32).tobytes(), check=True)
    sh = [np.sqrt((c ** 2).mean()) for c in np.array_split(y, 90)]; return key, dict(name=name, bpm=round(float(q), 2), len=round(L, 4), shape=[round(float(v / max(sh)), 2) for v in sh])

def strip(n):
    """Edit's frames: ten of a film's, side by side."""
    a, b = D[n][:2]; subprocess.run([F, '-v', 'error', '-y', '-ss', str(a), '-t', str(b - a), '-i', film(n), '-vf', f'fps={10 / (b - a)},scale=80:-2:flags=lanczos,crop=80:112:0:12,tile=10x1', '-frames:v', '1', '-q:v', '5', f'{OUT}/strip-{n}.jpg'], check=True)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); names = sys.argv[1:] or list(D) + ['highway']; j = f'{OUT}/fx.json'
    told = json.load(open(j)) if os.path.exists(j) else {}
    with ThreadPoolExecutor(5) as ex:
        for n, info in ex.map(lambda n: highway() if n == 'highway' else one(n), names): told[n] = info; print(n, info)
    
        if len(sys.argv) < 2:
            told['music'] = dict(ex.map(music, MUSIC)); list(ex.map(strip, ('focus', 'voice', 'space')))
    told['gap'] = GAP; json.dump(told, open(j, 'w'), separators=(',', ':'), default=float)
