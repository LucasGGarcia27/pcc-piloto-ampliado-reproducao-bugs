# PCC — piloto ampliado de reprodução de bugs

Distribuição pública para auditoria e reprodução das análises do estudo piloto ampliado do PCC, preparada em 09/12/2026 a partir de **PCC-Piloto-Ampliado-Resultados-Finais.zip**. A infraestrutura é a **revisão 3**; o protocolo congelado conserva intencionalmente `revision=revisao-2`. Esta distribuição não constitui uma nova revisão experimental.

## Pesquisa e objetivo

O piloto explora como informações de uma execução de referência ajudam um agente a reproduzir falhas de interface em uma SPA. Seu objetivo é avaliar a viabilidade da infraestrutura, do isolamento operacional, dos oráculos, da coleta de métricas e do desenho fatorial antes do experimento principal planejado para o TCC.

São dois casos do Memos: [upload de arquivo PowerShell, #5642](https://github.com/usememos/memos/issues/5642) e [busca de texto cirílico, #5559](https://github.com/usememos/memos/issues/5559). O modelo solicitado foi `gpt-6-astra`, esforço `low`, via CLI. Não há identificação de um snapshot imutável do backend do modelo.

## Arquitetura

`protocolo + agenda + pacote → executor → transporte CLI → decisão estruturada → broker Playwright → Memos local → captura + oráculo privado → evidências → consolidação`

O agente recebe relato, categorias autorizadas, histórico da própria tentativa e observação pública da interface. O broker valida ações e alvos, controla arquivos de fixture e registra eventos. O oráculo utiliza estados e rede privados, separados dos prompts. Cada tentativa restaura banco e sessão; a independência operacional observada não demonstra independência estatística do serviço remoto.

O código está em [scripts/](scripts/), as regras e limites em [config/protocol.json](config/protocol.json) e a proveniência das categorias em [config/provenance.json](config/provenance.json).

## Metodologia congelada

Desenho 2 bugs × 8 configurações × 3 repetições = **48 células**. A ordem é derivada da semente congelada dentro dos blocos bug×repetição; os bugs foram coletados sequencialmente. A unidade de análise é a tentativa.

| Configuração | Informações de referência |
| --- | --- |
| C0 | Nenhuma |
| C1 | A: ações |
| C2 | B: requisições/respostas de rede |
| C3 | C: console e ciclo de vida |
| C4 | A+B |
| C5 | A+C |
| C6 | B+C |
| C7 | A+B+C |

A é registrada pelo broker a partir de comandos e rótulos do roteiro determinístico de referência; não representa gravação passiva de um usuário. B e C são eventos capturados. Os [16 pacotes](frozen/packets/) e a [agenda de 48 células](frozen/plan.json) permanecem byte a byte iguais aos do ZIP de origem. O manifesto científico e seu sidecar estão em [frozen/](frozen/).

Limites: 30 ações, 30 chamadas de decisão, 600 s por tentativa, 90 s por decisão e 5 s por ação. O limite cumulativo de saída é verificado após retorno do CLI e pode ser ultrapassado pela última decisão. Falhas de infraestrutura interrompem o bloco; reposição exige nova identidade de tentativa. Falhas experimentais válidas não são repetidas.

Reprodução completa exige mais que uma mensagem de erro: no upload, rascunho preservado, anexos vazios e correlação temporal; na busca, falha na consulta minúscula e confirmação da mesma nota na consulta maiúscula. Reprodução parcial é mantida como classe distinta.

## Principais resultados exploratórios

| Escopo | Válidas | Completas | Parciais | Não reproduzidas |
| --- | --- | --- | --- | --- |
| Upload #5642 | 24 | 18 | 6 | 0 |
| Busca #5559 | 24 | 18 | 6 | 0 |
| Total | 48 | **36 (75%)** | **12 (25%)** | 0 |

Há uma tentativa adicional inválida por limite de uso do serviço em #5559/C4/r3, preservada junto de sua reposição válida e excluída das taxas. Qualquer sintoma em 100% das válidas não equivale a 100% de reprodução completa.

Nas 48 válidas foram registradas 216 invocações CLI, 856.651 tokens de entrada e 8.891 de saída. O consumo adicional da chamada invalidada é parcialmente desconhecido, nunca imputado como zero. Tempos nos CSV/JSON estão em milissegundos; ausências permanecem ausências. Cache é subconjunto da entrada.

O contraste exploratório de A sobre reprodução completa foi +50 pontos percentuais em ambos os bugs; B apresentou sinais opostos entre casos. Não foram realizados testes de significância, p-valores ou inferência causal. Consulte [resultados completos](consolidacao/RESULTADOS_PILOTO_AMPLIADO.md), [auditoria científica](consolidacao/AUDITORIA_FINAL_PILOTO_AMPLIADO.md), [CSV](consolidacao/resultados.csv), [JSON](consolidacao/resumo.json), [tabelas](consolidacao/tabelas/) e [gráficos SVG](consolidacao/graficos/).

## Execução e verificação

Para verificar esta distribuição, bastam Python 3 e Node.js com suporte a `node:test`; os comandos abaixo operam offline, sem instalar pacotes, iniciar aplicação/navegador ou chamar inferência:

```powershell
python publicacao/verificar_publicacao.py
node --test tests/oracle.test.mjs tests/cli.test.mjs tests/infrastructure.test.mjs tests/recovery.test.mjs
```

O primeiro confere hashes, inventário, JSON/JSONL, agenda, pacotes, CSV e desfechos recalculados pelo oráculo original. Também faz a varredura estática de publicação. Os testes originais usam fixtures e stub local de transporte; o teste de processo inicia somente Node para verificar UTF-8. Os testes criam `.cache/tests/`, ignorada pelo Git e fora do manifesto. Resultados desta preparação estão em [publicacao/](publicacao/).

Para examinar o plano sem coleta, o executor histórico aceita:

```powershell
node scripts/run.mjs --case memos-5642 --repetition 1 --dry-run
```

A coleta histórica utiliza `node scripts/run.mjs --case <caso> --repetition <1|2|3> --execute`. **Esse comando aciona inferência e não faz parte da verificação pública.** Não foi executado nesta preparação. A distribuição é um arquivo de pesquisa auditável, não uma instalação autossuficiente para nova coleta: o código preserva a disposição original de pastas e referências a runtimes externos. Consulte [DEPENDENCIAS_PUBLICAS.md](DEPENDENCIAS_PUBLICAS.md) antes de qualquer montagem em ambiente separado. Não execute `bootstrap.py`, `prepare.mjs`, `reference.mjs`, integração ou smoke tests para conferir estes resultados.

Os scripts históricos em `consolidacao/` preservam caminhos do ambiente de análise original e podem sobrescrever saídas se remontados nesse ambiente. A verificação pública usa leituras locais e importa somente o oráculo, sem executar esses scripts. A reprodução exata de inferência depende de componentes externos e do serviço; não é garantida.

## Limitações científicas e relação com o TCC

Este é um piloto exploratório com dois bugs selecionados de uma única SPA, três repetições por configuração, pacotes e relatos fixos, política de parada e possível dependência temporal, cache e quota do provedor. A repetição dos mesmos desfechos nos três blocos não implica incerteza populacional zero. Custos, ações e duração compartilham trajetórias e regras de parada. Reaplicar o mesmo oráculo verifica consistência da classificação, não sua validade externa absoluta.

Não existe snapshot imutável do backend, captura independente de todo contexto interno ou medição exata de retries do serviço. Os manifestos posteriores à coleta não provam integridade retroativa nem substituem assinatura independente. As evidências foram sanitizadas; bancos e autenticação estão ausentes. O pacote não deve ser combinado com o piloto TodoMVC como uma única amostra.

Os resultados **não são o experimento principal do TCC**, não validam hipóteses confirmatórias nem sustentam generalizações ou causalidade. Servem para orientar o planejamento posterior; amostra, critérios e plano de análise do experimento principal devem ser definidos e congelados separadamente. Este repositório não presume detalhes ainda não fornecidos desse planejamento.

## Integridade, privacidade e licenças

O [manifesto público](MANIFESTO_DISTRIBUICAO_PUBLICA.json) é a referência para os bytes desta distribuição, exceto ele próprio e seu sidecar. Manifestos históricos são proveniência de outros conjuntos de bytes e não devem ser usados como verificadores da distribuição atual. [SANITIZACAO_PUBLICA.md](SANITIZACAO_PUBLICA.md) documenta a transformação e [ARQUIVOS_EXCLUIDOS_PUBLICACAO.md](ARQUIVOS_EXCLUIDOS_PUBLICACAO.md) distingue exclusões herdadas e adicionais.

Leia [LICENCIAMENTO.md](LICENCIAMENTO.md) e [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Não foi atribuída uma licença autoral nova sem decisão do titular; a escolha de licença do código/dados do PCC permanece pendente para sua disponibilização como projeto aberto. Nenhum repositório remoto, commit, push ou publicação foi realizado nesta preparação.
