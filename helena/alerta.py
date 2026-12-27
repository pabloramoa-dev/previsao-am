"""Vídeo de alerta da Helena a partir do aviso OFICIAL (consulta do plantão AM).

    python -m helena.alerta --consulta output/plantao_am/consulta.json --saida output/plantao_am

Modelo aprovado pelo titular em 27/12/2026. Todo número, risco e efeito visual
vem do texto do aviso: granizo só aparece se o órgão citar granizo, e assim por
diante. A política (só laranja/vermelho, 1 por dia) é a de politica_alertas.py,
já aplicada na coleta.
"""
from __future__ import annotations

import argparse
import json
import re
import tempfile
import unicodedata
from datetime import datetime
from pathlib import Path

import yaml

import politica_alertas as pol

RAIZ = Path(__file__).resolve().parents[1]
CTA = "Digite o nome da sua cidade aqui embaixo que eu te envio a previsão atualizada."
MOLHADOS = {"temporal", "chuva", "granizo", "inundacao", "alagamento", "enxurrada", "deslizamento"}
_N = r"(\d+(?:[.,]\d+)?)"
_MAIS = r"(?:superior(?:es)?\s+a|maior(?:es)?\s+(?:que|do que)|acima\s+de|mais\s+de)\s+"


def normal(s):
    return "".join(c for c in unicodedata.normalize("NFD", str(s)) if not unicodedata.combining(c)).casefold().strip()


def lista(xs):
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " e " + xs[-1]


def _medida(texto, unidade):
    """(valor, passou): o teto da faixa oficial ou o piso de 'superior a'."""
    m = re.search(_MAIS + _N + r"\s*" + unidade, texto, re.I)
    if m:
        return m.group(1).replace(".", ","), True
    m = re.search(_N + r"\s*(?:e|a|-|–)\s*" + _N + r"\s*" + unidade, texto, re.I)
    if m:
        return m.group(2).replace(".", ","), False
    m = re.search(r"(?:até|de)\s+" + _N + r"\s*" + unidade, texto, re.I)
    return (m.group(1).replace(".", ","), False) if m else (None, False)


def riscos(texto):
    """Riscos citados no aviso, com fala e cartão. Nada é presumido."""
    limpo = re.sub(r"<[^>]+>", " ", texto)
    t = normal(limpo)
    saida = []
    v, passou = _medida(limpo, r"mm\s*/\s*dia")
    nota, fala = "no dia", "em um dia"
    if v is None:
        v, passou = _medida(limpo, r"mm\s*/\s*h")
        nota, fala = "por hora", "por hora"
    if v:
        q = "mais de" if passou else "até"
        saida.append(dict(id="chuva", titulo="CHUVA", valor=f'{q} <b data-n="{v}"></b> mm', nota=nota, fala=f"Pode chover {q} {v} milímetros {fala}."))
    v, passou = _medida(limpo, r"km\s*/\s*h")
    if v:
        saida.append(dict(id="vento", titulo="VENTO", valor=f'{"mais de" if passou else "até"} <b data-n="{v}"></b> km/h', nota="rajadas",
                          fala=f"Os ventos podem {'passar de' if passou else 'chegar a'} {v} quilômetros por hora."))
    if re.search(r"descargas? eletricas?|\braios?\b|trovoada", t):
        saida.append(dict(id="raio", titulo="RAIOS", valor="<b>RISCO</b>", nota="de descargas elétricas", fala="Há risco de raios."))
    if "granizo" in t and not re.search(r"(sem|nao ha)[^.]{0,25}granizo", t):
        saida.append(dict(id="granizo", titulo="GRANIZO", valor="<b>PODE CAIR</b>", nota="pedras de gelo", fala="E pode cair granizo." if saida else "Pode cair granizo."))
    return saida


