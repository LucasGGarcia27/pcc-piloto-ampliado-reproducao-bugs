# Revisão final do piloto ampliado — revisão 2

Data local: 08/12/2026. Escopo: preparação para coleta; nenhuma das 48 células experimentais foi executada.

## Veredito

Ambiente pronto para iniciar a coleta controlada pelo Codex CLI **no Windows e na conta autenticada validados**, respeitadas as limitações abaixo. O transporte aceitou `gpt-6-astra` com raciocínio `low`; a validação real de infraestrutura anterior foi reaproveitada, sem outra chamada ao modelo nesta retomada. Não se demonstrou equivalência com a Responses API.

A revisão 2 está em `piloto-ampliado/revisoes/revisao-2`. O manifesto, a agenda e os pacotes estão em `frozen/`. O registro legível por máquina das validações é [frozen/validation.json](frozen/validation.json); os arquivos alterados, com hashes anterior e atual, estão em [frozen/changes.json](frozen/changes.json).

Manifesto novo: `d18a9f85802e38cac9cd94f7c84bdf1f3927c92a133419a5e1ed8bedc6566d55` (1.549 arquivos referenciados). Conferência final: aprovada: integridade verificada pelos dois dry-runs, 24 células por bug e exportação com zero tentativas e 48 células pendentes; [evidência final](evidence/final-checks/offline-2026-12-09T01-14-18-852Z-22b52ff7.json).

## Preservação e desenho experimental

- Conferidos os **7.428 arquivos** da linha de base: nenhuma alteração, ausência ou adição fora do estudo ampliado.
- Conferidos os **1.073 arquivos** do congelamento anterior. Seu manifesto permanece com SHA-256 `0b90c490751dd6f21700ce32174fec19a21dcaf4b3cec583b0fa58fb0564f914`.
- O piloto original TodoMVC, suas implementações e seus resultados foram preservados. A revisão anterior não foi substituída; somente novos registros de auditoria foram acrescentados à área de evidências.
- Mantidos os bugs `memos-5642` e `memos-5559`, os commits da aplicação, os relatos, as oito configurações C0–C7, as categorias A/B/C, três repetições, a semente `PCC-2026-12-08-2x8x3`, as instruções do decisor e as fixtures.
- Os **16 pacotes** e a agenda de **48 células únicas** foram copiados byte a byte do congelamento anterior. São 24 células por bug; cada configuração aparece três vezes por bug. A agenda recalculada também coincide integralmente.
- Os binários Memos e o runtime Playwright/Chromium anteriores são reutilizados somente para leitura. Perfis, bancos, logs e resultados novos ficam na revisão 2. Os hashes herdados integram o novo manifesto.

A alteração metodológica indispensável é o transporte: API para CLI. O CLI não oferece limite de saída por chamada equivalente ao `max_output_tokens` da API. Por isso `output_tokens_per_call` está explicitamente nulo, e o limiar acumulado de 16.000 tokens passa a ser verificado depois da resposta, podendo ser ultrapassado pela última decisão. Essa diferença foi registrada antes da coleta e vale para todas as 48 células da revisão 2. Não se devem misturar resultados dos dois transportes como se fossem condições idênticas.

## Alterações e justificativas

| Componente | Alteração necessária |
| --- | --- |
| `model-cli.mjs`, `model.mjs`, `config/cli.json`, `config/model-catalog.json`, schema | Transporte CLI independente, saída estruturada, capacidades auxiliares removidas, binário e catálogo fixados por hash. |
| `process.mjs` | Encerramento da árvore de processos no Windows, timeout, captura de eventos e decodificação UTF-8 entre blocos. |
| `browser.mjs`, `memos.mjs`, `rpc-shape.mjs`, `oracle.mjs` | Separação de resposta vazia válida e resposta desconhecida; fixture privada e correlação temporal entre ação, rede e interface. |
| `identity.mjs`, `worker.mjs`, `run.mjs` | Consistência de identidade, sessões únicas, métricas observáveis, preservação de consumo conhecido, interrupções e recuperação por checkpoint. |
| `preflight.mjs`, `prepare.mjs`, `unlock.mjs` | Verificação da autenticação normal, congelamento sem sobrescrita e lock compartilhado com a revisão anterior. |
| `summarize.mjs` | Exportação separada de decisões, invocações CLI, turnos, requisições desconhecidas, preparação, duração total e tempo até reprodução. |
| Testes e integração determinística | Cobertura positiva, negativa, ambígua, recuperação, limites e execução do segundo bug pelo mesmo worker. |

