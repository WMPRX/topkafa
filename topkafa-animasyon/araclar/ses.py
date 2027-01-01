#!/usr/bin/env python3
"""senaryo.json -> satır satır ElevenLabs seslendirme (kelime zamanlı) -> ses.json + anlatim.wav

Kullanım: python3 ses.py <ornek-klasörü> [--sessiz] | --dene <satır id> [adet]
--sessiz: API çağırmaz, süreleri heceden tahmin eder (taslak kurgu için).
--dene: o satırı farklı tohumlarla okutur (_render/dene/hepsi.mp3 + liste.json); beğenilenin tohumunu senaryo.json'a yaz. Film dosyalarına dokunmaz.
Satır alanları: id, metin, kim, once, sonra, db; telaffuz için oku (seslendirmeye giden yazım; kelime sayısı metinle aynı olmalı) ve tohum (aynı yazımın başka okuması).
Dosya düzeyinde "sozluk": {"rüzgâr": "rüz-gâar"} her satıra uygulanır. Ekranda ve çapalarda hep metin geçer.
Anahtar: ELEVENLABS_API_KEY (kimlik bilgisi vekil sunucuda ekleniyorsa gerekmez). Değişmeyen satır yeniden üretilmez (önbellek: _ses/).
"""
import base64, hashlib, json, os, re, subprocess, sys, urllib.request
from pathlib import Path

D = Path(sys.argv[1]); sessiz = "--sessiz" in sys.argv
sen = json.loads((D / "senaryo.json").read_text()); on = D / "_ses"; on.mkdir(exist_ok=True)
SR = 44100


def uret(metin, kim, tohum=None):
    v = sen["sesler"][kim]; govde = {"text": metin, "model_id": sen.get("model", "eleven_v4"), "language_code": sen.get("dil", "tr"), "voice_settings": v.get("ayar", {"stability": .5, "similarity_boost": .8})}
    if tohum is not None: govde["seed"] = tohum
    f = on / (hashlib.sha1(json.dumps([v["id"], govde], sort_keys=True).encode()).hexdigest()[:14] + ".json")
    if not f.exists():
        h = {"Content-Type": "application/json"}
        if os.environ.get("ELEVENLABS_API_KEY"): h["xi-api-key"] = os.environ["ELEVENLABS_API_KEY"]
        r = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{v['id']}/with-timestamps?output_format=mp3_44100_128", json.dumps(govde).encode(), h)
        try: f.write_bytes(urllib.request.urlopen(r, timeout=120).read())
        except urllib.error.HTTPError as e: sys.exit(f"ElevenLabs {e.code}: {e.read().decode()[:300]}")
    j = json.loads(f.read_text()); m = f.with_suffix(".mp3"); m.write_bytes(base64.b64decode(j["audio_base64"])); return m, j.get("alignment") or j["normalized_alignment"]


def okunus(l):
    """satırın seslendirmeye giden yazımı"""
    m = l.get("oku", l["metin"])
    for a, b in sen.get("sozluk", {}).items(): m = re.sub(rf"(?<!\w){re.escape(a)}", lambda x: b[0].upper() + b[1:] if x[0][0].isupper() else b, m, flags=re.I)
    return m


def sesbas(m, t):
    """kelime zamanı geç gelirse ilk ünsüz kesilmesin: t anından geriye, ses bitene kadar (en çok 0,2 sn)"""
    x = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(m), "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], capture_output=True, check=True).stdout; x = memoryview(x[: len(x) // 2 * 2]).cast("h")
    gur = lambda a: max((abs(v) for v in x[max(0, int(a * 8000)):max(0, int((a + .01) * 8000))]), default=0); esik = .012 * max(map(abs, x)); b = t
    while b > max(0, t - .2) and gur(b - .01) > esik: b -= .01
    return max(0, b - .03)


def kelimeler(al):
    out, w, a = [], "", None
    for c, s, e in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        if c.isspace():
            if w: out.append([w, a, son]); w = ""
        else:
            if not w: a = s
            w += c; son = e
    if w: out.append([w, a, son])
    return out


