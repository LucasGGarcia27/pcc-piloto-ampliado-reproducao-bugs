# Resultados do piloto ampliado do PCC

Consolidação de 09/12/2026, exclusivamente de dados existentes da revisão 3. Nenhuma nova tentativa ou inferência foi realizada. O executor é revisão 3; o protocolo mantém a identificação revisão 2.

## Resultados observados

As 48 células possuem exatamente uma tentativa válida cada. O recálculo pelos oráculos confirma **36 completas (75%), 12 parciais (25%) e zero não reproduzidas válidas**. Cada bug tem 18 completas e seis parciais em 24 tentativas. Qualquer sintoma (completo ou parcial) ocorreu em 100%; essa medida não equivale à reprodução completa. A inválida adicional é excluída dos denominadores.

| Bug | Válidas | Completas | Parciais | Não reproduzidas | Completa (%) |
| --- | --- | --- | --- | --- | --- |
| Total | 48 | 36 | 12 | 0 | 75,00 |
| memos-5559 | 24 | 18 | 6 | 0 | 75,00 |
| memos-5642 | 24 | 18 | 6 | 0 | 75,00 |

## Configurações

| Configuração | Categorias | 5642 completas/3 | 5642 parciais/3 | 5559 completas/3 | 5559 parciais/3 | Agregada completa (%) |
| --- | --- | --- | --- | --- | --- | --- |
| C0 | Nenhuma | 3 | 0 | 0 | 3 | 50,00 |
| C1 | A | 3 | 0 | 3 | 0 | 100,00 |
| C2 | B | 0 | 3 | 3 | 0 | 50,00 |
| C3 | C | 3 | 0 | 0 | 3 | 50,00 |
| C4 | A+B | 3 | 0 | 3 | 0 | 100,00 |
| C5 | A+C | 3 | 0 | 3 | 0 | 100,00 |
| C6 | B+C | 0 | 3 | 3 | 0 | 50,00 |
| C7 | A+B+C | 3 | 0 | 3 | 0 | 100,00 |

## Repetições

| Bug | Repetição | Completas | Parciais | Completa (%) |
| --- | --- | --- | --- | --- |
| memos-5559 | 1 | 6 | 2 | 75,00 |
| memos-5559 | 2 | 6 | 2 | 75,00 |
| memos-5559 | 3 | 6 | 2 | 75,00 |
| memos-5642 | 1 | 6 | 2 | 75,00 |
| memos-5642 | 2 | 6 | 2 | 75,00 |
| memos-5642 | 3 | 6 | 2 | 75,00 |

## Métricas

Tempo até reprodução é o primeiro checkpoint completo após READY; fica ausente nas 12 parciais. Não foi imputado zero, duração final ou limite. duration_ms mede READY ao encerramento; total_wall_ms inclui preparação e limpeza; setup_ms mede preparação. Aqui os tempos estão em **segundos**; CSV/JSON preservam milissegundos. DP é amostral e fica ausente com n<2.

### memos-5642

| Métrica (tempos em s) | n | Ausentes | Média | Mediana | DP | Mínimo | Máximo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| time_to_oracle_ms | 18 | 6 | 44,57 | 42,54 | 4,46 | 39,45 | 57,30 |
| duration_ms | 24 | 0 | 56,10 | 55,72 | 9,37 | 41,80 | 78,75 |
| total_wall_ms | 24 | 0 | 64,29 | 63,45 | 10,55 | 49,98 | 93,38 |
| setup_ms | 24 | 0 | 7,46 | 7,42 | 1,56 | 5,08 | 12,39 |
| actions_attempted | 24 | 0 | 2,75 | 3,00 | 0,44 | 2,00 | 3,00 |
| cli_invocations | 24 | 0 | 3,75 | 4,00 | 0,44 | 3,00 | 4,00 |
| decision_calls | 24 | 0 | 3,75 | 4,00 | 0,44 | 3,00 | 4,00 |
| input_tokens | 24 | 0 | 14.735,04 | 13.649,50 | 3.133,40 | 11.211,00 | 20.661,00 |
| output_tokens | 24 | 0 | 159,08 | 164,50 | 21,96 | 119,00 | 194,00 |
| cached_input_tokens | 24 | 0 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 |
| reported_total_tokens | 24 | 0 | 14.894,12 | 13.794,50 | 3.131,04 | 11.394,00 | 20.830,00 |
| cli_duration_sum_ms | 24 | 0 | 42,74 | 43,71 | 6,54 | 30,74 | 56,20 |


