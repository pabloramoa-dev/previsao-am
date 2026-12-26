# Previsão Amazonas — @previsaoam

Pipeline do Amazonas, no mesmo motor da rede: MET Norway + INMET, Bira de manhã, Bia à noite, quadro regional HyperFrames, voz Kokoro.

**Cobertura:** os 62 municípios. As 9 sub-regiões do estado (`config/regioes.json`) viram 10 regiões no quadro: a do Rio Negro-Solimões se divide em Grande Manaus e Região de Coari, e Presidente Figueiredo fica com a Grande Manaus. As cidades alternam por rodízio persistente; em 60 dias simulados, todas aparecem.

| Turno | Manaus | Brasília | Regiões no quadro |
|---|---|---|---|
| Manhã — Bira, previsão do dia | 6h | 7h | Grande Manaus, Região de Coari, Alto Solimões, Alto Rio Negro, Vale do Madeira, Médio Amazonas, Baixo Amazonas |
| Resumo de alertas | 14h | 15h | Avisos oficiais INMET/Defesa Civil (IDAP) para municípios do AM (IBGE 13); publica só com aviso laranja/vermelho elegível |
| Noite — Bia, amanhã comparado com hoje | 18h | 19h | Grande Manaus, Médio Solimões, Alto Solimões, Vale do Juruá, Vale do Purus, Vale do Madeira, Médio Amazonas |

Os dois grupos trocam de turno a cada dia (`quadro_alternado`): cada dia cobre as 10 regiões, e quem vê só um dos turnos conhece todas em dois dias.

**Fuso:** todo o canal usa a hora de Manaus (UTC-4). Doze sedes do extremo oeste usam UTC-5 (campo `fuso_local` em `config/locais.yaml`); a legenda avisa. O INMET escreve em horário de Brasília e é convertido.

**Peculiaridades regionais:** `config/peculiaridades.yaml` (igarapés de Manaus, banzeiro, enchente e vazante por calha, friagem no sul, verão e inverno amazônicos). No máximo uma por vídeo, e só se a época e a previsão do dia a sustentarem. O canal não coleta nível de rio: as frases orientam a consultar, nunca anunciam.

Legendas com palavras-chave naturais, cidades e fontes, sem hashtags. Limite de 120 segundos. Históricos e filas começam vazios. Nenhuma credencial de outro canal foi copiada.

## Situação e conexão

Código preparado; publicação permanece inativa até conexão e validação.  Os horários do GitHub Actions estão preparados, mas dependem de `AUTOMATION_ENABLED=true`; o agendador pode atrasar. Um disparador externo pontual não foi instalado.

Em Settings → Secrets and variables → Actions:

| Tipo | Nome | Valor |
|---|---|---|
| Secret | IG_USER_ID | ID da conta profissional @previsaoam |
| Secret | IG_ACCESS_TOKEN | Token autorizado para essa conta e publicação |
| Variable | EXPECTED_IG_USERNAME | previsaoam |
| Variable | AUTOMATION_ENABLED | false durante os testes; true após validação |
| Variable | IG_CONNECTED_AT | Data real de conexão verificada, ISO 8601 com fuso |

O repositório é público: a mídia vai para a Meta pelos Releases do próprio repositório (sem Cloudinary). Se um dia ficar privado, será preciso `CLOUDINARY_URL`.

1. Cadastrar as credenciais por interface segura; não colocar tokens em arquivos, commits ou mensagens.
2. Executar **Token Health**, conferir status `verified`, destino e identidade.
3. Executar **Piloto Amazonas — previsão atualizada (sem publicar)** e conferir MP4, voz, legenda e capa.
4. Executar plantão com simulação e confirmar filtro AM. Simulações não podem publicar.
5. Confirmar hospedagem acessível, registrar IG_CONNECTED_AT e ativar AUTOMATION_ENABLED.

A base mantém uma pausa interna de 96 horas após a conexão, não uma exigência da Meta. A variável IG_LIBERACAO_ANTECIPADA=autorizada permite antecipação somente quando o titular a solicitar. O atendimento aos comentários é uma integração separada e não foi conectado.

## Validação local

```bash
pip install -r requirements/test.txt shapely pillow
python scripts/isolation_guard.py
python -m scripts.validar_estado
python -m scripts.am.validar_territorio
python -m scripts.sincronizar_marca --check
python -m pytest -q
```
