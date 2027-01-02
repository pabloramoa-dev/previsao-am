"""Capa do boletim: fato do dia, sem repetir o ângulo."""
from datetime import date

from helena import capa

HORAS = {str(h): [25, 6 if h == 15 else .4] for h in range(24)}


def cidades(mm=12.0):
    return {f"C{i}": dict(mn=22 + i % 3, mx=29 + i % 5, mm=0 if i == 0 else mm + i / 10) for i in range(10)}


def test_angulo_nao_repete_nas_quatro_capas_seguintes():
    hist, c = [], cidades()
    for d in range(20):
        k = capa.escolher(c, {n: HORAS for n in c}, {n: 34 for n in c}, "manha", hist)
        assert k["angulo"] not in {x["angulo"] for x in hist[-4:]} and k["cidade"] in c
        hist.append(k)


def test_chuva_forte_sempre_vence():
    c = cidades(60.0)
    assert capa.escolher(c, {}, {}, "noite", [dict(angulo="chuva", cidade="C9")] * 4)["angulo"] == "chuva"


def test_dia_parado_ainda_tem_capa():
    c = {f"C{i}": dict(mn=24, mx=31, mm=0) for i in range(10)}
    assert capa.escolher(c, {}, {}, "noite", [dict(angulo=a, cidade="C1") for a in ("calor", "fresca")])["grande"]


def test_refazer_a_mesma_edicao_mantem_a_manchete(tmp_path, monkeypatch):
    monkeypatch.setattr(capa, "REGISTRO", tmp_path / "capas.json")
    c = cidades()
    nomes, fila = {n: n for n in c}, [("r", n) for n in c]
    args = ("2027-01-03:noite", fila, nomes, {"2027-01-03": {n: HORAS for n in c}}, {}, c, date(2027, 1, 3), "noite")
    k = capa.da_edicao(*args)
    capa.registrar(args[0], k)
    assert capa.da_edicao(*args) == k and len(capa.ler()) == 1
