import datetime as dt
import json
import re
from pathlib import Path

import politica_alertas as P


def test_registro_nao_depende_de_arquivo_que_pode_faltar():
    # "git add a b c" não adiciona nada se um deles não existir: o limite diário deixava de valer.
    y = Path(".github/workflows/alertas_10h.yml").read_text()
    assert not re.search(r"git add data/\S+\.json data/", y)
    assert 'for f in data/alertas_publicados.json' in y


def test_alerta_registrado_conta_no_dia(tmp_path):
    (tmp_path / "data").mkdir()
    (tmp_path / "data/alertas_publicados.json").write_text(json.dumps(
        {"abc": {"em": "2026-12-27T19:41:20+00:00", "media_id": "1", "status": "published"}}))
    agora = dt.datetime(2026, 12, 27, 18, tzinfo=dt.timezone(dt.timedelta(hours=-4)))
    assert P.publicados_hoje(agora, tmp_path) == 1