### memos-5559

| Métrica (tempos em s) | n | Ausentes | Média | Mediana | DP | Mínimo | Máximo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| time_to_oracle_ms | 18 | 6 | 73,89 | 73,39 | 5,50 | 67,77 | 89,03 |
| duration_ms | 24 | 0 | 77,78 | 85,33 | 19,40 | 41,82 | 104,76 |
| total_wall_ms | 24 | 0 | 85,92 | 93,15 | 19,35 | 50,21 | 115,25 |
| setup_ms | 24 | 0 | 7,42 | 7,04 | 1,53 | 5,47 | 11,42 |
| actions_attempted | 24 | 0 | 4,25 | 5,00 | 1,33 | 2,00 | 5,00 |
| cli_invocations | 24 | 0 | 5,25 | 6,00 | 1,33 | 3,00 | 6,00 |
| decision_calls | 24 | 0 | 5,25 | 6,00 | 1,33 | 3,00 | 6,00 |
| input_tokens | 24 | 0 | 20.958,75 | 23.107,50 | 8.705,64 | 8.129,00 | 29.588,00 |
| output_tokens | 24 | 0 | 211,38 | 237,50 | 49,91 | 126,00 | 251,00 |
| cached_input_tokens | 24 | 0 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 |
| reported_total_tokens | 24 | 0 | 21.170,12 | 23.345,00 | 8.747,77 | 8.257,00 | 29.831,00 |
| cli_duration_sum_ms | 24 | 0 | 60,43 | 66,38 | 14,71 | 33,31 | 77,93 |


### total

| Métrica (tempos em s) | n | Ausentes | Média | Mediana | DP | Mínimo | Máximo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| time_to_oracle_ms | 36 | 12 | 59,23 | 62,54 | 15,66 | 39,45 | 89,03 |
| duration_ms | 48 | 0 | 66,94 | 60,65 | 18,63 | 41,80 | 104,76 |
| total_wall_ms | 48 | 0 | 75,10 | 69,14 | 18,90 | 49,98 | 115,25 |
| setup_ms | 48 | 0 | 7,44 | 7,31 | 1,53 | 5,08 | 12,39 |
| actions_attempted | 48 | 0 | 3,50 | 3,00 | 1,24 | 2,00 | 5,00 |
| cli_invocations | 48 | 0 | 4,50 | 4,00 | 1,24 | 3,00 | 6,00 |
| decision_calls | 48 | 0 | 4,50 | 4,00 | 1,24 | 3,00 | 6,00 |
| input_tokens | 48 | 0 | 17.846,90 | 16.524,00 | 7.195,98 | 8.129,00 | 29.588,00 |
| output_tokens | 48 | 0 | 185,23 | 171,00 | 46,40 | 119,00 | 251,00 |
| cached_input_tokens | 48 | 0 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 |
| reported_total_tokens | 48 | 0 | 18.032,12 | 16.709,50 | 7.231,98 | 8.257,00 | 29.831,00 |
| cli_duration_sum_ms | 48 | 0 | 51,59 | 45,22 | 14,38 | 30,74 | 77,93 |


Todas as combinações bug×configuração×repetição e demais agrupamentos estão em tabelas/estatisticas_metricas.csv e tabelas/resumo_grupos.csv. Com uma observação, DP é ausente, não zero.

## Consumo e tentativa inválida

48 válidas: 216 invocações CLI, 856651 tokens de entrada, 8891 de saída e 0 em cache. Cache é subconjunto da entrada e não é somado novamente.

