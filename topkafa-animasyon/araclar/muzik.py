#!/usr/bin/env python3
"""miks.json + ses.json + anlatim.wav -> ses.m4a (müzik, ortam ve efektler kodla üretilir; dışarıdan ses dosyası yoktur)

Kullanım: python3 muzik.py <ornek-klasörü> [--lufs -15]
miks.json:
  muzik : {"kok": 38, "tempo": 84, "bolumler": [[an, mod, güç], ...]}   kok: MIDI nota; mod: gerilim | merak | nabiz | huzun | acilis | sus
  ortam : [[başlangıç, bitiş, tür, dB], ...]                             tür: ruzgar | sualti | ugultu | kan | ates | firtina | sehir | uzay
  efekt : [[an, tür, dB, pan?, perde?], ...]                             tür listesi: FX sözlüğü
  denge : {"konusma": -24, "bosluk": -14, "ortam": -25}                  isteğe bağlı; anlatıma göre dB (aşağıdaki DENGE)
an: saniye ya da sahne.js ile aynı yazım: "6:kestirerek-.1", "3:65%", "3:üç#2", "7:son"
"""
import json, re, subprocess, sys, unicodedata
from pathlib import Path
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR, TAU = 44100, 2 * np.pi
rg = np.random.default_rng(7)


# ---- yapı taşları
def n(s): return max(1, int(s * SR))
def tt(s): return np.arange(n(s)) / SR
def suz(x, lo=None, hi=None, d=2):
    if lo and hi: s = butter(d, [lo, hi], "band", fs=SR, output="sos")
    elif lo: s = butter(d, lo, "high", fs=SR, output="sos")
    else: s = butter(d, hi, "low", fs=SR, output="sos")
    return sosfilt(s, x)
def gur(s): return rg.standard_normal(n(s))
def zarf(s, a, r):
    t = tt(s); return np.clip(t / max(a, 1e-4), 0, 1) * np.clip((s - t) / max(r, 1e-4), 0, 1)
def son(s, k): return np.exp(-tt(s) * k)
def sin_(f, s): return np.sin(TAU * np.cumsum(np.broadcast_to(f, n(s))) / SR)
def kay(a, b, s, us=1.0): return a * (b / a) ** (np.linspace(0, 1, n(s)) ** us)
def bir(x): return x / (np.abs(x).max() + 1e-9)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def koy(x, y, t):
    i = n(t) if t > 0 else 0; y = y[: max(0, len(x) - i)]; x[i:i + len(y)] += y; return x
def supur(s, f0, f1, q=.35):
    """yükselip alçalan bant gürültüsü (vızıltı)"""
    g, o, m = gur(s), np.zeros(n(s)), 24
    for i in range(m):
        f = f0 * (f1 / f0) ** (i / (m - 1)); w = np.exp(-((np.linspace(0, 1, n(s)) * (m - 1) - i) / 1.6) ** 2); o += suz(g, f * (1 - q), min(f * (1 + q), 20000), 1) * w
    return o


# ---- efektler (hepsi tek kanal, tepe 1)
def f_darbe(): return suz(gur(.7), None, 900) * son(.7, 9) * .8 + sin_(kay(150, 42, .7, .4), .7) * son(.7, 5)
def f_alt(): return sin_(kay(74, 30, 1.8, .5), 1.8) * son(1.8, 2.2) + suz(gur(1.8), None, 160) * son(1.8, 4) * .8
def f_suzul(): return supur(.55, 350, 3800) * np.sin(np.linspace(0, np.pi, n(.55))) ** 2
def f_suzul_uzun(): return supur(1.3, 200, 2600) * np.sin(np.linspace(0, np.pi, n(1.3))) ** 1.5
def f_yuksel(): return supur(1.5, 240, 5200) * np.linspace(0, 1, n(1.5)) ** 3 + sin_(kay(110, 440, 1.5), 1.5) * np.linspace(0, 1, n(1.5)) ** 3 * .02
def f_kesik(): return suz(gur(.09), 1500, 9000) * son(.09, 60)
def f_pat(): return sin_(kay(620, 1500, .12, .6), .12) * son(.12, 26)
def f_tik(): return suz(gur(.05), 2500, 9000) * son(.05, 130) + sin_(2100, .05) * son(.05, 110) * .5
def f_kapi():
    v = lambda: bir(sin_(kay(210, 118, .3, .4), .3) * son(.3, 20) + sin_(431, .3) * son(.3, 34) * .35 + suz(gur(.3), 200, 2600) * son(.3, 70)); return v()
