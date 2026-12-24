"""Makes every sound and the music of the game. Needs numpy and ffmpeg.

Run from the project folder: python3 scripts/make-sounds.py
Everything is computed here, with no samples and no downloads, so there is no license to track.
"""
import subprocess
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path("assets/sounds")
rng = np.random.default_rng(7)


def hz(note):
    """MIDI note number to frequency. 69 is A4, 440 Hz."""
    return 440 * 2 ** ((note - 69) / 12)


def clock(seconds):
    return np.arange(int(RATE * seconds)) / RATE


def fade(x, attack=0.002, release=0.02):
    a, r = int(RATE * attack), int(RATE * release)
    x = x.copy()
    x[:a] *= np.linspace(0, 1, a)
    x[-r:] *= np.linspace(1, 0, r)
    return x


def band(x, low, high):
    """Keeps only the frequencies between low and high, with soft edges."""
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    gain = 1 / (1 + (f / high) ** 6) * (1 - 1 / (1 + (f / max(low, 1)) ** 6))
    return np.fft.irfft(np.fft.rfft(x) * gain, len(x))


def noise(seconds, low, high):
    x = band(rng.standard_normal(int(RATE * seconds)), low, high)
    return x / np.abs(x).max()


def pluck(note, seconds=0.4, decay=9.0, bright=1.0):
    """A clean metallic bell: a few partials, the high ones fade first."""
    t = clock(seconds)
    partials = [(1, 1.0, 1), (2, 0.45, 1.6), (3.01, 0.22, 2.4), (5.4, 0.12, 4)]
    return sum(a * (bright if k > 1 else 1) * np.sin(2 * np.pi * hz(note) * k * t) * np.exp(-decay * d * t) for k, a, d in partials)


def slide(start, end, seconds, decay=6.0):
    t = clock(seconds)
    f = start * (end / start) ** (t / seconds)
    return np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.exp(-decay * t)


def mix(seconds, *layers):
    """Each layer is (start time, sound, volume)."""
    out = np.zeros(int(RATE * seconds))
    for at, x, volume in layers:
        i = int(RATE * at)
        x = x[: len(out) - i]
        out[i : i + len(x)] += x * volume
    return out


def save(name, x, peak):
    x = fade(np.tanh(x / np.abs(x).max() * 1.1))
    x = x / np.abs(x).max() * peak
    data = (x * 32767).astype("<i2").tobytes()
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
         "-ar", "32000", "-map_metadata", "-1", "-fflags", "+bitexact", str(OUT / f"{name}.wav")],
        input=data, check=True)


def tick(seconds=0.05):
    return noise(seconds, 2500, 9000) * np.exp(-90 * clock(seconds))


def thud(seconds=0.5, low=48):
    return slide(low * 3, low, seconds, 9) + 0.4 * noise(seconds, 60, 500) * np.exp(-22 * clock(seconds))


def make_effects():
    # Ten rising notes, A minor pentatonic: every hit up to the risk choice is one step higher.
    for i, note in enumerate([69, 72, 74, 76, 79, 81, 84, 86, 88, 91]):
        save(f"hit{i}", mix(0.42, (0, pluck(note), 1), (0, tick(), 0.5)), 0.6)

    save("diamond", mix(0.7, (0, pluck(88, 0.5, 6), 0.8), (0.06, pluck(93, 0.5, 6), 0.8), (0.12, pluck(100, 0.55, 5), 0.7)), 0.55)
    # Plays together with the note of the hit, so it is only a high shimmer.
    save("perfect", mix(0.5, (0, pluck(93, 0.45, 8, 0.6), 0.7), (0.05, pluck(100, 0.45, 8, 0.6), 0.6)), 0.3)
    save("armor", mix(0.4, (0, pluck(57, 0.4, 12, 2.2), 1), (0, noise(0.12, 1500, 7000) * np.exp(-40 * clock(0.12)), 0.8)), 0.65)
    save("miss", mix(0.75, (0, slide(260, 70, 0.6, 4), 1), (0, thud(0.6), 0.9), (0, noise(0.25, 200, 2200) * np.exp(-16 * clock(0.25)), 0.5)), 0.75)
    save("mine", mix(0.9, (0, thud(0.9, 38), 1.2), (0, noise(0.8, 40, 1600) * np.exp(-7 * clock(0.8)), 1)), 0.8)
    save("shield", mix(0.7, (0, pluck(64, 0.7, 6, 2), 0.8), (0.02, pluck(71, 0.6, 6, 2), 0.7), (0, tick(), 0.6)), 0.6)
    save("risk", mix(0.9, (0, thud(0.5, 55), 0.7), (0, pluck(57, 0.9, 3.5), 0.6), (0, pluck(60, 0.9, 3.5), 0.5), (0, pluck(64, 0.9, 3.5), 0.5)), 0.6)
    save("riskit", mix(0.6, (0, slide(180, 900, 0.45, 1.5), 0.6), (0.38, pluck(81, 0.22, 12), 0.9)), 0.55)
    save("overdrive", mix(1.2, *[(i * 0.07, pluck(n, 0.6, 5), 0.8) for i, n in enumerate([69, 72, 76, 81, 84, 88, 93])], (0, slide(80, 500, 0.6, 2), 0.5)), 0.65)
    save("phase", mix(0.9, (0, thud(0.8, 42), 1), (0, pluck(45, 0.9, 4, 2), 0.7), (0.16, pluck(46, 0.7, 5, 2), 0.6)), 0.75)
    save("buy", mix(0.6, (0, pluck(76, 0.4, 9), 0.8), (0.09, pluck(83, 0.5, 7), 0.9), (0, tick(), 0.5)), 0.55)

    # The vault: the bolts slide back, the door gives way, then the coins fall.
    coins = [(0.55 + 0.9 * i / 26 + rng.uniform(0, 0.03), pluck(rng.choice([93, 96, 98, 100, 103]), 0.25, 16, 1.6), rng.uniform(0.15, 0.4)) for i in range(26)]
    bolts = [(i * 0.07, tick(), 0.9) for i in range(3)]
    save("vault", mix(1.9, *bolts, (0.22, thud(0.6, 50), 1), *coins, *[(0.5, pluck(n, 1.3, 2.6), 0.32) for n in (57, 64, 69, 73)]), 0.75)
    save("bosswin", mix(2.0, (0, thud(0.9, 40), 1), (0, noise(0.7, 60, 3000) * np.exp(-6 * clock(0.7)), 0.7),
                        *[(0.25 + i * 0.1, pluck(n, 1.4, 2.8), 0.5) for i, n in enumerate([69, 73, 76, 81, 85, 88])]), 0.8)