if "--dene" in sys.argv:
    i = sys.argv.index("--dene"); l = next(x for x in sen["satirlar"] if x["id"] == sys.argv[i + 1]); d = D / "_render" / "dene"; d.mkdir(parents=True, exist_ok=True); t, ls, cmd, f = 0., [], ["ffmpeg", "-nostdin", "-y", "-loglevel", "error"], ""
    for n in range(int((sys.argv[i + 2 :] or [4])[0])):
        m, al = uret(okunus(l), l.get("kim", "anlatici"), 100 + n); s = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(m)], capture_output=True, text=True, check=True).stdout); ls.append({"ad": f"tohum_{100 + n}", "bas": t, "bit": t + s, "metin": l["metin"]}); t += s + .8; cmd += ["-i", str(m)]; f += f"[{n}]apad=pad_dur=0.8[a{n}];"
    subprocess.run(cmd + ["-filter_complex", f + "".join(f"[a{n}]" for n in range(len(ls))) + f"concat=n={len(ls)}:v=0:a=1[o]", "-map", "[o]", "-b:a", "128k", str(d / "hepsi.mp3")], check=True); (d / "liste.json").write_text(json.dumps(ls, ensure_ascii=False)); sys.exit(print(f"{d}/hepsi.mp3: {len(ls)} okuma"))

t = sen.get("giris", .25); sat, par = [], []
for l in sen["satirlar"]:
    metin = l["metin"]; t += l.get("once", 0)
    if sessiz:
        k, x = [], 0.
        for w in re.sub(r"\[.*?\]", "", metin).split(): d = .11 + .125 * max(1, len(re.findall("[aeıioöuüAEIİOÖUÜ]", w))); k.append([w, x, x + d]); x += d + (.35 if w[-1] in ".?!" else .18 if w[-1] in ",:" else .02)
    else:
        m, al = uret(okunus(l), l.get("kim", "anlatici"), l.get("tohum")); k = [w for w in kelimeler(al) if not re.fullmatch(r"\[.*\]", w[0])]; bas = sesbas(m, k[0][1]); par.append((m, t, bas, k[-1][2] + .22, l))
        yazi = [w for w in re.sub(r"\[.*?\]", "", metin).split()]
        if len(yazi) != len(k): sys.exit(f"satır {l['id']}: oku ile metin aynı sayıda kelime olmalı ({len(k)} / {len(yazi)})")
        k = [[y, a - bas, b - bas] for y, (w, a, b) in zip(yazi, k)]
    sat.append({"id": l["id"], "kim": l.get("kim", "anlatici"), "metin": metin, "bas": round(t, 3), "bit": round(t + k[-1][2], 3), "kelimeler": [[w, round(t + a, 3), round(t + b, 3)] for w, a, b in k]})
    t = sat[-1]["bit"] + l.get("sonra", .32)
(D / "ses.json").write_text(json.dumps({"satirlar": sat}, ensure_ascii=False, indent=1))
if par:
    cmd = ["ffmpeg", "-y", "-loglevel", "error"]; f = ""
    for i, (m, a, b, c, l) in enumerate(par):
        cmd += ["-i", str(m)]; f += f"[{i}]atrim={b:.3f}:{c:.3f},asetpts=PTS-STARTPTS,aresample={SR},loudnorm=I=-17:TP=-2:LRA=7,aresample={SR},afade=t=in:d=0.015,volume={l.get('db', 0)}dB,adelay={int(a * 1000)}:all=1[a{i}];"
    f += "".join(f"[a{i}]" for i in range(len(par))) + f"amix=inputs={len(par)}:normalize=0,apad=whole_dur={t + 2:.2f}[o]"
    subprocess.run(cmd + ["-filter_complex", f, "-map", "[o]", "-ac", "1", str(D / "anlatim.wav")], check=True)
print(f"{D.name}: {sat[-1]['bit']:.1f} sn, {sum(len(l['metin']) for l in sen['satirlar'])} karakter")
