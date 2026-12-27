"""Voz, tempos, gravação e mixagem dos vídeos da Helena (previsão e alerta)."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

RAIZ = Path(__file__).resolve().parents[1]
WEB = Path(__file__).resolve().parent / "web"
SONS = RAIZ / "hyperframes/assets/dupla"
FPS = 30


def narrar(falas, destino: Path, velocidade=1.08, pausas=None):
    """falas: [(id, texto)] -> grava voz.wav e devolve [{id, texto, ini, fim}]."""
    from kokoro_onnx import Kokoro
    from src.previsao.render.characters.kokoro import garantir_modelo
    k = Kokoro(*garantir_modelo())
    estilo = k.get_voice_style("pf_dora") * .6 + k.get_voice_style("af_bella") * .25 + k.get_voice_style("af_heart") * .15
    sr, t, seg, buf = 24000, .25, [], [np.zeros(6000, "f4")]
    for ident, texto in falas:
        s, sr = k.create(texto, voice=estilo, speed=velocidade, lang="pt-br")
        s = np.asarray(s, "f4")
        alto = np.where(np.abs(s) > .01)[0]
        if not len(alto):
            raise RuntimeError(f"voz muda em {ident}")
        s = s[max(0, alto[0] - 600):alto[-1] + 1500]
        pausa = np.zeros(int((pausas or {}).get(ident, .24) * sr), "f4")
        seg.append(dict(id=ident, texto=texto, ini=round(t, 3), fim=round(t + len(s) / sr, 3)))
        buf += [s, pausa]
        t += (len(s) + len(pausa)) / sr
    sf.write(destino, np.concatenate(buf), sr)
    return seg


def linha_do_tempo(seg, voz: Path, cauda=1.3):
    x, sr = sf.read(voz)
    d = seg[-1]["fim"] + cauda
    n = int(d * FPS)
    e = np.array([np.sqrt(np.mean(x[int(i / FPS * sr):int((i + 1) / FPS * sr)] ** 2)) if int((i + 1) / FPS * sr) < len(x) else 0 for i in range(n)])
    e = np.clip((e - .008) / np.percentile(e, 92), 0, 1) ** .7
    amp, s = [], 0
    for v in e:
        s += (v - s) * (.65 if v > s else .45)
        amp.append(round(float(s), 3))
    grupos = []
    for g in seg:
        ws = g["texto"].split()
        pesos = [((len(re.findall("[aeiouáéíóúâêôãõ]", w.lower())) or (2 if w[0].isdigit() else 1)),
                  1.4 if w[-1] in ".?:!" and i < len(ws) - 1 else .7 if w[-1] == "," else 0) for i, w in enumerate(ws)]
        t, u = g["ini"], (g["fim"] - g["ini"]) / sum(a + b for a, b in pesos)
        c, meus = [], []
        for w, (a, b) in zip(ws, pesos):
            if c and sum(len(z["w"]) + 1 for z in c) + len(w) > 25:
                meus.append(c)
                c = []
            c.append(dict(w=w, s=round(t, 3), e=round(t + a * u, 3)))
            t += (a + b) * u
            if len(c) == 4 or w[-1] in ".,?:" or sum(len(z["w"]) + 1 for z in c) > 20:
                meus.append(c)
                c = []
        if c:
            meus.append(c)
        grupos += meus
    return dict(D=d, N=n, fps=FPS, amp=amp, seg={g["id"]: [g["ini"], g["fim"]] for g in seg}, W=grupos)


def montar_pagina(pasta: Path, modelo: str, tl: dict, ed: dict):
    for arq in WEB.iterdir():
        shutil.copy(arq, pasta / arq.name)
    (pasta / "edicao.js").write_text("window.TL=" + json.dumps(tl, ensure_ascii=False) + ";window.ED=" + json.dumps(ed, ensure_ascii=False) + ";", encoding="utf-8")
    return pasta / f"{modelo}.html"


def gravar(pagina: Path, tl: dict, mudo: Path):
    subprocess.run(["node", str(RAIZ / "helena/render.mjs"), str(pagina), str(tl["N"]), str(mudo)], check=True, cwd=RAIZ)


def foto(pagina: Path, t: float, destino: Path):
    subprocess.run(["node", str(RAIZ / "helena/render.mjs"), "--foto", str(pagina), str(t), str(destino)], check=True, cwd=RAIZ)


def mixar(mudo: Path, voz: Path, fundo: Path, volume: float, efeitos, d: float, saida: Path, laco=True):
    """efeitos: [(nome do sfx, tempo, volume)]"""
    c = ["ffmpeg", "-y", "-v", "error", "-i", str(mudo), "-i", str(voz)] + (["-stream_loop", "-1"] if laco else []) + ["-i", str(fundo)]
    f = (f"[1:a]highpass=f=80,acompressor=threshold=-18dB:ratio=2.3:attack=8:release=170,aresample=48000,aformat=channel_layouts=stereo,volume=1.15,apad=whole_dur={d}[v];"
         f"[v]asplit[v1][v2];[2:a]atrim=0:{d},aresample=48000,aformat=channel_layouts=stereo,volume={volume}[m0];[m0][v2]sidechaincompress=threshold=0.045:ratio=4.5:attack=15:release=320[m];")
    n = ""
    for i, (nome, t, v) in enumerate(efeitos):
        c += ["-i", str(SONS / "sfx" / f"{nome}.flac")]
        f += f"[{i + 3}:a]aresample=48000,aformat=channel_layouts=stereo,volume={v},adelay={max(0, int(t * 1000))}:all=1[s{i}];"
        n += f"[s{i}]"
    f += f"[v1][m]{n}amix=inputs={len(efeitos) + 2}:normalize=0:duration=first,atrim=0:{d},afade=t=out:st={d - .8:.3f}:d=0.8,loudnorm=I=-14:TP=-1.5:LRA=11[o]"
    c += ["-filter_complex", f, "-map", "0:v", "-map", "[o]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", str(d), "-movflags", "+faststart", str(saida)]
    subprocess.run(c, check=True)
