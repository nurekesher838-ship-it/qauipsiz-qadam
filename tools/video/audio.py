"""Бейне-шолудың дыбыс жолы: диктор, Асхат репликасы, курсор шертуі және сабырлы фондық әуен.
Фондық әуен осы жерде синтезделеді (дайын музыка қолданылмайды), диктор сөйлегенде дыбысы басылады.
Іске қосу: python tools/video/audio.py  ->  tools/video/build/audio.wav  (render.mjs жазған cues.json бойынша)"""
import json, os, subprocess, wave
import numpy as np
import imageio_ffmpeg

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
BUILD = os.path.join(HERE, 'build')
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000


def load(path):
    """Кез келген дыбыс файлын 48 кГц моно float массивіне айналдыру."""
    raw = subprocess.run([FF, '-loglevel', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def midi(n): return 440.0 * 2 ** ((n - 69) / 12)


def smooth(x, sec):
    """Жылжымалы орта (жинақталған қосынды арқылы, ұзын терезеде де жылдам)."""
    w = max(1, int(sec * SR)); c = np.cumsum(np.concatenate([np.zeros(w // 2 + 1), x, np.zeros(w)]))
    return ((c[w:w + len(x)] - c[:len(x)]) / w).astype(np.float32)


def lowpass(x, fc):
    """Екі рет жүргізілген жылжымалы орта — жұмсақ төменгі жиілік сүзгісі."""
    return smooth(smooth(x, 1.0 / fc), 1.0 / fc)


def pad(total):
    """Am – F – C – G, әр аккорд 4 секунд: жұмсақ шабуыл мен сөну, үстіңгі жиіліктер кесілген."""
    n = int(total * SR); out = np.zeros(n, dtype=np.float32)
    chords = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]]
    bass = [45, 41, 48, 43]
    dur = 4.0; t = np.arange(int(dur * 1.5 * SR)) / SR
    env = np.minimum(1, t / 1.2) * np.exp(-np.maximum(0, t - dur) / 0.9)
    k = 0; t0 = 0.0
    while t0 < total:
        sig = np.zeros_like(t)
        for i, m in enumerate(chords[k % 4]):
            f = midi(m)
            sig += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t + i)) * (0.22 if i else 0.26)
        sig += 0.35 * np.sin(2 * np.pi * midi(bass[k % 4]) * t)
        sig *= env * (1 + 0.04 * np.sin(2 * np.pi * 0.25 * t))
        i0 = int(t0 * SR); i1 = min(n, i0 + len(sig))
        out[i0:i1] += sig[:i1 - i0].astype(np.float32)
        k += 1; t0 += dur
    out = lowpass(out, 1800.0).astype(np.float32)
    return out / (np.max(np.abs(out)) + 1e-9)


def click():
    t = np.arange(int(0.05 * SR)) / SR
    rng = np.random.default_rng(7)
    c = (rng.standard_normal(len(t)) * np.exp(-t / 0.004) * 0.5 + np.sin(2 * np.pi * 2300 * t) * np.exp(-t / 0.01) * 0.5)
    return c.astype(np.float32)


def main():
    cues = json.load(open(os.path.join(BUILD, 'cues.json'), encoding='utf-8'))
    total = cues['total'] + 0.5
    n = int(total * SR)
    voice = np.zeros(n, dtype=np.float32); fx = np.zeros(n, dtype=np.float32)
    ck = click()
    for c in cues['cues']:
        i0 = int(c['t'] * SR)
        if c['kind'] == 'click':
            sig, tgt = ck * 0.22, fx
        else:
            sig = load(os.path.join(ROOT, c['src'])); tgt = voice
            sig = sig * (0.95 if c['kind'] == 'voice' else 0.9)
        i1 = min(n, i0 + len(sig)); tgt[i0:i1] += sig[:i1 - i0]
    # диктор сөйлегенде әуен -12 дБ-ге басылады (жұмсақ қабықша)
    env = smooth(np.abs(voice), 0.25)
    duck = smooth(np.where(env > 0.01, 0.25, 1.0).astype(np.float32), 0.4)
    music = pad(total)[:n] * 0.16 * duck
    fade = np.ones(n, dtype=np.float32)
    fi = int(1.0 * SR); fo = int(2.0 * SR)
    fade[:fi] = np.linspace(0, 1, fi); fade[-fo:] = np.linspace(1, 0, fo)
    mix = (voice + fx + music * fade)
    peak = np.max(np.abs(mix)); mix = mix / max(1.0, peak / 0.95)
    st = np.stack([mix, mix], axis=1)
    out = os.path.join(BUILD, 'audio.wav')
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())
    print('audio', out, round(total, 1), 's, peak', round(float(peak), 3))


if __name__ == '__main__':
    main()