A lista completa e os digests estão em `frozen/changes.json`. Módulos copiados que ainda fazem referência à preparação/API antigas foram mantidos como histórico; os comandos suportados nesta revisão são os apresentados neste relatório. O módulo da API não é o transporte de coleta desta revisão.

## Transporte, isolamento e acesso ao modelo

A implementação toma como referência o uso de `codex exec` do piloto original. Cada decisão abre um processo e uma sessão efêmera novos, em diretório vazio exclusivo; não usa `resume` nem `fork`. A conta ChatGPT já autenticada é usada normalmente pelo CLI. **Não é necessária OPENAI_API_KEY**; nenhuma credencial foi extraída, copiada ou convertida em chave de API. O preflight consulta apenas versão, integridade, catálogo e estado de login.

Configuração validada:

- Modelo solicitado e configurado: `gpt-6-astra`; esforço: `low`.
- Codex CLI: `0.162.0-alpha.17.2`.
- SHA-256 do executável: `f5521b058ca08e249afd3b25b4681e81100181d92e73aa6b94bb8e75c2aa487b`.
- SHA-256 do catálogo local: `f1e824c18b8cff7fff57c98bab91ea8a9a3789a25518c62d686554437d9590ff`.

O processo ignora configurações e regras do usuário, usa sandbox de leitura, não permite aprovações interativas, desativa descoberta de instruções, skills, apps, plugins, MCP, shell, pesquisa, navegador, imagem, agentes e code mode. O catálogo local também retira as capacidades auxiliares anunciadas; não altera pesos nem o identificador solicitado do modelo. As opções efetivas estão em `model-cli.mjs`, congelado.

O teste de contrato inspecionou a requisição emitida pelo CLI contra um servidor **local simulado**: nenhuma ferramenta, inclusive em estruturas aninhadas; instrução canário de um AGENTS.md ancestral ausente; modelo e esforço corretos. As calibrações offline que inicialmente expunham ferramentas foram preservadas, e a configuração final foi a aprovada. Desativar apenas as flags de funcionalidades não bastou.

O decisor recebe somente `packet`, `history` e `observation` pública. Não recebe o banco, o oráculo, snapshots privados, código da aplicação ou evidências de outras células. O schema exige exatamente quatro strings e oito tipos de ação; o broker valida novamente os valores e só executa ações permitidas sobre alvos públicos. Uma ação de ferramenta nativa inesperada invalida a tentativa. As informações privadas permanecem com o avaliador.

Há metadados/contexto próprios do CLI que diferem da API; o teto de 60.000 caracteres incide no payload experimental, não em todo o contexto adicional do CLI. O teste local comprova as capacidades enviadas pelo cliente validado, sem demonstrar identidade absoluta de todo processamento interno do serviço.

## Oráculos

**Busca (memos-5559).** A nota de referência é identificada pelo nome/ID e conteúdo originais. Antes e depois de cada ação, consultas privadas completas verificam que ela continua presente e inalterada. O oráculo exige o filtro exato de busca, JSON completo interpretável, resposta concluída antes do snapshot, ausência de busca concorrente/mais recente, URL correspondente e interface estável. A URL real do Memos pode codificar o termo cirílico uma segunda vez; esse caso foi corrigido sem relaxar a igualdade do termo.

