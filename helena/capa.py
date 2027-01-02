"""Escolhe a manchete da capa: o fato do dia, sem repetir o ângulo das 4 últimas.

Só usa números que o próprio Reel mostra (as dez cidades da edição).
"""
from __future__ import annotations

import json
from datetime import timedelta
from pathlib import Path

REGISTRO = Path(__file__).resolve().parents[1] / "data/helena_capas.json"

SEM_REPETIR = 4        # ângulos recentes que não voltam
CIDADES_RECENTES = 6   # cidades recentes que dão a vez a outras, se houver empate
FORTE = 50.0


def _n(v):
    return int(v + .5)


def candidatos(cid, horas, antes, turno):
    """cid: {nome:{mn,mx,mm}}; horas: {nome:{h:[t,mm]}}; antes: {nome: máxima do dia anterior}."""
    n, out = len(cid), []
    add = lambda ang, cidade, forca, grande, un, linha, apoio: out.append(
        dict(angulo=ang, cidade=cidade, forca=forca, grande=grande, unidade=un, linha=linha, apoio=apoio))
    top_mm, top_mx, top_mn = max(c["mm"] for c in cid.values()), max(c["mx"] for c in cid.values()), min(c["mn"] for c in cid.values())
    umido = sum(c["mm"] >= 1 for c in cid.values())
    for nome, c in cid.items():
        if c["mm"] == top_mm and c["mm"] >= 5:
            add("chuva", nome, c["mm"] / 12, str(_n(c["mm"])), "mm", "de chuva em", f"Maior volume entre as {n} cidades")
        if c["mx"] == top_mx:
            add("calor", nome, (top_mx - 29) / 2, f"{c['mx']}°", "", "de máxima em", f"A mais quente entre as {n} cidades")
        if c["mn"] == top_mn:
            add("fresca", nome, (25 - top_mn) / 2, f"{c['mn']}°", "", "de mínima em", f"A mais fresca entre as {n} cidades")
        if c["mm"] < .1 and umido >= n / 2:
            add("seco", nome, 1.6, "SEM<br>CHUVA", "", "prevista em", f"Chove em {umido} das {n} cidades")
        h = {int(k): v[1] for k, v in horas.get(nome, {}).items() if int(k) >= (7 if turno == "manha" else 6)}
        if h and c["mm"] >= 5:
            pico = max(h, key=h.get)
            if h[pico] >= 2.5 and h[pico] >= .25 * c["mm"]:
                add("hora", nome, h[pico] / 4, f"{pico}h", "", "é o pico da chuva em", "Hora prevista de chuva mais forte")
        if nome in antes and abs(c["mx"] - antes[nome]) >= 2:
            d = c["mx"] - antes[nome]
            add("mudanca", nome, abs(d) / 2, f"{antes[nome]}<b></b>{c['mx']}°", "", ("sobe" if d > 0 else "cai") + " a máxima em",
                "De ontem para hoje" if turno == "manha" else "De hoje para amanhã")
    for x in out:      # empate no extremo: não diz que é a única
        k = {"calor": "mx", "fresca": "mn", "chuva": "mm"}.get(x["angulo"])
        if k and sum(c[k] == cid[x["cidade"]][k] for c in cid.values()) > 1:
            x["apoio"] = {"calor": "Entre as mais quentes", "fresca": "Entre as mais frescas", "chuva": "Entre os maiores volumes"}[x["angulo"]] + f" das {n} cidades"
    return out


def escolher(cid, horas, antes, turno, historico):
    """historico: capas anteriores, da mais antiga para a mais nova ({angulo, cidade})."""
    todos = candidatos(cid, horas, antes, turno)
    forte = [x for x in todos if x["angulo"] == "chuva" and cid[x["cidade"]]["mm"] >= FORTE]
    if forte:
        return forte[0]
    recentes = {x["angulo"] for x in historico[-SEM_REPETIR:]}
    cidades = {x["cidade"] for x in historico[-CIDADES_RECENTES:]}
    livres = [x for x in todos if x["angulo"] not in recentes] or todos
    return max(livres, key=lambda x: (x["cidade"] not in cidades, x["forca"], x["cidade"]))


def ler():
    return json.loads(REGISTRO.read_text(encoding="utf-8")) if REGISTRO.exists() else []


def da_edicao(chave, fila, nomes, series, guardado, cid, alvo, turno):
    """Manchete da edição. Refazer a mesma edição não conta como repetição."""
    vespera = (alvo - timedelta(days=1)).isoformat()
    base = series.get(vespera) or guardado.get(vespera) or {}
    ids = [i for _, i in fila]
    horas = {nomes[i]: series[alvo.isoformat()][i] for i in ids}
    antes = {nomes[i]: _n(max(v[0] for v in base[i].values())) for i in ids if len(base.get(i, {})) == 24}
    return escolher(cid, horas, antes, turno, [x for x in ler() if x["edicao"] != chave])


def registrar(chave, k):
    antigas = [x for x in ler() if x["edicao"] != chave]
    novas = antigas + [dict(edicao=chave, angulo=k["angulo"], cidade=k["cidade"])]
    REGISTRO.write_text(json.dumps(novas[-20:], ensure_ascii=False, indent=1), encoding="utf-8")