def f_kapi_metal(): return bir(f_kapi()) * .8 + (sin_(287, .3) * .3 + sin_(733, .3) * .2 + sin_(1210, .3) * .1) * son(.3, 12)
def f_cam():
    o = np.zeros(n(1.0)); t = 0
    for i in range(16): koy(o, suz(gur(.05), 1800, 13000) * son(.05, 110) * rg.uniform(.3, 1) + sin_(rg.uniform(2400, 6800), .05) * son(.05, 90) * .4, t); t += rg.exponential(.03) * (1 + i * .12)
    return koy(o, suz(gur(.12), 600, 9000) * son(.12, 40) * 1.6, 0)
def f_kabarcik():
    o = np.zeros(n(1.6))
    for i in range(26): f = rg.uniform(260, 1100); koy(o, sin_(kay(f, f * 1.7, .07), .07) * zarf(.07, .008, .05) * rg.uniform(.2, 1), rg.uniform(0, 1.5))
    return o
def f_tas():
    o = suz(gur(1.7), None, 420) * son(1.7, 2.4)
    for i in range(34): koy(o, suz(gur(.07), rg.uniform(250, 900), rg.uniform(1500, 4200)) * son(.07, 55) * rg.uniform(.3, 1.4), rg.uniform(0, 1.1))
    return o
def f_can(m=81): return sum(sin_(hz(m) * k, 1.8) * son(1.8, 2.4 + i * 1.8) * a for i, (k, a) in enumerate([(1, 1), (2.01, .4), (3.02, .2), (5.4, .09)]))
def f_kalp():
    v = lambda a: sin_(kay(88, 42, .22, .5), .22) * son(.22, 17) * a; return koy(koy(np.zeros(n(.8)), v(1), 0), v(.7), .24)
def f_metal():
    s = 1.9; f = 96 + 26 * np.cumsum(gur(s)) / 260; f = np.clip(suz(f, None, 6), 60, 170); return sum(sin_(f * k, s) * a for k, a in [(1, 1), (2.76, .5), (5.4, .26), (8.9, .1)]) * zarf(s, .3, 1.1) * (.7 + .3 * suz(gur(s), None, 24) * 6)
def f_buhar(): return suz(gur(1.3), 2200, 11000) * zarf(1.3, .02, 1.1) ** 1.6
def f_sap(): return suz(gur(.3), 300, 3600) * son(.3, 22) + sin_(kay(340, 90, .3, .5), .3) * son(.3, 18)
def f_surt():
    s = .7; return suz(gur(s), 900, 5200) * zarf(s, .08, .3) * (.55 + .45 * np.sin(TAU * 19 * tt(s)))
def f_kapak(): return koy(koy(np.zeros(n(1.0)), bir(f_metal()[: n(.8)]) * .35, 0), bir(suz(gur(.35), 120, 2200) * son(.35, 24) + sin_(kay(180, 80, .35), .35) * son(.35, 14)), .45)
def f_kes(): return sum(sin_(kay(f, f * .16, 1.6, 1.4), 1.6) * a for f, a in [(120, 1), (240, .5), (360, .3), (720, .12)]) * zarf(1.6, .01, 1.2)
def f_ac(): return koy(koy(np.zeros(n(1.3)), suz(gur(.1), 300, 6000) * son(.1, 45) * 1.3, 0), sum(sin_(kay(f * .5, f, 1.2, .3), 1.2) * a for f, a in [(100, 1), (200, .5), (300, .25), (900, .05)]) * zarf(1.2, .05, .9) * .6, .05)
def f_telefon():
    s = 1.0; t = tt(s); return (sin_(1180, s) + sin_(1480, s) * .8) * (np.sin(TAU * 22 * t) > -.2) * zarf(s, .005, .25)
