"""Reel diário da Helena: 10 cidades, uma de cada região, em rodízio.

    python -m helena.previsao --turno manha|noite [--saida output]

Formato aprovado pelo titular em 01/01/2027: fala curta ("Tefé: 24 a 32 graus."),
cada número acende quando é dito e o resumo fica na tela até o fim; a chuva
continua na tela e na legenda. Nenhuma cidade é fixa.
Manhã = previsão de HOJE; noite = previsão de AMANHÃ. Fonte: MET Norway.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from pathlib import Path

import requests
import yaml

from src.previsao import estado, rodizio
from src.previsao.collectors import met_no

RAIZ = Path(__file__).resolve().parents[1]
HORAS = RAIZ / "data/helena_horas.json"
AGENDA = RAIZ / "data/helena_agenda.json"
URL = "https://api.met.no/weatherapi/locationforecast/2.0/complete"
UA = {"User-Agent": "PrevisaoAM/1.0 github.com/pabloramoa-dev/previsao-am"}
DIAS = ["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"]
CTA = "Digite o nome da sua cidade aqui embaixo que eu te envio a previsão atualizada."
ORDEM = ["Grande Manaus", "Médio Amazonas", "Baixo Amazonas", "Vale do Madeira", "Vale do Purus", "Região de Coari",
         "Médio Solimões", "Alto Rio Negro", "Alto Solimões", "Vale do Juruá"]
CHUVA_ATENCAO = 50.0
DURACAO_MAX = 58.5


def arred(v: float) -> int:
    return int(v + .5) if v >= 0 else -int(-v + .5)


def _baixar(loc):
    for tentativa in range(3):
        try:
            r = requests.get(URL, params={"lat": f"{loc['latitude']:.4f}", "lon": f"{loc['longitude']:.4f}"}, headers=UA, timeout=(10, 30))
            if r.status_code == 200:
                j = r.json()
                h = met_no.to_open_meteo_shape(j)["hourly"]
                serie = {}
                for quando, t, mm in zip(h["time"], h["temperature_2m"], h["precipitation"]):
                    if t is not None and mm is not None:
                        serie.setdefault(quando[:10], {})[str(int(quando[11:13]))] = [t, mm]
                return loc["id"], serie, j["properties"]["meta"]["updated_at"]
            if r.status_code not in (429, 500, 502, 503, 504):
                break
        except (requests.RequestException, ValueError, KeyError):
            pass
        time.sleep(4 * (tentativa + 1))
    return loc["id"], None, None


def coletar(locais, dias):
    """Séries horárias; horas já passadas de hoje vêm da coleta anterior guardada."""
    with ThreadPoolExecutor(4) as ex:
        novos = list(ex.map(_baixar, locais))
    guardado = json.loads(HORAS.read_text(encoding="utf-8")) if HORAS.exists() else {}
    saida = {}
    rodadas = []
    for dia in dias:
        saida[dia] = {k: dict(v) for k, v in guardado.get(dia, {}).items()}
    for ident, serie, atualizado in novos:
        if serie is None:
            for dia in dias:            # sem dado novo, a cidade fica fora desta edição
                saida[dia].pop(ident, None)
            continue
        rodadas.append(atualizado)
        for dia in dias:
            saida[dia].setdefault(ident, {}).update(serie.get(dia, {}))
    if not rodadas:
        raise SystemExit("MET Norway sem resposta: nada a gerar")
    return saida, min(rodadas)


def resumir(horas: dict, turno: str):
    """Mínima e máxima do dia e chuva (manhã: das 6h às 24h; noite: dia inteiro)."""
    h = {int(k): v for k, v in horas.items()}
    ini = 6 if turno == "manha" else 0
    if any(x not in h for x in range(max(ini, 8) if turno == "manha" else 0, 24)):
        return None
    temps = [v[0] for v in h.values()]
    return dict(mn=arred(min(temps)), mx=arred(max(temps)), mm=round(sum(v[1] for k, v in h.items() if k >= ini), 1))


def escolher(regioes, dados, turno, alvo: date):
    """Em cada região, a cidade há mais tempo sem aparecer. Nenhuma é fixa."""
    chave = f"{alvo.isoformat()}:{turno}"
    agenda = json.loads(AGENDA.read_text(encoding="utf-8")) if AGENDA.exists() else {}
    marcadas = set(agenda.get(chave, []))
    reg = rodizio.ler()["municipios"]
    fila = []
    for rotulo in ORDEM:
        ids = [i for i in regioes[rotulo] if i in dados]
        if not ids:
            continue
        def ordem(i):
            ultima = (reg.get(i) or {}).get("ultima") or ""
            return (i not in marcadas, ultima, hashlib.sha256(f"{alvo.isoformat()}:{i}".encode()).hexdigest())
        fila.append((rotulo, min(ids, key=ordem)))
    if len(fila) < 8:
        raise SystemExit(f"só {len(fila)} regiões com dados: nada a gerar")
    return fila


def deste(d: date) -> str:
    n = DIAS[d.weekday()]
    return ("deste " if d.weekday() >= 5 else "desta ") + n


def frase(nome, c):
    return f"{nome}: {c['mn']} a {c['mx']} graus."


def mm_txt(v):
    return (str(v).replace(".", ",") if 0 < v < 1 else str(arred(v))) + " mm"


def lista(xs):
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " e " + xs[-1]


def enxugar(falas, atencao_curta=None):
    """Versões cada vez mais curtas do roteiro; mínima, máxima e aviso ficam."""
    a = [(k, re.sub(r"^Este é o resumo", "Resumo", x) if k == "quadro" else x) for k, x in falas]
    b = [(k, x.replace(" graus.", ".") if re.match(r"c\d+$", k) else x) for k, x in a]
    yield a
    yield b
    if atencao_curta and b[0][0] == "atencao":
        yield [("atencao", atencao_curta)] + b[1:]


def aviso_de_amanha(snapshot, curto=False):
    """Aviso do INMET para amanhã (alerta_amanha.py): (fala, título na tela, só_amarelo) ou None."""
    import alerta_completo as ac
    graves, _ = ac._dados_noite(snapshot)
    batidas = ac.batidas_noite(snapshot)
    if not batidas:
        return None
    if not graves:
        return batidas[0]["fala"], "", True
    x, painel = graves[0], batidas[0]["dados"]
    fala = batidas[0]["fala"]
    if not curto:
        agora = datetime.fromisoformat(snapshot["alerta_amanha"]["consultado_em"]).astimezone(estado.fuso())
        fala += " " + ac.validade_falada(x["ini"], x["fim"], agora)
    linhas = [("VALE", painel["validade_painel"])] + list(painel["extras_painel"]) + [("CIDADES", painel["detalhe"])]
    titulo = (f"<em>ALERTA {x['cor'].upper() if x['cor'] else 'OFICIAL'}</em><br>"
              f"<span style='font-size:62px'>{painel['titulo'].upper()}</span>"
              + "".join(f"<div style='font-size:46px;line-height:1.16;margin-top:8px'><em>{k}</em> {v}</div>" for k, v in linhas)
              + "<div style='font-size:36px;margin-top:8px'>Fonte: INMET</div>")
    return fala, titulo, False


def edicao(turno, agora, nomes, regioes, series, atualizado, aviso=None):
    alvo = agora.date() + timedelta(days=0 if turno == "manha" else 1)
    dados = {i: r for i, h in series[alvo.isoformat()].items() if i in nomes and (r := resumir(h, turno))}
    fila = escolher(regioes, dados, turno, alvo)
    cid = {nomes[i]: dados[i] for _, i in fila}
    foco = {f"c{k}": nomes[i] for k, (_, i) in enumerate(fila)}
    n = len(fila)
    qtd = {8: "oito", 9: "nove", 10: "dez"}[n]
    fortes = sorted(((v["mm"], nomes[i]) for i, v in dados.items() if v["mm"] >= CHUVA_ATENCAO), reverse=True)[:3]
    quando = "hoje" if turno == "manha" else "amanhã"
    # Extremos do estado inteiro (todas as cidades com dados), não só das dez.
    menor, maior = min(v["mn"] for v in dados.values()), max(v["mx"] for v in dados.values())
    dia_txt = "Hoje" if turno == "manha" else DIAS[alvo.weekday()].capitalize()
    falas = []
    titulo_at = ""
    if aviso and not aviso[2]:            # laranja ou vermelho do INMET abre o vídeo da noite
        falas.append(("atencao", aviso[0]))
        titulo_at = aviso[1]
    elif fortes:
        ns = [x[1] for x in fortes]
        falas.append(("atencao", f"Se você mora em {lista(ns)}, preste atenção! A previsão para {quando} é de até {arred(fortes[0][0])} milímetros de chuva."))
        titulo_at = f"<em>ATENÇÃO</em><br><span style='font-size:{78 if len(ns) > 1 else 100}px'>{'<br>'.join(x.upper() for x in ns)}</span><br>ATÉ {arred(fortes[0][0])} MM"
    else:   # com chuva forte, a atenção já é a abertura
        falas.append(("gancho", f"{dia_txt} no Amazonas: de {menor} a {maior} graus."))
    if aviso and aviso[2]:                # só amarelo: menção breve na abertura
        falas[0] = (falas[0][0], falas[0][1] + " " + aviso[0])
    falas += [(k, frase(nome, cid[nome])) for k, nome in foco.items()]
    falas.append(("quadro", f"Este é o resumo das {qtd} cidades."))
    falas.append(("cta", ("Às seis da tarde, tem a previsão de amanhã. " if turno == "manha" else "") + CTA))
    at = datetime.fromisoformat(atualizado.replace("Z", "+00:00")).astimezone(estado.fuso())
    curto = DIAS[alvo.weekday()].split("-")[0].upper()
    exemplo = next((nomes[i] for i in ("maues", "tefe", "coari", "parintins") if nomes.get(i) and nomes[i] not in cid), "Tefé")
    ed = dict(turno=turno, foco=foco, titulo=f"{dia_txt.upper()}<br>NO AMAZONAS<br><em style='font-size:190px;line-height:1.05'>{menor}° A {maior}°</em>", titulo_atencao=titulo_at,
              barra=f"{'HOJE' if turno == 'manha' else 'AMANHÃ'} · {curto}, {alvo:%d/%m}", cab_tabela=f"{'HOJE' if turno == 'manha' else 'AMANHÃ'}, {alvo:%d/%m}",
              exemplo=f"Minha cidade é {exemplo}",
              fonte=f"Dados: MET Norway, atualizados {at:%d/%m}, {at:%H}h{at:%M} · Horários de Manaus")
    linhas = [f"📍 {nomes[i]}: {dados[i]['mn']}° a {dados[i]['mx']}°, {mm_txt(dados[i]['mm'])}" for _, i in fila]
    legenda = (f"Previsão de {quando}, {DIAS[alvo.weekday()]} ({alvo:%d/%m}), em {n} cidades do Amazonas: mínima, máxima e chuva.\n\n"
               + (f"⚠️ Atenção: previsão de até {arred(fortes[0][0])} mm de chuva em {lista([x[1] for x in fortes])}.\n\n" if fortes else "")
               + "\n".join(linhas) + "\n\nTodo dia, uma cidade de cada região do estado. "
               + CTA + f"\n\nSiga {estado.arroba()} para a previsão do Amazonas às 6h e às 18h.\n\n"
               f"Dados: MET Norway (CC BY 4.0), atualizados em {at:%d/%m} às {at:%H}h{at:%M}. 🕐 Horários de Manaus.")
    return ed, falas, cid, fila, alvo, legenda


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--turno", choices=("manha", "noite"), required=True)
    ap.add_argument("--saida", default="output")
    a = ap.parse_args()
    from . import capa as manchete, estudio
    agora = datetime.now(estado.fuso())
    locais = [x for x in yaml.safe_load((RAIZ / "config/locais.yaml").read_text(encoding="utf-8"))["locations"] if x["type"] == "city"]
    nomes = {x["id"]: x["name"] for x in locais}
    regioes = {r["rotulo"]: r["ids"] for r in estado.carregar()["regioes"]}
    dias = [(agora.date() + timedelta(days=k)).isoformat() for k in (0, 1)]
    series, atualizado = coletar(locais, dias)
    snapshot, aviso = {}, None
    if a.turno == "noite":
        try:
            snapshot = json.loads((RAIZ / "output/snapshot.json").read_text(encoding="utf-8"))
            aviso = aviso_de_amanha(snapshot)
        except Exception as erro:         # sem o aviso, o Reel sai como sempre
            print(f"[alerta_amanha] bloco não aplicado ({erro!r}); roteiro normal")
    ed, falas, cid, fila, alvo, legenda = edicao(a.turno, agora, nomes, regioes, series, atualizado, aviso)
    from alerta_completo import legenda_noite, sem_emoji
    legenda = legenda_noite(legenda, snapshot) if a.turno == "noite" else sem_emoji(legenda)
    saida = Path(a.saida)
    saida.mkdir(parents=True, exist_ok=True)
    # O alerta que abriu as 18h aconteceu? Helena diz enquanto o resumo está na tela.
    import previsto_confirmado as pc
    confirmacao, sem_confirmacao = pc.tentar(a.turno), list(falas)
    aviso_feito = [dict(fala=falas[0][1], dados={"fonte_painel": "INMET"} if aviso and not aviso[2] else {})]
    if confirmacao:
        falas = [(k, x + " " + confirmacao["fala"]) if k == "quadro" else (k, x) for k, x in falas]
    chave = f"{alvo.isoformat()}:{a.turno}"
    try:            # capa com o fato do dia; sem ela, vale a capa antiga
        ed["capa"] = manchete.da_edicao(chave, fila, nomes, series, json.loads(HORAS.read_text(encoding="utf-8")) if HORAS.exists() else {}, cid, alvo, a.turno)
    except Exception as erro:
        print(f"[capa] manchete não aplicada ({erro!r}); capa antiga")
    HORAS.write_text(json.dumps(series, separators=(",", ":"), sort_keys=True), encoding="utf-8")
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        def caber(falas):
            # Stories aceitam até 60 s: acelera um pouco a fala só quando passar disso.
            for ritmo, pausa in ((1.1, .24), (1.12, .16), (1.16, .13), (1.2, .1)):
                seg = estudio.narrar(falas, tmp / "voz.wav", ritmo, {k: pausa for k, _ in falas})
                if seg[-1]["fim"] + 1.0 <= DURACAO_MAX:
                    return falas, seg
            # Ainda longo (aviso na abertura): enxuga o texto por etapas até caber nos Stories.
            curto = None
            if aviso and not aviso[2]:
                curto = (aviso_de_amanha(snapshot, curto=True) or [""])[0]
            for falas in enxugar(falas, curto):
                seg = estudio.narrar(falas, tmp / "voz.wav", ritmo, {k: pausa for k, _ in falas})
                if seg[-1]["fim"] + 1.0 <= DURACAO_MAX:
                    break
            return falas, seg
        falas, seg = caber(falas)
        if confirmacao and seg[-1]["fim"] + 1.0 > DURACAO_MAX:      # não coube: sai sem a confirmação
            print("[previsto] confirmação fora deste vídeo: passaria de 60 s")
            (Path(pc.RAIZ) / pc.ARQUIVO).unlink(missing_ok=True)
            confirmacao = None
            falas, seg = caber(sem_confirmacao)
        tl = estudio.linha_do_tempo(seg, tmp / "voz.wav", 1.0)
        tl["cid"] = cid
        pagina = estudio.montar_pagina(tmp, "previsao", tl, ed)
        estudio.gravar(pagina, tl, tmp / "mudo.mp4")
        t = {s["id"]: s["ini"] for s in seg}
        fx = [("tone-step-1", .05, .3)] + [("whoosh-medium-soft", t[k] - .25, .22) for k in ed["foco"]] + [("pop-small-in", t["quadro"], .4), ("whoosh-medium-soft", t["cta"] + .3, .22)]
        estudio.mixar(tmp / "mudo.mp4", tmp / "voz.wav", estudio.SONS / "trilha_komiku_sunset_on_the_beach.ogg", .16, fx, tl["D"], saida / "REEL.mp4")
        capa = seg[0]["ini"] + 2.6
        try:
            if not ed.get("capa"):
                raise ValueError("sem manchete")
            # Helena alterna a pose de um dia para o outro.
            estudio.foto(pagina, capa if alvo.toordinal() % 2 else .2, saida / "CAPA.jpg", "capa_manchete.js")
            manchete.registrar(chave, ed["capa"])
        except Exception as erro:
            print(f"[capa] capa antiga ({erro!r})")
            estudio.foto(pagina, capa, saida / "CAPA.jpg")
    (saida / "capa_ms.txt").write_text(str(int(capa * 1000)))
    legenda = pc.na_legenda(legenda, confirmacao) if confirmacao else legenda
    (saida / "LEGENDA.txt").write_text(legenda, encoding="utf-8")
    (saida / "ROTEIRO.txt").write_text("\n".join(x[1] for x in falas), encoding="utf-8")
    (saida / "REEL.json").write_text(json.dumps(dict(motor="helena", turno=a.turno, demo=False, data_previsao=alvo.isoformat(), atualizado=atualizado,
        municipios_quadro=[i for _, i in fila], cidades=cid, duracao_s=tl["D"],
        retencao=dict(dict(versao="helena-1", gancho=falas[0][1], tema="dez_cidades_" + a.turno, cta=CTA, duracao_s=round(tl["D"], 1), capa_s=round(capa, 2)),
                      **pc.no_registro({}, aviso_feito, snapshot, confirmacao))), ensure_ascii=False, indent=1), encoding="utf-8")
    print(legenda)


if __name__ == "__main__":
    main()