A inválida é ampliado-1-memos-5559-r3-C4-2026-12-09T03-24-34-688Z-ad623108 (5559, C4, r3). Na quarta invocação, o serviço retornou explicitamente 'You’ve hit your usage limit', seguido de turn.failed. O processo saiu com código 1, sem timeout. Preservados: 14407 tokens de entrada e 117 de saída conhecidos das três invocações anteriores; quatro invocações solicitadas; 3 ações; 61,19 s após READY; 69,40 s totais. A quarta invocação não tem uso mensurado e não é contabilizada como custo zero. Sua reposição válida foi mantida separadamente.

As 49 tentativas somam 220 invocações e consumo conhecido de 871058 tokens de entrada e 9008 de saída. O consumo total é parcialmente desconhecido; o número exato de requisições internas/retries e o custo monetário não são observáveis.

## Efeitos fatoriais exploratórios

A: ações; B: rede; C: console/ciclo de vida. Para cada termo S, E(S)=¼Σ[produto dos sinais × média da resposta nas oito configurações], com presença=+1 e ausência=−1. A/B/C são diferenças entre médias com/sem a categoria; AB/AC/BC são metade da diferença de diferenças; ABC é um quarto da diferença tripla. O coeficiente da regressão saturada ±1 seria E/2. O agregado tem peso ½ por bug. A tabela usa resposta completa binária em pontos percentuais; os mesmos contrastes para duração, ações, CLI e tokens, por repetição, estão em tabelas/efeitos_fatoriais.csv.

| Termo | 5642 (pp) | 5559 (pp) | Média dos bugs (pp) |
| --- | --- | --- | --- |
| A | 50,00 | 50,00 | 50,00 |
| B | -50,00 | 50,00 | 0,00 |
| C | 0,00 | 0,00 | 0,00 |
| AB | 50,00 | -50,00 | 0,00 |
| AC | 0,00 | 0,00 | 0,00 |
| BC | 0,00 | 0,00 | 0,00 |
| ABC | 0,00 | 0,00 | 0,00 |


Não foram calculados p-valores, testes de significância ou intervalos inferenciais. Os contrastes são descrições deste conjunto, sem atribuição de causalidade ou generalização.

## Leitura dos contrastes e das trajetórias

A apresenta contraste de +50 pp nos dois bugs. B tem direções opostas: −50 pp no upload e +50 pp na busca. AB também se inverte (+50 e −50 pp). A média com peso igual cancela B e AB, ocultando essa heterogeneidade; por isso os resultados por bug são indispensáveis. C e as interações que a incluem têm contraste zero neste desfecho, o que não demonstra irrelevância geral.

No upload, as seis parciais são C2 e C6 (rede disponível, ações ausentes): upload e clique, sem preenchimento prévio de rascunho; todas as completas incluem fill antes do upload. Na busca, as seis parciais são C0 e C3 (sem ações nem rede): somente busca minúscula; as completas incluem a sequência de confirmação maiúscula. A diferença observada é compatível com informação de referência orientando trajetórias, mas não prova isoladamente esse mecanismo.

Os desfechos de cada configuração se repetiram nas três repetições; por isso a variabilidade entre os contrastes desses três blocos é zero para a resposta binária. Isso não implica incerteza populacional zero. Tempos e consumos continuam variando.

## Trajetórias e eficiência

**memos-5559 / complete (n=18):** fill > press > click > fill > press (18).

Médias: 88,28 s após READY; 5,00 ações; 25.199,83 tokens de entrada; 239,44 de saída. Ações malsucedidas: 0.

**memos-5559 / partial (n=6):** fill > press (6).

Médias: 46,26 s após READY; 2,00 ações; 8.235,50 tokens de entrada; 127,17 de saída. Ações malsucedidas: 0.

**memos-5642 / complete (n=18):** fill > upload > click (18).

Médias: 60,08 s após READY; 3,00 ações; 14.896,06 tokens de entrada; 170,39 de saída. Ações malsucedidas: 0.

**memos-5642 / partial (n=6):** upload > click (6).

Médias: 44,16 s após READY; 2,00 ações; 14.252,00 tokens de entrada; 125,17 de saída. Ações malsucedidas: 0.

