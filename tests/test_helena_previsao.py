"""Reel da Helena: rodízio sem cidade fixa, números e textos."""
from datetime import date, datetime
from pathlib import Path

import yaml

from helena import previsao as H
from src.previsao import estado

# Os testes gerais usam uma configuração de referência; aqui vale a do Amazonas.
AM = yaml.safe_load((Path(__file__).resolve().parents[1] / "config/estado.yaml").read_text(encoding="utf-8"))["regioes"]
NOMES = {i: i.title() for r in AM for i in r["ids"]}
REG = {r["rotulo"]: r["ids"] for r in AM}


def serie(mm=0.0):
    return {str(h): [24 + (h % 12) * .5, mm if h == 14 else 0] for h in range(24)}


def test_rodizio_passa_pelos_62_municipios(tmp_path, monkeypatch):
    reg = {}
    monkeypatch.setattr(H.rodizio, "ler", lambda: {"municipios": reg})
    monkeypatch.setattr(H, "AGENDA", tmp_path / "nada.json")
    vistos = set()
    for d in range(1, 11):
        dia = date(2027, 1, d)
        fila = H.escolher(REG, NOMES, "noite", dia)
        assert len(fila) == 10 and len({r for r, _ in fila}) == 10
        for _, i in fila:
            reg[i] = {"ultima": dia.isoformat()}
            vistos.add(i)
    assert len(vistos) == 62


def test_frases_narram_so_temperaturas():
    c = dict(mn=24, mx=32)
    for mm in (0, .4, 4, 61):
        assert H.frase("Tefé", {**c, "mm": mm}) == "Tefé: 24 a 32 graus."
    assert H.mm_txt(.2) == "0,2 mm" and H.mm_txt(3.5) == "4 mm"


def test_dia_incompleto_fica_fora():
    h = serie()
    h.pop("14")
    assert H.resumir(h, "noite") is None


def test_edicao_e_atencao_50mm(tmp_path, monkeypatch):
    monkeypatch.setattr(H, "AGENDA", tmp_path / "nada.json")
    agora = datetime(2026, 12, 27, 17, 0, tzinfo=estado.fuso())
    s = {"2026-12-28": {i: serie(61.0 if i == "tefe" else 2.0) for i in NOMES}}
    ed, falas, cid, fila, alvo, leg = H.edicao("noite", agora, NOMES, REG, s, "2026-12-27T19:00:00Z")
    assert falas[0][0] == "atencao" and "Tefe" in falas[0][1] and "61" in falas[0][1]
    assert falas[-1][1].endswith(H.CTA) and estado.arroba() in leg and H.CTA in leg
    assert falas[1][0] == "c0" and len(cid) == 10
    s = {"2026-12-28": {i: serie(2.0) for i in NOMES}}
    falas = H.edicao("noite", agora, NOMES, REG, s, "2026-12-27T19:00:00Z")[1]
    assert falas[0][0] == "gancho" and falas[0][1] == "Segunda-feira no Amazonas: de 24 a 30 graus."


def test_abertura_usa_os_extremos_do_estado_inteiro(tmp_path, monkeypatch):
    monkeypatch.setattr(H, "AGENDA", tmp_path / "nada.json")
    agora = datetime(2026, 12, 27, 5, 0, tzinfo=estado.fuso())
    s = {"2026-12-27": {i: serie(2.0) for i in NOMES}}
    fora = next(i for i in NOMES if i not in {x for _, x in H.edicao("manha", agora, NOMES, REG, s, "2026-12-27T07:00:00Z")[3]})
    s["2026-12-27"][fora]["13"] = [37, 0]
    ed, falas, *_ = H.edicao("manha", agora, NOMES, REG, s, "2026-12-27T07:00:00Z")
    assert falas[0][1] == "Hoje no Amazonas: de 24 a 37 graus." and "37°" in ed["titulo"]


def test_enxugar_mantem_numeros_e_aviso():
    falas = [("gancho", "Segunda-feira no Amazonas: de 24 a 32 graus. O INMET prevê aviso amarelo."),
             ("c0", H.frase("Tefé", dict(mn=24, mx=32, mm=4))), ("quadro", "Este é o resumo das dez cidades."), ("cta", H.CTA)]
    v = list(H.enxugar(falas, "curta"))
    assert v[0][1][1] == "Tefé: 24 a 32 graus."
    assert v[1][1][1] == "Tefé: 24 a 32."
    assert all("aviso amarelo" in x[0][1] and x[-1][1] == H.CTA for x in v) and len(v) == 2


def test_numero_acende_no_fim_da_pausa_da_voz(tmp_path):
    import pytest
    np, sf = pytest.importorskip("numpy"), pytest.importorskip("soundfile")
    from helena import estudio
    sr = 24000
    x = .3 * np.sin(np.arange(int(3.2 * sr)) * .05)
    x[:int(.25 * sr)] = 0
    x[int(1.0 * sr):int(1.2 * sr)] = 0          # pausa entre "Tefé:" e o número
    sf.write(tmp_path / "v.wav", x, sr)
    tl = estudio.linha_do_tempo([dict(id="c0", texto="Tefé: 24 a 32 graus.", ini=.25, fim=3.0)], tmp_path / "v.wav")
    w = [z for g in tl["W"] for z in g]
    assert abs(w[1]["s"] - 1.2) < .03 and w[1]["s"] < w[3]["s"] < 3.0
    assert [z["s"] for z in w] == sorted(z["s"] for z in w)
