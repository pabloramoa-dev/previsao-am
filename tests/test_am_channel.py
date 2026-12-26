"""Regressões específicas do destino e filtros do Amazonas."""
import datetime as dt
from pathlib import Path
import pytest
import yaml
from plantao_am import coletar, renderizar, simulacao


def test_cadastro_ma_e_filtro_inmet(monkeypatch):
    places = coletar.locais()
    assert len(places) == 62
    assert all(str(p['ibge']).startswith('13') for p in places)
    requested = []
    class Response:
        def json(self):
            return {'hoje':[{'id':1,'municipios':'Vitória - ES (3205309)'},
                            {'id':2,'municipios':'Manaus - AM (1302603)'}], 'futuro':[]}
        content=b'<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2"><status>Test</status></alert>'
    def get(url,params=None):
        requested.append(url)
        return Response()
    monkeypatch.setattr(coletar,'obter',get)
    coletar.avisos_inmet(dt.datetime.now(dt.timezone.utc))
    assert any(u.endswith('/2') for u in requested)
    assert not any(u.endswith('/1') for u in requested)


def test_legenda_alerta_ma_sem_hashtags(tmp_path,monkeypatch):
    monkeypatch.setattr(renderizar,'OUT',tmp_path)
    script=renderizar.roteiro(simulacao.consulta_simulada())
    assert '@previsaoam' in script['legenda']
    assert '#' not in script['legenda']
    assert script['simulacao'] is True


def test_identidade_e_historia_isoladas():
    config=yaml.safe_load(Path('config/estado.yaml').read_text())
    assert config['handle']=='previsaoam'
    assert config['uf']=='AM'
    assert not any(config['hashtags'].values())
    assert config['duracao_max_s']==120


@pytest.fixture
def canal(monkeypatch):
    """Configuração real do Amazonas (a bateria do motor usa a de referência)."""
    from src.previsao import estado
    monkeypatch.setenv('PREVISAO_CONFIG_DIR',str(Path('config').resolve()))
    estado.limpar_cache();yield estado;estado.limpar_cache()


def test_regioes_e_fusos():
    config=yaml.safe_load(Path('config/estado.yaml').read_text())
    onde={i:r['rotulo'] for r in config['regioes'] for i in r['ids']}
    assert len(onde)==62
    assert (onde['presidente_figueiredo'],onde['tefe'],onde['carauari'],onde['parintins'])==('Grande Manaus','Médio Solimões','Vale do Juruá','Baixo Amazonas')
    assert (config['fuso_utc'],config['timezone'])==(-4,'America/Manaus')
    fuso={p['id']:p['fuso_local'] for p in yaml.safe_load(Path('config/locais.yaml').read_text())['locations']}
    assert fuso['tabatinga']==fuso['eirunepe']=='UTC-5' and fuso['labrea']==fuso['manaus']=='UTC-4'


def test_workflows_na_hora_de_manaus():
    for turno,alvo in (('manha','10'),('noite','22')):
        w=Path(f'.github/workflows/reel_{turno}.yml').read_text()
        assert 'FUSO_UTC: "-4"' in w and f'"0 {alvo} * * *"' in w and 'Sao_Paulo' not in w
    from scripts import resgate_publicacao as R
    assert str(R.FUSO)=='America/Manaus'
    crons=[c['cron'] for c in yaml.safe_load(Path('.github/workflows/resgate_publicacao.yml').read_text())[True]['schedule']]
    assert [R.turno_do_cron(c) for c in crons]==['manha']*5+['noite']*2


def test_reserva_met_entrega_hora_local_e_inmet_segue_brasilia():
    import fontes_reserva as F
    assert (str(F.TZ),str(F.LOCAL))==('America/Sao_Paulo','America/Manaus')
    d={'instant':{'details':{'wind_speed':1,'air_temperature':30}},'next_1_hours':{'details':{'precipitation_amount':1},'summary':{'symbol_code':'rain'}}}
    r=F.converter_met([{'time':(dt.datetime(2027,1,1,16)+dt.timedelta(hours=h)).strftime('%Y-%m-%dT%H:00:00Z'),'data':d} for h in range(30)],['precipitation'])
    assert r['time'][0]=='2027-01-01T13:00'   # 17h UTC


def test_rodizio_passa_por_todos_os_municipios(canal):
    from src.previsao import rodizio
    estado=canal;config=estado.carregar()
    regioes={r[0]:r for r in estado.regioes(todas=True)}
    reg={'municipios':{}}
    for n in range(60):
        d=dt.date(2027,1,1)+dt.timedelta(days=n)
        for turno in ('manha','noite'):
            quadro=[regioes[r] for r in estado.quadro_do_turno(turno,d)]
            for mid in rodizio.escolher(quadro,d,turno,reg).values():
                reg['municipios'][mid]={'ultima':d.isoformat()}
    assert len(reg['municipios'])==62


