"""Alerta da Helena: só o que o aviso oficial diz."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from helena import alerta as A

AG = datetime(2027, 1, 5, 14, 0, tzinfo=ZoneInfo("America/Manaus"))
CID = ["Manaus", "Tefé", "Coari", "Codajás"]
LARANJA = "Chuva entre 30 e 60 mm/h ou 50 e 100 mm/dia, ventos intensos (60-100 km/h), e queda de granizo."


def rel(desc=LARANJA, sev="Severe", tipo="temporal", evento="Tempestade", cid=("MANAUS", "TEFE")):
    return dict(emitido_em=AG.isoformat(), avisos_oficiais=[dict(tipo=tipo, evento=evento, severidade=sev, fonte="INMET", cidades=list(cid), descricao=desc,
                inicio=(AG + timedelta(hours=1)).isoformat(), fim=(AG + timedelta(hours=20)).isoformat())])


def test_riscos_saem_do_texto():
    r = {x["id"]: x["fala"] for x in A.riscos(LARANJA)}
    assert set(r) == {"chuva", "vento", "granizo"} and "até 100 milímetros em um dia" in r["chuva"] and "chegar a 100" in r["vento"]
    v = {x["id"]: x["fala"] for x in A.riscos("Chuva superior a 60 mm/h ou maior que 100 mm/dia, ventos superiores a 100 km/h. Descargas elétricas.")}
    assert "mais de 100 milímetros em um dia" in v["chuva"] and "passar de 100" in v["vento"] and "raio" in v and "granizo" not in v
    assert A.riscos("Temperatura 5ºC acima da média.") == []


def test_montagem():
    ed, falas = A.montar(rel(), AG, CID, ["Manaus"])
    assert ed["titulo"].endswith("LARANJA") and ed["cidades"] == ["Manaus", "Tefé"] and not ed["simulacao"]
    assert falas[0][1] == "Atenção, Amazonas! Alerta laranja de tempestade para Manaus e Tefé."
    assert falas[-1][1].endswith(A.CTA) and ed["quando"][0] == "COMEÇA HOJE"


def test_amarelo_e_vencido_nao_viram_video():
    with pytest.raises(SystemExit):
        A.montar(rel(sev="Moderate"), AG, CID, [])
    with pytest.raises(SystemExit):
        A.montar(rel(), AG + timedelta(days=3), CID, [])


def test_defesa_civil_sem_nivel_nao_inventa_cor():
    r = rel(sev="Unknown")
    r["avisos_oficiais"][0].update(fonte="Defesa Civil (IDAP)", aviso_id="idap-1")
    ed, falas = A.montar(r, AG, CID, [])
    assert "laranja" not in falas[0][1].lower() and ed["titulo"].endswith("OFICIAL")


def test_horario_quebrado_e_falado_com_os_minutos():
    import politica_alertas as pol
    fim = AG.replace(hour=19, minute=30)
    assert pol.janela_falada(AG, fim, AG).endswith("até as dezenove horas e trinta minutos.")
    assert pol.janela_escrita(AG, fim, AG).endswith("19h30")
    assert pol.janela_falada(AG, AG.replace(hour=19), AG).endswith("até as dezenove horas.")