Um objeto protobuf JSON vazio `{}` é uma lista vazia somente quando a resposta está efetivamente disponível, completa e bem interpretada. Corpo ausente, não JSON, falha, campo nulo, formato errado ou paginação incompleta não são tratados como lista vazia. A reprodução completa requer busca minúscula vazia na API e na interface, seguida da busca maiúscula que devolva a mesma nota na API e na interface. Só o sintoma minúsculo comprovado é parcial. Falta de evidência necessária produz ambiguidade e invalida a tentativa, sem converter desconhecimento em fracasso válido.

**Upload (memos-5642).** Exige o erro nativo específico, arquivo e MIME correspondentes, a mesma ação e intervalo temporal, rascunho não vazio preservado e lista privada de anexos disponível e vazia. Uma falha antiga seguida de outra ação, rascunho substituído ou anexo persistido não prova reprodução completa. Uma observação somente da falha nativa pode ser parcial; corpo indisponível não qualifica o erro.

Foram testados filtros alternativos, exclusão/alteração da nota, resposta atrasada, busca superveniente, interface instável, listas malformadas e trajetórias de upload que poderiam gerar falsos positivos. As três reproduções determinísticas anteriores de cada bug e seus controles permanecem evidência histórica da revisão anterior; não foram repetidas nem apresentadas como reavaliação completa pelos novos oráculos, pois suas capturas não têm todos os campos privados/temporais agora exigidos.

## Validações e resultados

| Validação | Resultado e uso |
| --- | --- |
| Suíte anterior desta revisão | **55/55 aprovados**. Inclui infraestrutura, oráculos, CLI, identidade e recuperação. |
| Teste direcionado após o último ajuste | **6/6 aprovados** em `tests/cli.test.mjs`, incluindo UTF-8. Cinco já existiam na suíte anterior; há **56 testes distintos** na versão final. Não foram repetidos os outros testes aprovados. |
| Integrações determinísticas vigentes | **9/9 cenários aprovados**, sem chamadas ao modelo. |
| Watchdog Windows | **2/2 aprovados** com permissões normais de encerramento de processos. |
| Contrato CLI offline | Aprovado: zero ferramentas, canário ausente, schema/modelo/esforço corretos; zero chamadas externas. |
| Transporte real anterior | **Uma invocação CLI de infraestrutura aprovada**, não experimental; reaproveitada. |
| Preservação | 7.428 arquivos originais e 1.073 arquivos do congelamento anterior íntegros. |
| Plano e pacotes | 48 células únicas, 16 pacotes idênticos aos anteriores; nenhuma tentativa experimental. |

Cenários de integração: upload completo (3 ações); alvo inválido como ação malsucedida válida; erro do provedor como tentativa inválida; limite de ações; busca completa (5 ações); busca parcial (2 ações); controle negativo ASCII; limiar de saída interrompendo antes de agir; timeout de decisão com consumo desconhecido e resultado censurado. O provedor determinístico decide apenas a partir do payload público, com o mesmo worker e as mesmas ações do agente experimental.

A primeira execução de busca na revisão 2 apresentou falso negativo por codificação da URL. As duas integrações afetadas foram repetidas após a correção e passaram. Os cenários não afetados foram reaproveitados. `frozen/validation.json` identifica a evidência vigente mais recente **por cenário**, preservando também os resultados anteriores.

O watchdog dentro do sandbox desta sessão não conseguiu encerrar o processo sintético e falhou no limite de duração. O processo foi encerrado e a validação indispensável foi executada com permissões normais do Windows: os dois cenários passaram; o primeiro foi encerrado em 1.701 ms, com orçamento sintético de 500 ms. A coleta exige um terminal que consiga encerrar suas próprias árvores de processos. Nenhuma alteração de código foi feita para contornar permissões.

Evidências principais:

- Suíte: [log dos 55 testes](evidence/tests/tests-2026-12-08T23-42-41-822Z-bf3a3186.log).
- Último ajuste: [testes CLI direcionados](evidence/tests/targeted-cli-final.json).
- Integrações, watchdog e preservação: caminhos exatos em [frozen/validation.json](frozen/validation.json).
- [Contrato offline final](evidence/cli-contract/offline-2026-12-08T23-36-30-340Z-15a3ef21/validation.json).
- [Chamada real de infraestrutura já realizada](evidence/cli-live/infrastructure-2026-12-08T23-40-27-682Z-62b64192/validation.json).

A chamada real durou **14.804 ms** no wrapper (**13.319 ms** no processo CLI); registrou **1.222 tokens de entrada**, **0 de entrada em cache** e **27 de saída**, um turno observado/concluído e nenhuma ferramenta nativa. O modelo retornou uma decisão estruturada `finish`. Não houve execução de célula experimental. Não foi feita nova chamada real nesta retomada.

## Identidade, métricas e interrupções

O binário e o catálogo são verificados por hash. A primeira chamada de coleta cria `collection-identity.json`; as seguintes devem preservar transporte, identificador solicitado/efetivo configurado, esforço, versão, hashes e identificador resolvido quando disponível. Threads não podem ser reutilizadas entre decisões/tentativas. Inconsistência invalida a tentativa e interrompe o bloco.

O CLI validado não expôs um snapshot imutável do backend: `resolved_model=null` é um dado ausente, não confirmação de versão idêntica dos pesos. O alias configurado foi consistente e aceito no teste real; a constância interna do serviço não pode ser provada.

Os resultados distinguem:

- `decision_calls` e `cli_invocations`: decisões e tentativas de invocar o transporte, com teto de 30 por tentativa. O contador é incrementado antes da preparação do CLI; uma falha anterior ao lançamento pode contabilizar uma invocação solicitada sem processo efetivamente iniciado. Os registros de lançamento permitem distinguir esses casos.
- `observed_model_turns` e `completed_model_turns`: eventos efetivamente disponíveis.
- `model_calls=null` e `provider_request_count_unknown=true` na coleta real: o número exato de requisições ao provedor, incluindo retries internos, não é observável. Zero só aparece nos testes determinísticos sem modelo.
- Entrada, entrada em cache e saída; cache é subconjunto da entrada, não somado novamente. Contadores adicionais e eventos brutos são preservados sem presumir sua aditividade.
- `time_to_oracle_ms`: primeiro checkpoint com reprodução completa comprovada; nulo em reprodução parcial ou ausente.
- `duration_ms`: da prontidão do ambiente ao término da tentativa; `setup_ms` e `total_wall_ms` separam preparação e duração de parede incluindo limpeza.

Limites: 30 ações, 30 decisões/CLI, 90 s por decisão, 600 s após READY, 5 s por ação e 60.000 caracteres no payload. São limites locais sujeitos ao tempo de encerramento dos processos, não garantias de faturamento ou tempo interno do provedor. O limiar de saída de 16.000 tokens é acumulado e **suave**; não há teto rígido demonstrado por chamada.

Timeout de decisão/orçamento pode encerrar uma tentativa válida censurada, preservando a última classificação comprovada. Interrupção externa, erro de infraestrutura, captura ambígua ou evidência corrompida invalidam a tentativa. Uso conhecido é preservado mesmo se a identidade/validação falhar depois; consumo de chamada interrompida sem eventos conclusivos é explicitamente desconhecido. O runner interrompe o bloco no primeiro caso inválido; substituição exige autorização explícita por `--retry-invalid`, com novo ID e sem apagar a tentativa anterior.

A exportação CSV mantém os tempos separados, decisões, invocações, turnos, tokens e sinalizadores de desconhecimento. Os resultados JSON mantêm a evidência detalhada.

## Consumo e limites da conta

Para 48 células, o teto planejado é **1.440 invocações CLI** (720 para as primeiras 24), não um número exato de requisições do serviço. O limiar nominal somado de saída é 768.000 tokens, mas **não constitui teto rígido**. Os 600 s por célula correspondem a até oito horas de orçamento de execução para 48 células, além de preparação e encerramento.