def orientar(tipos):
    tipos = set(tipos)
    if tipos & {"deslizamento"}:
        return "Quem mora em encosta: ao ver rachaduras ou ouvir estalos, saia de casa.", "VIU RACHADURA?<br>SAIA DE CASA", False
    if tipos & {"temporal", "granizo"}:
        return "Fique longe de árvores e não atravesse rua alagada.", "LONGE DE ÁRVORES<br>E DE RUA ALAGADA", True
    if tipos & {"chuva", "inundacao", "alagamento", "enxurrada"}:
        return "Não atravesse rua alagada, a pé ou de carro.", "NÃO ATRAVESSE<br>RUA ALAGADA", True
    if tipos & {"vento", "ciclone", "tornado"}:
        return "Fique longe de árvores, placas e fios.", "LONGE DE ÁRVORES,<br>PLACAS E FIOS", False
    if "calor" in tipos:
        return "Evite o sol nas horas mais quentes e beba água.", "EVITE O SOL FORTE<br>E BEBA ÁGUA", False
    if "umidade" in tipos:
        return "Beba bastante água e não faça queimadas.", "BEBA ÁGUA E NÃO<br>FAÇA QUEIMADAS", False
    if "frio" in tipos:
        return "Agasalhe crianças e idosos.", "AGASALHE CRIANÇAS<br>E IDOSOS", False
    return "Siga as orientações da Defesa Civil.", "SIGA A<br>DEFESA CIVIL", False


def montar(rel, agora, cadastro, destaques, legenda=""):
    avisos = [a for a in rel["avisos_oficiais"] if datetime.fromisoformat(a["fim"]) > agora]
    if not avisos:
        raise SystemExit("sem aviso oficial vigente: nada a gerar")
    topo = max(pol.nivel(a) for a in avisos)
    grupo = [a for a in avisos if pol.nivel(a) == topo]
    if topo < 2:
        raise SystemExit("aviso abaixo de laranja: nada a gerar")
    oficial = {normal(n): n for n in cadastro}
    cidades = {oficial[normal(c)] for a in grupo for c in a["cidades"] if normal(c) in oficial}
    if not cidades:
        raise SystemExit("aviso sem município do Amazonas reconhecido")
    peso = {n: k for k, n in enumerate(destaques)}
    cidades = sorted(cidades, key=lambda n: (peso.get(n, 999), normal(n)))
    n = len(cidades)
    tz = agora.tzinfo
    ini = min(datetime.fromisoformat(a["inicio"]) for a in grupo).astimezone(tz)
    fim = max(datetime.fromisoformat(a["fim"]) for a in grupo).astimezone(tz)
    sem_nivel = all(a.get("severidade") not in ("Severe", "Extreme") for a in grupo)
    cor = "vermelho" if topo >= 3 else "laranja"
    nome = "Alerta oficial" if sem_nivel else f"Alerta {cor}"
    eventos = list(dict.fromkeys(re.sub(r"^SIMULAÇÃO\s*—\s*", "", a["evento"]).strip() for a in grupo))[:2]
    ev = " e ".join(e.lower() for e in eventos)
    texto = " ".join(str(a.get("descricao") or "") for a in grupo)
    tipos = [a["tipo"] for a in grupo]
    rs = riscos(texto)
    onde = "todo o Amazonas" if n == 62 else lista(cidades) if n <= 3 else f"{n} cidades"
    falas = [("alerta", f"Atenção, Amazonas! {nome} de {ev} para {onde}.")]
    if n <= 3:
        falas.append(("cidades", "Se você mora nessa área, fique atento."))
    elif n == 62:
        falas.append(("cidades", "O aviso vale para os 62 municípios do estado."))
    else:
        completa = n <= 12 or (legenda and all(c in legenda for c in cidades))
        falas.append(("cidades", f"Veja se a sua está na lista. Entre elas, {lista(cidades[:3])}." + ("" if n <= 12 else " A lista completa está na legenda." if completa else "")))
    falas += [(r["id"], r["fala"]) for r in rs]
    janela = pol.janela_falada(ini, fim, agora)
    falas.append(("quando", "O alerta " + janela[0].lower() + janela[1:]))
    ori, cartao, agua = orientar(tipos)
    falas.append(("fazer", ori + " Em caso de emergência, ligue para a Defesa Civil: um, nove, nove."))
    falas.append(("cta", "Compartilhe este alerta. " + CTA))

    def hora(d):
        return f"{d.hour}h" + (f"{d.minute:02d}" if d.minute else "")
    dia = lambda d: pol._dia(d, agora).upper()  # noqa: E731
    quando = (["COMEÇA " + dia(ini), hora(ini)] if ini > agora else ["SITUAÇÃO", "JÁ VALE"]) + ["TERMINA " + dia(fim), hora(fim)]
    fontes = " e ".join(sorted({a["fonte"] for a in grupo}))
    emitido = datetime.fromisoformat(rel["emitido_em"]).astimezone(tz)
    mostra = cidades if n <= 12 else cidades[:11] + [f"+ {n - 11} CIDADES"]
    ed = dict(nivel=cor, cidades=cidades, lista=mostra, destaque=cidades[0], riscos=rs,
              titulo="ALERTA<br>" + ("OFICIAL" if sem_nivel else cor.upper()),
              subtitulo=f"{' E '.join(e.upper() for e in eventos)} EM " + ("TODO O AMAZONAS" if n == 62 else f"{n} CIDADE{'S' if n > 1 else ''}"),
              barra="ALERTA OFICIAL" if sem_nivel else f"ALERTA {cor.upper()} · {'GRANDE PERIGO' if topo >= 3 else 'PERIGO'}",
              cab_cidades="CIDADE DO ALERTA" if n == 1 else f"AS {n} CIDADES DO ALERTA", quando=quando, fazer=cartao, agua=agua,
              chuva=bool(set(tipos) & MOLHADOS) or any(r["id"] == "chuva" for r in rs), nuvens=bool(set(tipos) & (MOLHADOS | {"vento", "ciclone", "tornado"})),
              raios=any(r["id"] == "raio" for r in rs) or "temporal" in tipos,
              exemplo=f"Minha cidade é {cidades[min(1, n - 1)]}", simulacao=bool(rel.get("simulacao")),
              fonte=f"Fonte: {fontes} · Consulta em {emitido:%d/%m} às {emitido:%H}h{emitido:%M} · Horários de Manaus")
    return ed, falas