BEAT = 60 / 112
BARS = 16
LOOP = BARS * 4 * BEAT
CHORDS = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]  # Am F C G


def add(track, at, x, volume):
    """Adds a sound to a loop. What passes the end comes back at the start, so the loop has no seam."""
    i = np.arange(len(x)) + int(RATE * at)
    np.add.at(track, i % len(track), x * volume)


def saw(note, seconds, high):
    t = clock(seconds)
    f = hz(note)
    x = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 16) if f * k < high * 2)
    return band(x, 20, high)


def make_music():
    empty = lambda: np.zeros(int(RATE * LOOP))
    pad, bass, clicks, arp, drums, lead = (empty() for _ in range(6))
    for bar in range(BARS):
        root, notes = CHORDS[(bar // 2) % 4]
        start = bar * 4 * BEAT
        if bar % 2 == 0:
            t = clock(8 * BEAT + 0.8)
            swell = np.minimum(1, t / 0.7) * np.minimum(1, (t[-1] - t) / 0.8)
            for n in notes:
                for detune in (-0.06, 0.06):
                    add(pad, start, saw(n + detune, 8 * BEAT + 0.8, 900)[: len(t)] * swell, 0.16)
        for step in range(8):
            at = start + step * BEAT / 2
            note = root + (12 if step in (3, 6) else 0)
            x = saw(note - 12, 0.24, 420)
            add(bass, at, fade(x * np.exp(-7 * clock(0.24)), 0.004, 0.03), 0.5)
        for step in range(16):
            at = start + step * BEAT / 4
            add(clicks, at, tick(0.04), 0.16 if step % 4 == 0 else 0.05)
            n = (notes + [notes[0] + 12])[[0, 2, 1, 3, 2, 1, 3, 2][step % 8]] + 12
            add(arp, at, pluck(n, 0.3, 14, 0.7), 0.13 if step % 4 else 0.19)
        for beat in range(4):
            at = start + beat * BEAT
            add(drums, at, slide(130, 46, 0.3, 11), 0.75)
            add(drums, at + BEAT / 2, noise(0.06, 6000, 12000) * np.exp(-55 * clock(0.06)), 0.16)
            if beat % 2:
                add(drums, at, noise(0.2, 700, 6000) * np.exp(-20 * clock(0.2)), 0.3)
        melody = [(0, 76), (1.5, 74), (2, 72), (3, 74)] if bar % 4 < 2 else [(0, 79), (1, 76), (2.5, 74), (3, 72)]
        for beat, n in melody:
            add(lead, start + beat * BEAT, fade(saw(n, 0.42, 2600) * np.exp(-4 * clock(0.42)), 0.01, 0.05), 0.14)

    levels = {
        "music0": pad + clicks + 0.45 * bass,
        "music1": 0.8 * pad + clicks + bass + arp + 0.55 * drums,
        "music2": 0.7 * pad + clicks + bass + 1.1 * arp + drums + lead,
    }
    for name, x in levels.items():
        x = np.tanh(x / np.sqrt(np.mean(x**2)) * 0.16 * 1.2)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
             "-c:a", "aac", "-b:a", "72k", "-map_metadata", "-1", "-fflags", "+bitexact", str(OUT / f"{name}.m4a")],
            input=(np.clip(x, -1, 1) * 32767).astype("<i2").tobytes(), check=True)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    make_effects()
    make_music()