def f_kivilcim():
    o = suz(gur(1.1), 2600, 12000) * son(1.1, 2.6) * .5; o += sum(sin_(f * (1 + .01 * np.sin(TAU * 31 * tt(1.1))), 1.1) * a for f, a in [(1730, .3), (2610, .22), (3970, .16)]) * son(1.1, 3); return o
def f_halat(): return koy(suz(gur(.5), 400, 7000) * son(.5, 26), sin_(kay(520, 95, .5, .35), .5) * son(.5, 9) * .9, .01)
def f_balta(): return koy(koy(np.zeros(n(.7)), suz(gur(.2), 250, 5200) * son(.2, 34) * 1.2, 0), sin_(kay(230, 72, .5, .5), .5) * son(.5, 13), 0)
def f_adim(): return suz(gur(.14), 90, 1500) * son(.14, 40)
def f_isirik():
    o = np.zeros(n(.4))
    for i in range(12): koy(o, suz(gur(.03), 1200, 8000) * son(.03, 120) * rg.uniform(.4, 1), .02 * i + rg.uniform(0, .02))
    return o
def f_yudum(): return koy(np.pad(suz(gur(.32), 900, 4200) * zarf(.32, .15, .1) * .5, (0, n(.3))), sin_(kay(180, 320, .12), .12) * zarf(.12, .02, .08), .38)
def f_bip(m=88): return sin_(hz(m), .14) * zarf(.14, .004, .05) + sin_(hz(m) * 2, .14) * zarf(.14, .004, .05) * .15
def f_telsiz(): return koy(suz(gur(.8), 700, 3200) * zarf(.8, .01, .05) * .6, bir(f_bip(84)) * .5, .02)
def f_yut(): return koy(sin_(kay(300, 62, .5, .6), .5) * zarf(.5, .02, .2), suz(gur(.2), 200, 1500) * son(.2, 22), .3)
def f_jole():
    s = .9; t = tt(s); return suz(gur(s), 120, 900) * (.5 + .5 * np.sin(TAU * (9 - 4 * t) * t)) * zarf(s, .03, .5)
def f_kum(): return suz(gur(1.0), 1500, 7000) * np.sin(np.linspace(0, np.pi, n(1.0))) ** 2 * .7
def f_kibar(m=76):
    return sum(sin_(hz(m) * k, 1.4) * son(1.4, 3.5 + 2 * k) * a for k, a in [(1, 1), (2, .28), (3, .1)])
def f_robot():
    o = np.zeros(n(.75))
    for i, m in enumerate([84, 91, 88]): koy(o, sin_(hz(m) * (1 + .02 * np.sin(TAU * 26 * tt(.16))), .16) * zarf(.16, .01, .06), i * .17)
    return o
# Anlatıma göre hedef seviyeler (dB, 150-6000 Hz). Referans videolar dinlenerek kondu: anlatım hep önde, müzik boşlukta açılır, ortam ancak fark edilir.
DENGE = {"konusma": -24, "bosluk": -14, "ortam": -25}
# Efekt türü kırpması: geçiş vızıltısı ve çizgi-film kabarcığı geride, gerçek temas sesleri önde kalsın
KIRP = {"suzul": -4, "suzul_uzun": -3, "yuksel": -2, "kabarcik": -3, "alt": -2, "pat": -2, "robot": -3, "bip": -2, "buhar": -2, "kibar": -1, "cam": 2}
FX = {k[2:]: v for k, v in list(globals().items()) if k.startswith("f_")}


# ---- ortam yatakları
def dalga(s, hizi, a=.5):
    x = np.interp(np.arange(n(s)), np.linspace(0, n(s), max(4, int(s * hizi) + 2)), rg.uniform(1 - a, 1, max(4, int(s * hizi) + 2))); return x