A mensagem de erro sozinha não garante classificação completa. No upload, exige-se rascunho preservado, anexos privados vazios e correlação com a ação. Na busca, a falha minúscula sozinha é parcial; a confirmação completa também exige encontrar a mesma nota pela busca maiúscula. Os detalhes e os motivos de finish estão em tabelas/trajetorias.csv.

| Escopo | Métricas | n | Pearson | Spearman |
| --- | --- | --- | --- | --- |
| total | complete × duration_ms | 48 | 0,680 | 0,747 |
| total | complete × reported_total_tokens | 48 | 0,537 | 0,531 |
| total | complete × actions_attempted | 48 | 0,707 | 0,800 |
| total | duration_ms × reported_total_tokens | 48 | 0,721 | 0,646 |
| memos-5559 | complete × duration_ms | 24 | 0,958 | 0,751 |
| memos-5559 | complete × reported_total_tokens | 24 | 0,863 | 0,751 |
| memos-5559 | complete × actions_attempted | 24 | 1,000 | 1,000 |
| memos-5559 | duration_ms × reported_total_tokens | 24 | 0,769 | 0,395 |
| memos-5642 | complete × duration_ms | 24 | 0,752 | 0,751 |
| memos-5642 | complete × reported_total_tokens | 24 | 0,097 | -0,125 |
| memos-5642 | complete × actions_attempted | 24 | 1,000 | 1,000 |
| memos-5642 | duration_ms × reported_total_tokens | 24 | -0,102 | -0,183 |


Correlações são descritivas: verificações adicionais podem aumentar tempo, ações e tokens; eficácia e custo compartilham a trajetória e a política de parada. Maior consumo não implica causar reprodução. Tempo até reprodução condiciona a análise às completas.

## Ordem e intervalos

Dentro de cada bloco bug×repetição, a ordem coincide com a agenda congelada; a inválida foi repetida na mesma posição antes das células seguintes. 5642 foi executado antes de 5559; não houve randomização entre bugs. As pausas são estimadas pelo início UTC do ID e total_wall_ms, não por relógio independente.

| Bloco | Início local UTC−03 | Fim local UTC−03 | Pausa anterior (s) | Tentativas |
| --- | --- | --- | --- | --- |
| memos-5642 r1 | 2026-12-08T23:14:51.218000-03:00 | 2026-12-08T23:23:08.104000-03:00 | — | 8 |
| memos-5642 r2 | 2026-12-08T23:26:07.299000-03:00 | 2026-12-08T23:35:38.634000-03:00 | 179,19 | 8 |
| memos-5642 r3 | 2026-12-08T23:37:39.517000-03:00 | 2026-12-08T23:45:47.345000-03:00 | 120,88 | 8 |
| memos-5559 r1 | 2026-12-08T23:48:21.827000-03:00 | 2026-12-08T23:59:48.327000-03:00 | 154,48 | 8 |
| memos-5559 r2 | 2026-12-09T00:01:36.889000-03:00 | 2026-12-09T00:13:03.232000-03:00 | 108,56 | 8 |
| memos-5559 r3 | 2026-12-09T00:18:40.154000-03:00 | 2026-12-09T00:37:18.992000-03:00 | 336,92 | 9 |


Pausa entre o término estimado da inválida e a reposição: 343,51 s. Pausas e execução sequencial dos bugs podem acompanhar mudanças temporais de quota/serviço.

## Figuras e limitações

Figuras vetoriais: graficos/reproducao_configuracoes.svg; graficos/efeitos_fatoriais.svg; graficos/tempo_tokens.svg. Dados subjacentes em CSV. Geradas estaticamente com biblioteca padrão, sem instalar dependências.

A amostra contém dois bugs da mesma SPA e três repetições por configuração; a unidade é a tentativa, não a ação ou a decisão. Há seleção de falhas, relatos/pacotes fixos, possível dependência temporal do serviço, política de parada e um retry por quota. Não se mistura com TodoMVC. Não existe snapshot imutável do backend; gpt-6-astra/low são identificadores/configuração observáveis. Essas limitações impedem conclusões generalizáveis ou causais. Consulte AUDITORIA_FINAL_PILOTO_AMPLIADO.md.