def temporal_sonoro(tl, ed, destino):
    """Chuva, vento, trovão e granizo sintetizados: só os sons do que o aviso cita."""
    import numpy as np
    import soundfile as sf
    sr, d = 48000, tl["D"]
    n, ids = int(d * sr), {r["id"] for r in ed["riscos"]}
    r, t, s = np.random.default_rng(7), np.arange(int(d * sr)) / sr, {k: v[0] - .12 for k, v in tl["seg"].items()}
    fim = s["quando"]

    def banda(x, a, b, rosa=False):
        f = np.fft.rfftfreq(len(x), 1 / sr)
        g = 1 / (1 + (a / np.maximum(f, 1)) ** 4) / (1 + (f / b) ** 4)
        if rosa:
            g = g / np.sqrt(np.maximum(f, 20) / 20)
        y = np.fft.irfft(np.fft.rfft(x) * g, len(x))
        return y / np.abs(y).max()

    def ez(x):
        u = np.clip(x, 0, 1)
        return u * u * (3 - 2 * u)

    def env(a, b, e=.4):
        return ez((t - a) / e) * (1 - ez((t - b) / e))

    y = np.zeros((n, 2))
    for k in (0, 1):
        g = np.random.default_rng(k + 1)
        if ed["chuva"]:
            y[:, k] += banda(g.standard_normal(n), 500, 7500, True) * (.10 + (.17 * env(s["chuva"], s["chuva"] + 3.2) if "chuva" in ids else 0) + (.05 * env(s["vento"], fim) if "vento" in ids else 0))
        if "vento" in ids:
            v = g.standard_normal(n)
            y[:, k] += (banda(v, 170, 620) * (.6 + .4 * np.sin(t * 2.3 + k * .4) * np.sin(t * .9)) + .5 * banda(v, 650, 1100) * np.clip(np.sin(t * 1.7), 0, 1)) * .36 * env(s["vento"] - .2, fim + .2, .5)

    def trovao(t0, ganho, pan, longe):
        m = int(3.6 * sr)
        u = np.arange(m) / sr
        ronco = banda(r.standard_normal(m), 28, 170 if longe else 260, True) * np.exp(-u * 1.25) * (.55 + .45 * np.sin(u * 17 + r.random() * 6) * np.sin(u * 7.3)) * np.clip(u / .04, 0, 1)
        estalo = banda(r.standard_normal(m), 300, 5200) * np.exp(-u * 13) * (.2 if longe else 1)
        z = (ronco + estalo * .6) * ganho
        i = int(t0 * sr)
        q = min(m, n - i)
        y[i:i + q, 0] += z[:q] * (1 - pan)
        y[i:i + q, 1] += z[:q] * pan
    if ed["raios"]:
        trovao(.14, .6, .62, False)
        trovao(2.75, .2, .7, True)
        trovao(s["cidades"] + 1.6, .2, .5, True)
        trovao(s["quando"] + 1.8, .2, .75, True)
        if "raio" in s:
            for k, g in ((.14, .6), (.75, .42), (1.36, .48)):
                trovao(s["raio"] + k, g, .3 + k * .2, False)
    if "granizo" in ids:
        a = s["granizo"] - .05
        while a < min(fim, s["granizo"] + 2.6):
            m = int(.05 * sr)
            u = np.arange(m) / sr
            z = (np.sin(2 * np.pi * r.uniform(1700, 5200) * u) * .5 + r.standard_normal(m) * .5) * np.exp(-u * r.uniform(90, 190)) * r.uniform(.04, .2)
            i, p = int(a * sr), r.random()
            y[i:i + m, 0] += z * (1 - p)
            y[i:i + m, 1] += z * p
            a += r.exponential(.016)
    if not (ed["chuva"] or ids):
        y += 1e-5 * r.standard_normal((n, 2))
    sf.write(destino, np.clip(y, -.98, .98).astype("f4"), sr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--consulta", default="output/plantao_am/consulta.json")
    ap.add_argument("--saida", default="output/plantao_am")
    a = ap.parse_args()
    from zoneinfo import ZoneInfo
    from . import estudio
    rel = json.loads(Path(a.consulta).read_text(encoding="utf-8"))
    saida = Path(a.saida)
    locais = [x for x in yaml.safe_load((RAIZ / "config/locais.yaml").read_text(encoding="utf-8"))["locations"] if x["type"] == "city"]
    nomes = {x["id"]: x["name"] for x in locais}
    est = yaml.safe_load((RAIZ / "config/estado.yaml").read_text(encoding="utf-8"))
    dest = [nomes[k] for k, _ in sorted((est.get("destaques") or {}).items(), key=lambda kv: kv[1]) if k in nomes]
    leg = saida / "LEGENDA.txt"
    legenda = leg.read_text(encoding="utf-8") if leg.exists() else ""
    ed, falas = montar(rel, datetime.now(ZoneInfo("America/Manaus")), list(nomes.values()), dest, legenda)
    if legenda and CTA not in legenda and len(legenda) + len(CTA) + 2 <= 2200:
        leg.write_text(legenda.rstrip() + "\n\n" + CTA, encoding="utf-8")
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        seg = estudio.narrar(falas, tmp / "voz.wav", 1.06, dict(chuva=.5, vento=.6, raio=.8, granizo=.9))
        tl = estudio.linha_do_tempo(seg, tmp / "voz.wav")
        pagina = estudio.montar_pagina(tmp, "alerta", tl, ed)
        temporal_sonoro(tl, ed, tmp / "fundo.wav")
        estudio.gravar(pagina, tl, tmp / "mudo.mp4")
        t = {s["id"]: s["ini"] for s in seg}
        fx = [("notification-alert-clear", .05, .45)] + [("whoosh-fast-soft", t[k] - .2, .22) for k in ("cidades", *([ed["riscos"][0]["id"]] if ed["riscos"] else []), "quando", "fazer", "cta")]
        estudio.mixar(tmp / "mudo.mp4", tmp / "voz.wav", tmp / "fundo.wav", .85, fx, tl["D"], saida / "REEL.mp4", laco=False)
        capa = .2 if ed["raios"] else 2.6
        estudio.foto(pagina, capa, saida / "CAPA.jpg")
    (saida / "capa_ms.txt").write_text(str(int(capa * 1000)))
    (saida / "ROTEIRO.txt").write_text("\n".join(x[1] for x in falas), encoding="utf-8")
    print("\n".join(x[1] for x in falas))


if __name__ == "__main__":
    main()