def ortam(tur, s):
    g = lambda: gur(s)
    if tur == "ruzgar": y = suz(g(), 180, 900) * dalga(s, .9, .75) + suz(g(), 900, 2600) * dalga(s, 1.3, .9) * .35
    elif tur == "firtina": y = suz(g(), 120, 1800) * dalga(s, 1.6, .6) + suz(g(), None, 140) * 1.4
    elif tur == "sualti": y = suz(g(), None, 190) * dalga(s, .5, .4) * 2 + sin_(52, s) * .5 * dalga(s, .4, .5)
    elif tur == "ugultu": y = sin_(60, s) + sin_(120, s) * .5 + sin_(181, s) * .2 + suz(g(), 200, 900) * .5
    elif tur == "kan": t = tt(s); y = suz(g(), None, 420) * (.45 + .55 * np.abs(np.sin(np.pi * 1.15 * t)) ** 3) * 1.6
    elif tur == "ates": y = suz(g(), None, 500) * dalga(s, 5, .5); [koy(y, suz(gur(.02), 1500, 9000) * son(.02, 200) * rg.uniform(1, 5), rg.uniform(0, max(.01, s - .03))) for _ in range(int(s * 9))]
    elif tur == "sehir": y = suz(g(), 60, 420) * dalga(s, .4, .4) + suz(g(), 420, 1400) * .12
    elif tur == "uzay": y = (sin_(55, s) + sin_(82.6, s) * .6 + sin_(110.4, s) * .4) * dalga(s, .5, .5)
    else: raise SystemExit(f"ortam türü yok: {tur}")
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * .25


# ---- müzik: ped + alt bas + keçe piyano + nabız
AKOR = {"gerilim": [[0, 3, 7], [0, 3, 8], [-2, 3, 7], [0, 1, 7]], "merak": [[0, 7, 14, 15], [-4, 3, 10, 15], [3, 10, 14, 19], [-2, 5, 14, 17]], "nabiz": [[0, 3, 7], [-4, 3, 8], [-7, 0, 5], [-5, 2, 7]], "huzun": [[0, 3, 10, 14], [-4, 3, 7, 14], [-7, 0, 8, 12], [-5, 2, 5, 10]], "acilis": [[-4, 3, 8, 15], [-2, 5, 10, 14], [0, 7, 10, 15], [3, 10, 15, 19]]}
def ped(f, s, par):
    t = tt(s); y = np.zeros(n(s))
    for d in (-.005, .0, .006):
        ph = f * (1 + d) * t + rg.random(); y += 2 * (ph % 1) - 1
    return suz(y, None, par, 2) * zarf(s, min(1.1, s * .3), min(1.4, s * .4))