def _bloco(data,**cidades):
    return {'date':data,'locations':[dict(id=k,name=n,**v) for k,(n,v) in cidades.items()]}


def test_peculiaridade_so_entra_com_dado_que_sustenta(canal):
    from src.previsao.editorial.peculiaridades import escolher
    assert escolher(_bloco('2027-02-10',manaus=('Manaus',dict(rain_mm=0,max_c=31)))) is None
    chuva=_bloco('2027-02-10',eirunepe=('Eirunepé',dict(rain_mm=30,max_c=30)))
    achadas={escolher(dict(chuva,date=f'2027-02-{d:02d}'))['id'] for d in range(1,20)}
    assert achadas=={'jurua_enchente','inverno'}
    agosto=_bloco('2027-08-10',humaita=('Humaitá',dict(rain_mm=0,max_c=37,min_c=24)))
    assert escolher(agosto)['id'] in {'sul_seca','verao'}


def test_friagem_exige_minima_baixa(canal):
    from src.previsao.editorial.peculiaridades import _cidade,carregar
    regra=next(r for r in carregar() if r['id']=='friagem')
    def boca(m): return [dict(id='boca_do_acre',name='Boca do Acre',rain_mm=0,max_c=24,min_c=m)]
    assert _cidade(regra,boca(15)) and not _cidade(regra,boca(23)) and not _cidade(regra,boca(None))


def test_banzeiro_exige_vento(canal):
    from src.previsao.editorial.peculiaridades import _cidade,carregar
    regra=next(r for r in carregar() if r['id']=='banzeiro')
    def m(v): return [dict(id='manaus',name='Manaus',rain_mm=0,wind_max_kmh=v)]
    assert _cidade(regra,m(35)) and not _cidade(regra,m(18))


def test_regioes_das_frases_existem_no_quadro(canal):
    from src.previsao.editorial.peculiaridades import carregar
    rotulos={r[0] for r in canal.regioes(todas=True)}
    assert all(set(f['regioes'])<=rotulos for f in carregar())


def test_frase_regional_tambem_no_formato_contraste(canal):
    from src.previsao.editorial.peculiaridades import incluir,linha_legenda
    snap={'forecast':{'today':_bloco('2027-02-10',eirunepe=('Eirunepé',dict(rain_mm=30,max_c=30)))}}
    b=[dict(tipo='nenhum',fala='a'),dict(tipo='resumo',fala='b',dados={}),dict(tipo='cta',fala='c')]
    novo=incluir(b,snap,'chove_onde')
    assert [x['tipo'] for x in novo]==['nenhum','nenhum','resumo','cta']
    assert novo[1]['legenda'] in linha_legenda(snap,'chove_onde')
    assert incluir(novo,snap,'chove_onde')==novo      # não repete
    assert incluir(b,snap,'fim_de_semana')==b


def test_seca_tem_e_fechado_so_na_voz(canal):
    from src.previsao.editorial.peculiaridades import batida_regional
    b=[batida_regional(_bloco(f'2027-08-{d:02d}',humaita=('Humaitá',dict(rain_mm=0,max_c=37,min_c=24))),False) for d in range(1,9)]
    alvo=[x for x in b if x['dados']['regional']=='sul_seca']
    assert alvo and all('sêca' in x['fala'] and 'da seca' in x['legenda'] for x in alvo)


def test_quadro_alterna_as_regioes_de_um_dia_para_o_outro(canal):
    estado=canal;todas={r[0] for r in estado.regioes(todas=True)}
    assert len(todas)==10
    for n in range(10):
        d=dt.date(2026,12,30)+dt.timedelta(days=n);amanha=d+dt.timedelta(days=1)
        manha,noite=(set(estado.quadro_do_turno(t,d)) for t in ('manha','noite'))
        assert manha|noite==todas                                   # o dia tem todas
        assert manha|set(estado.quadro_do_turno('manha',amanha))==todas   # só a manhã, em 2 dias
        assert noite|set(estado.quadro_do_turno('noite',amanha))==todas   # só a noite, em 2 dias
        assert manha&set(estado.quadro_do_turno('manha',amanha))=={'Grande Manaus','Alto Solimões','Vale do Madeira','Médio Amazonas'}


def test_cenario_do_amazonas_em_todos_os_ceus(canal):
    import sys, xml.dom.minidom as xml
    sys.path.insert(0,'hyperframes')
    import compor
    assert canal.cenario()=='amazonas'
    for ceu in compor.CEUS:
        xml.parseString(compor.paisagem(ceu,'qd').strip())