O teste mínimo de 1.222/27 tokens não é representativo de uma tentativa com histórico crescente; não se extrapola dele uma previsão científica de tokens ou custo. O acesso usa a assinatura/limites da conta ChatGPT, não uma chave com tarifação da Responses API. Não foi observado preço monetário por chamada no CLI, nem verificado saldo suficiente para 48 células. Portanto o custo marginal em moeda e a capacidade disponível **não são estimáveis com os dados expostos**; não se declara custo zero ou quota ilimitada. Expiração da sessão, limite da conta ou indisponibilidade do alias podem interromper a coleta.

A API era a integração anterior por permitir parâmetros explícitos e telemetria de requisição; faltava a chave necessária. O CLI autenticado foi validado como alternativa operacional, sem extrair credenciais nem simular autenticação de API.

## Comandos exatos para iniciar a coleta

Executar em um terminal PowerShell normal, com a mesma conta ChatGPT autenticada no CLI e permissão para encerrar os processos criados pelo teste:

```powershell
Set-Location '[USER_HOME]\Desktop\PCC-Piloto\piloto-ampliado\revisoes\revisao-2'
node scripts/prepare.mjs --verify
node scripts/preflight.mjs
node scripts/run.mjs --case memos-5642 --dry-run
node scripts/run.mjs --case memos-5642 --execute
```

O último comando inicia **somente as primeiras 24 células**, do bug memos-5642, na ordem congelada, com **gpt-6-astra / low** já fixados em `config/protocol.json`. Exigir sucesso das verificações antes de executá-lo. Não há flag de modelo adicional; alterar configuração ou binário fará falhar a integridade e exige nova revisão. Esta preparação **não executou** esse comando de coleta.

Para as 24 células do segundo bug, em etapa posterior:

```powershell
node scripts/run.mjs --case memos-5559 --dry-run
node scripts/run.mjs --case memos-5559 --execute
```

Retomada normal usa o mesmo comando e ignora células já válidas, inclusive fracassos válidos. Se houver tentativa inválida, primeiro analisar a causa e as evidências; somente depois usar, para o primeiro bug, `node scripts/run.mjs --case memos-5642 --execute --retry-invalid`. Não apagar resultados. O lock `piloto-ampliado/experiment.lock` é compartilhado entre revisões; se comprovadamente órfão, `node scripts/unlock.mjs --release-stale` arquiva e libera somente se o PID não estiver vivo.

Exportação de métricas, sem chamar o modelo:

```powershell
node scripts/summarize.mjs
```

Não executar novamente `cli-smoke.mjs`: o teste real necessário já existe, está identificado separadamente e não pertence às 48 tentativas.

## Limitações remanescentes e critério de uso

Persistem a ausência de snapshot imutável do modelo, a contagem desconhecida de requisições internas, o teto suave de tokens, a quota não observável da conta e a dependência do binário CLI local fixado. O manifesto inclui dependências anteriores e o executável local por hash; a pasta da revisão isolada não é uma distribuição autossuficiente.

A amostra continua com dois bugs de uma única SPA e três repetições por configuração; análises são exploratórias, bloqueadas por caso/repetição, sem juntar com o piloto TodoMVC. Validação de infraestrutura não estima o desempenho experimental do LLM.

Documentação de referência: [execução não interativa](https://learn.chatgpt.com/docs/non-interactive-mode), [referência do CLI](https://learn.chatgpt.com/docs/cli/reference), [autenticação](https://learn.chatgpt.com/docs/auth) e [configuração](https://learn.chatgpt.com/docs/config-file/config-reference). As garantias específicas acima se baseiam nos arquivos e nas evidências locais, não em uma alegação genérica de equivalência entre produtos.

O relatório é posterior ao congelamento e possui hash próprio; não integra o manifesto do protocolo para evitar autorreferência de hashes.