def piyano(m, s=2.6, g=1.0): f = hz(m); return sum(np.sin(TAU * f * k * (1 + .0004 * k * k) * tt(s)) * a * son(s, 1.7 + k * 1.1) for k, a in [(1, 1), (2, .45), (3, .18), (4, .08)]) * np.clip(tt(s) / .006, 0, 1) * g
def muzik(pl, T, an):
    L, R = np.zeros(n(T)), np.zeros(n(T)); kok, v = pl.get("kok", 38), 60 / pl.get("tempo", 84); B = [(an(a), m, g) for a, m, g in pl["bolumler"]]
    for i, (a, mod, g) in enumerate(B):
        b = B[i + 1][0] if i + 1 < len(B) else T
        if mod == "sus" or b - a < .2: continue
        ak, j, t = AKOR[mod], 0, a; olc = v * 4
        while t < b - .05:
            s = min(olc, b - t); A = ak[j % len(ak)]; u = min(s + 1.2, T - t); par = {"gerilim": 520, "merak": 900, "nabiz": 640, "huzun": 760, "acilis": 1300}[mod]
            for q, x in enumerate(A): y = ped(hz(kok + 12 + x), u, par) * .05 * g; pan = .5 + .32 * (-1) ** q; koy(L, y * (1 - pan) * 1.4, t); koy(R, y * pan * 1.4, t)
            alt = sin_(hz(kok + A[0]), u) * zarf(u, .05, .6) * .13 * g; koy(L, alt, t); koy(R, alt, t)
            if mod in ("merak", "huzun", "acilis"):
                D = [A[k % len(A)] + 24 + 12 * (k // len(A)) for k in ([0, 2, 1, 3, 2, 1] if mod != "acilis" else [0, 1, 2, 3, 2, 3, 1, 2])]; ad = olc / len(D)
                for k, x in enumerate(D):
                    if k * ad < s: y = piyano(kok + x, 2.4, .085 * g * (1 if k % 3 == 0 else .7)); p = .5 + .25 * np.sin(k * 2.1); koy(L, y * (1 - p) * 1.4, t + k * ad); koy(R, y * p * 1.4, t + k * ad)
            if mod in ("nabiz", "gerilim"):
                m8 = 8 if mod == "nabiz" else 4
                for k in range(m8):
                    if k * olc / m8 < s: y = suz(2 * ((hz(kok + 12 + A[0]) * tt(.22)) % 1) - 1, None, 420) * son(.22, 15) * .16 * g * (1 if k % 2 == 0 else .6); koy(L, y, t + k * olc / m8); koy(R, y, t + k * olc / m8)
            t += olc; j += 1
    return np.stack([L, R])


def yanki(x, s=2.2, on=.018):
    ir = np.stack([suz(gur(s), 180, 5200) * son(s, 6.9 / s) for _ in (0, 1)]); ir[:, : n(on)] = 0; ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); return np.stack([fftconvolve(x[i], ir[i])[: x.shape[1]] for i in (0, 1)])


def ana():
    D = Path(sys.argv[1]); mk = json.loads((D / "miks.json").read_text()); ses = json.loads((D / "ses.json").read_text()); lufs = float(sys.argv[sys.argv.index("--lufs") + 1]) if "--lufs" in sys.argv else -15
    katla = lambda s: re.sub(r"[\W_]", "", unicodedata.normalize("NFC", s.replace("I", "ı").replace("İ", "i").lower())); S1 = {l["id"]: l for l in ses["satirlar"]}
    def an(q):
        if not isinstance(q, str): return float(q)
        ek, m = 0.0, re.match(r"^(.*?)([+-]\d*\.?\d+)$", q)
        if m: q, ek = m[1], float(m[2])
        i, _, w = q.partition(":"); l = S1[i]
        if not w: return l["bas"] + ek
        if w == "son": return l["bit"] + ek
        if w.endswith("%"): return l["bas"] + (l["bit"] - l["bas"]) * float(w[:-1]) / 100 + ek
        k, _, c = w.partition("#"); b = [x for x in l["kelimeler"] if katla(x[0]).startswith(katla(k))]
        if len(b) < int(c or 1): raise SystemExit(f"kelime yok: {q}")
        return b[int(c or 1) - 1][1] + ek
    T = float(mk["sure"]); N = n(T)
    var = (D / "anlatim.wav").exists()  # --sessiz taslakta anlatım yoktur: yalnız müzik ve efekt
    if not var: print("  anlatim.wav yok: yalnız müzik ve efekt karıştırılıyor")
    ham = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(D / "anlatim.wav"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout if var else b""
    an_ = np.zeros(N); v = np.frombuffer(ham, np.float32)[:N]; an_[: len(v)] = v; an_ = suz(an_, 75); dol = np.abs(an_); dol = dol > .02; an_ *= .17 / np.sqrt(np.mean(an_[dol] ** 2)) if dol.any() else 1
    zr = suz(np.abs(an_), None, 4, 1); zr = np.clip(zr / .06, 0, 1); zr = np.maximum(zr, np.roll(zr, -n(.12)))  # kısma kelimeden biraz önce başlar
    DB = {**DENGE, **mk.get("denge", {})}; VR = np.sqrt(np.mean(suz(an_[dol], 150, 6000) ** 2)) if dol.any() else .15
    guc = lambda x, m: np.sqrt(np.mean(suz(x.mean(0), 150, 6000)[m] ** 2)) if m.sum() > SR // 4 else 0
    kis = 10 ** ((DB["konusma"] - DB["bosluk"]) / 20 * zr)                                                  # anlatım altında müzik çekilir
    mz = muzik(mk["muzik"], T, an); mz = (mz * .55 + yanki(mz, 2.8) * .38); mz -= .35 * np.stack([suz(x, None, 110) for x in mz]); es = suz(mz.mean(0) ** 2, None, 3, 1) > 1e-3 * np.mean(mz ** 2) * 10
    mz *= VR * 10 ** (DB["bosluk"] / 20) / (guc(mz, es) or 1) * kis * 10 ** (mk["muzik"].get("dB", 0) / 20)
    ot = np.zeros((2, N))
    for a, b, tur, db in mk.get("ortam", []):
        a, b = an(a), min(an(b), T); s = b - a
        for c in (0, 1): koy(ot[c], ortam(tur, s) * zarf(s, min(.35, s / 3), min(.35, s / 3)) * 10 ** (db / 20), a)
    ot *= VR * 10 ** ((DB["ortam"] + 4) / 20) / .025 * (1 - .37 * zr); ef = np.zeros((2, N))
    for e in mk.get("efekt", []):
        a, tur, db = an(e[0]), e[1], e[2]; pan = e[3] if len(e) > 3 else 0; per = e[4] if len(e) > 4 else 0
        if tur not in FX: raise SystemExit(f"efekt yok: {tur} ({', '.join(sorted(FX))})")
        y = bir(FX[tur]()) * .5 * 10 ** ((db + KIRP.get(tur, 0)) / 20)
        if per: k = 2 ** (per / 12); y = np.interp(np.arange(0, len(y) - 1, k), np.arange(len(y)), y)
        for c, w in ((0, np.cos((pan + 1) * np.pi / 4)), (1, np.sin((pan + 1) * np.pi / 4))): koy(ef[c], y * w * 1.2, max(0, a))
    ef = (ef + yanki(ef, mk.get("oda", 1.4)) * mk.get("yanki", .22)) * 1.15 * (1 - .45 * zr); an2 = np.stack([an_, an_]); an2 = an2 + yanki(an2, .7) * .045
    # denetim: konuşma sırasında anlatım - yatak farkı (dB, 300-4000 Hz); 9 dB altı satır yazdırılır
    b_, a_ = suz((mz + ot + ef).mean(0), 300, 4000), suz(an_, 300, 4000)
    for l in ses["satirlar"] if var else []:
        i, j = n(l["bas"]), n(l["bit"]); g = 20 * np.log10((np.sqrt(np.mean(a_[i:j] ** 2)) + 1e-9) / (np.sqrt(np.mean(b_[i:j] ** 2)) + 1e-9))
        if g < 9 or "--denet" in sys.argv: print(f"  satır {l['id']}: anlatım yataktan {g:.0f} dB yukarıda" + (" (AZ)" if g < 9 else ""))
    if "--denet" in sys.argv and dol.any():
        ko, bo = zr > .8, zr < .15; d = lambda x, m: 20 * np.log10((guc(x, m) + 1e-9) / VR)
        print(f"  müzik: konuşmada {d(mz, ko & es):.0f}, boşlukta {d(mz, bo & es):.0f} dB | ortam {d(ot, ko):.0f}/{d(ot, bo):.0f} | efekt {d(ef, ko):.0f}/{d(ef, bo):.0f} | müziksiz süre %{100 * (1 - es.mean()):.0f}")
    x = an2 + mz + ot + ef; x *= np.stack([np.sin(np.clip((T - np.arange(N) / SR) / 1.1, 0, 1) * np.pi / 2)] * 2); x = np.tanh(x * 1.1) / 1.1
    p = subprocess.run(["ffmpeg", "-y", "-loglevel", "info", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", f"loudnorm=I={lufs}:TP=-1.5:LRA=11:print_format=summary", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", str(D / "ses.m4a")], input=x.T.astype(np.float32).tobytes(), capture_output=True)
    if p.returncode: raise SystemExit(p.stderr.decode()[-800:])
    print(D.name, " ".join(re.findall(r"Output (?:Integrated|True Peak):\s+\S+ \S+", p.stderr.decode())), f"{T:.1f} sn, {len(mk.get('efekt', []))} efekt")


if __name__ == "__main__": ana()
