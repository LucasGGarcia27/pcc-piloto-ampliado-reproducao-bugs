"""Render the preparation report exclusively from preserved evidence and declared protocol."""
import pathlib,json,hashlib
root=pathlib.Path(__file__).resolve().parent.parent
def read(p):return json.loads((root/p).read_text(encoding='utf-8'))
p=read('config/protocol.json'); freeze=read('frozen/manifest.json'); ref=read('frozen/reference.json'); validation=read('frozen/validation.json')
summary=ref['summary']; batch=ref['reference'].replace('\\','/'); source=read('evidence/source-integrity.json'); preservation=read(validation['preservation'])
integration=validation['integration'].replace('\\','/'); watchdog=validation['watchdog'].replace('\\','/')
rows=read('frozen/plan.json'); selection=read('sources/selection.json')
final_checks=sorted((root/'evidence/final-checks').glob('*/validation.json'))
assert final_checks and json.loads(final_checks[-1].read_text())['passed']
reference_table='\n'.join(f"| {x['case_id']} | {'corrigida' if x['variant']=='fixed' else 'afetada'} | {x['control']} | {x['classification']} | {x['duration_ms']/1000:.3f} s |" for x in summary)
candidate_table='\n'.join(f"| {x['application']} [#{x['issue'].split('/')[-1]}]({x['issue']}) | {x['decision']} | {x['reason']} |" for x in selection['candidates'])
orders='\n'.join(f"| {c['id']} | {r} | {' → '.join(x['configuration'] for x in rows if x['case_id']==c['id'] and x['repetition']==r)} |" for c in p['cases'] for r in range(1,4))
records={c['id']:read(batch+'/'+c['id']+'-r1/records.json') for c in p['cases']}
a=records['memos-5642']['A'][1]
b=next(x for x in records['memos-5642']['B'] if x['endpoint'].endswith('/CreateAttachment'))
c=next(x for x in records['memos-5642']['C'] if x.get('message','').startswith('ConnectError'))
examples=json.dumps({'A':a,'B':{k:b[k] for k in ['order','t_ms','method','endpoint','request_json','status','response_json']},'C':{k:c[k] for k in ['order','t_ms','type','level','message']}},ensure_ascii=False,indent=2)
logical_bytes=sum(source['directory_bytes'].values()); upstream_count=sum(x['files_checked'] for x in source['upstream'])
manifest_hash=hashlib.sha256((root/'frozen/manifest.json').read_bytes()).hexdigest()
text=f'''# Preparação do piloto ampliado do PCC

**Data:** 08/12/2026 — America/Sao_Paulo. **Escopo:** preparação e validação determinística. **Chamadas experimentais ao LLM: zero.** Não foram executadas as 48 tentativas, nem o estudo principal de 480.

## 1. Veredito e estado da entrega

Foram preparados **dois bugs reais do Memos**, com três reproduções independentes de cada defeito, controles, coletores A/B/C, executor intermediado por Playwright e planejamento de 48 células. O protocolo foi congelado em `{freeze['created_at']}` (UTC), antes de qualquer coleta experimental.

**O ambiente está validado para reprodução determinística e preparado para a coleta; a execução com LLM permanece condicionada à configuração de uma chave API e à verificação do acesso ao modelo nessa conta.** `OPENAI_API_KEY` não está definida. Não houve teste de inferência, e os testes com decisões roteirizadas não demonstram disponibilidade, latência, consumo ou sucesso do modelo remoto.

Os dois casos pertencem à **mesma SPA**, limitação explícita de diversidade. Não se afirma que foram validadas duas aplicações diferentes. A escolha priorizou dois defeitos funcionais verificáveis e execução local compatível com a máquina, sem selecionar casos pelo desempenho de um LLM.

## 2. Preservação e retomada

Todo o trabalho novo está em `piloto-ampliado/`. O inventário anterior cobre **{preservation['files_checked']} arquivos**, inclusive `.git`, dependências, caches, resultados, manifests, documentos e ZIPs do material preexistente: **nenhuma exclusão**. A comparação posterior encontrou zero arquivos alterados, removidos ou acrescentados fora deste diretório. Evidências: [inventário anterior](preservacao-antes.json) e [verificação]({validation['preservation'].replace(chr(92),'/')}).

Na retomada solicitada pelo usuário, foram conferidos os diretórios, os binários, o estado dos processos e os logs. Já estavam concluídos a pesquisa inicial, as duas compilações, a abertura autenticada do Memos, nove testes iniciais e o primeiro teste de interrupção. As reproduções, controles, integração, congelamento e este relatório ainda estavam pendentes. Nenhuma compilação concluída foi refeita. A correção posterior do avaliador foi aplicada aos registros existentes; as execuções de referência não foram repetidas.

Os relatórios originais [AUDITORIA_TECNICA_PCC.md](../AUDITORIA_TECNICA_PCC.md) e [CORRECAO_INTEGRIDADE.md](../CORRECAO_INTEGRIDADE.md) orientaram as mudanças: múltiplas tentativas, comunicação de negócio em B, eventos diagnósticos em C, classificação ternária, isolamento e preservação explícita. Nenhum resultado original foi combinado com os novos controles.

## 3. Pesquisa e critérios de seleção

O [ReBug](https://arxiv.org/html/2608.03598v1) utiliza Ghost, Metabase, NocoDB e n8n. Essas aplicações foram consideradas, sem restringir a busca a elas. Foram consultadas issues, comentários, commits, tags e arquivos upstream por ferramentas de leitura do GitHub e fontes oficiais. As cópias consultadas estão em [sources/](sources/); a decisão estruturada está em [selection.json](sources/selection.json).

Critérios: issue pública; revisão afetada recuperável; API de negócio real; estado inicial restaurável; defeito observável no navegador; oráculo objetivo e privado; categorias B/C relevantes ao menos no conjunto; interação Playwright; custo de preparação e operação local. A consulta de uma issue **não equivale à sua reprodução**: os candidatos excluídos abaixo receberam triagem documental, salvo quando indicado.

| Candidato | Decisão | Razão documentada |
|---|---|---|
{candidate_table}

Não foi realizado um levantamento exaustivo de todas as issues dessas aplicações. Os casos não escolhidos não são considerados impossíveis de executar; faltou justificativa para investir na preparação adicional frente aos casos já verificáveis.

## 4. Aplicação, revisões e proveniência

Memos combina frontend React/Vite, backend Go e SQLite local, com chamadas Connect RPC de negócio. Não usa backend simulado, interceptação para fabricar respostas ou defeitos inseridos pelo pesquisador. O arquivo `.ps1` é um comentário inerte; ele é anexado, nunca executado.

| Papel | Revisão e fonte |
|---|---|
| Afetada, utilizada nos dois casos | [`874a4a71420f0beb6d8a4d7fe44dd57e78460979`](https://github.com/usememos/memos/commit/874a4a71420f0beb6d8a4d7fe44dd57e78460979) |
| Correção do anexo | [`e1941e78435eab82871989446235f9dd5c6fe143`](https://github.com/usememos/memos/commit/e1941e78435eab82871989446235f9dd5c6fe143), pai imediato = revisão afetada |
| Tag examinada, não usada como afetada | [`v0.26.1`](https://github.com/usememos/memos/tree/v0.26.1), resolvida em `b623162d37f87f9f174d8f6cd8e54c7034cfc789` |

A issue #5642 menciona `v0.26.1`, porém o código obtido dessa tag já contém a correção de MIME. Por isso a revisão afetada foi identificada pelo pai do commit ligado pelo mantenedor e **confirmada no navegador**. Não se atribui o resultado à tag mencionada no relato. A issue #5559 menciona v0.26; a presença do defeito na revisão histórica escolhida foi demonstrada localmente, sem presumir equivalência de tags. Nenhum commit corretivo de #5559 foi confirmado nas fontes consultadas; encerramento da issue não foi tratado como prova de correção.

Os ZIPs upstream e hashes estão em `downloads/` e `sources/`. A comparação de **{upstream_count} arquivos rastreados** com os ZIPs encontrou exatamente duas diferenças: `server/router/frontend/dist/index.html`, uma por revisão, substituído pelo bundle da compilação padrão upstream. O [registro bruto](evidence/source-integrity.json) conserva essas diferenças e `source_unchanged:false`; a [revisão da integridade](evidence/source-integrity-review.json) registra hashes, conteúdo original e comando de build. Nenhum outro arquivo upstream diferiu, incluindo código-fonte, lockfiles e `go.sum`; nenhum defeito ou patch foi inserido. Os builds também acrescentam dependências e bundles gerados. Node `v24.22.1`, Go portátil `1.25.6`, pnpm `10.28.0`, Playwright `1.65.1` e Chromium `159.0.8154.6` foram usados. Houve avisos de dependências circulares do Rollup; o build terminou e os fluxos selecionados foram exercitados no navegador.

## 5. Defeitos e oráculos independentes

| Caso | Esperado | Defeito confirmado | Completa | Parcial | Malsucedida válida |
|---|---|---|---|---|---|
| [Memos #5642](https://github.com/usememos/memos/issues/5642) | Aceitar anexo `.ps1` mesmo sem MIME fornecido pelo navegador e salvar a nota | `CreateAttachment` retorna HTTP 400 / `invalid_argument` / `type is required`; rascunho permanece | Requisição real do arquivo de teste sem MIME, erro específico, rascunho não vazio e ausência do anexo persistido | Erro específico de API capturado sem confirmação completa do estado da interface | Não satisfaz os critérios anteriores dentro dos limites |
| [Memos #5559](https://github.com/usememos/memos/issues/5559) | Busca ignorar capitalização também em cirílico | `блины` não retorna a nota; `Блины` retorna | Ambas as consultas e os resultados correspondentes confirmados na API e na interface, com filtros individuais | Apenas ausência na busca minúscula confirmada | Nenhum sintoma qualificante observado |

[oracle.mjs](scripts/oracle.mjs) usa observações privadas, requisições/respostas e estado persistido; não usa a declaração de sucesso do agente, a issue original ou texto explicativo do pesquisador. Em #5642, a confirmação de persistência vem de leitura privada da API de anexos; ela não é enviada ao agente. Em #5559, o estado inicial contém a nota conhecida e o contraste de capitalização evita confundir ausência de dados com o defeito. Não há independência absoluta entre todos os sinais: API e DOM são triangulados, e o oráculo é independente **do decisor LLM**, não do sistema sob teste.

## 6. Reproduções de referência e controles

Cada execução criou diretório de dados SQLite, processo backend, processo Chromium e contexto de navegador novos. O backend foi inicializado por sua API real com o usuário local e exatamente duas notas: `Блины\\nPCC receita de teste` e `Alpha\\nPCC controle ASCII`; nenhum anexo inicial. O navegador começou sem cookies/storage e efetuou login por interface. A coleta começou depois da autenticação. O servidor foi encerrado ao final de cada execução.

A restauração é **semântica**: mesmos conteúdos, contagens, usuário, privilégios, rota e sessão inicial. IDs de notas, timestamps e segredos locais são regenerados, não idênticos byte a byte. Essa variação não é usada pelo oráculo e impede reaproveitamento de estado entre tentativas.

| Caso | Revisão | Controle | Resultado final do oráculo | Tempo total da referência, incluindo preparo |
|---|---|---|---|---|
{reference_table}

São **seis reproduções completas independentes**, dois controles negativos saudáveis, um controle com correção upstream e um controle parcial. Nos negativos, `unsuccessful` significa que **o bug não ocorreu**, como esperado; não significa falha do teste. Na versão corrigida, o `.ps1` foi persistido e a nota foi criada. A busca ASCII retornou a nota em ambas as capitalizações. O controle parcial executou somente a busca minúscula.

**Calibração documentada:** o avaliador inicial exigia a mensagem literal `type is required`; a resposta real contém o prefixo RPC `rpc error: code = InvalidArgument desc =`. Isso causou três falsos negativos na avaliação inicial do anexo. O avaliador foi corrigido antes do congelamento, mantendo a exigência de endpoint, arquivo, ausência de MIME, HTTP 400 e código `invalid_argument`. Os mesmos registros imutáveis foram reavaliados. `result.json` e `summary.json` preservam a avaliação inicial; `oracle-review.json` e [validated-summary.json]({batch}/validated-summary.json) contêm a avaliação final e o hash do avaliador. Não houve nova execução de navegador para substituir esses resultados, nem seleção baseada em LLM.

Evidências visuais: [anexo rejeitado]({batch}/memos-5642-r1/after-upload.png), [anexo na versão corrigida]({batch}/memos-5642-fixed/after-upload.png), [busca minúscula]({batch}/memos-5559-r1/search-0.png) e [busca maiúscula]({batch}/memos-5559-r1/search-1.png). Todos os diretórios contêm reset, estados, registros A/B/C, screenshots e logs do servidor.

## 7. Registros A, B e C: captura e autoria

Na referência r1 de #5642 há **3 registros A, 13 B e 4 C**; na r1 de #5559 há **5 A, 14 B e 2 C**. B contém APIs de notas/anexos, não apenas carregamento de arquivos. C contém no caso do anexo a mensagem de falha de recurso e a exceção registrada pela aplicação com stack; no caso da busca, C contém somente ciclo de vida. O requisito de C relevante é atendido no conjunto, sem acrescentar mensagens artificiais à aplicação.

A é um registro de **comandos roteirizados efetivamente tentados pelo broker**, com tempos e resultados medidos; não é gravação passiva de ações humanas. `type` e `value` são entradas do roteiro, e os rótulos `target` da referência são descrições fornecidas pelo pesquisador. B/C são eventos efetivamente capturados pelo Playwright, normalizados e sanitizados. Essa distinção está em [provenance.json](config/provenance.json). Regras de oráculo, notas de interpretação e metadados das issues ficam fora dos pacotes.

Excertos reais da r1 de #5642; B/C abaixo têm campos selecionados para leitura, sem alteração dos valores exibidos:

```json
{examples}
```

Em #5559, `ListMemos` recebeu `creator_id == 1 && content.contains("блины")` e retornou `{{}}` (lista vazia na serialização protobuf), HTTP 200; com `Блины`, retornou a nota conhecida, também HTTP 200. Ver [registros completos]({batch}/memos-5559-r1/records.json).

## 8. Arquitetura implementada e isolamento

```mermaid
flowchart LR
  R[Referências locais] --> P[Pacotes C0–C7 congelados]
  P --> E[Gerenciador de células e tentativas]
  E --> M[API do modelo: texto e zero ferramentas]
  M --> J[Ação JSON validada]
  J --> B[Broker Playwright]
  B --> A[Memos local e SQLite novo]
  A --> O[Observação pública da interface]
  O --> E
  B --> V[Evidências e oráculo privados]
```

Arquivos principais: [core.mjs](scripts/core.mjs) (IDs, sorteio, pacotes, sanitização, gravação exclusiva); [adapters.mjs](scripts/adapters.mjs) e [memos.mjs](scripts/memos.mjs) (registro de adaptadores e reset); [browser.mjs](scripts/browser.mjs) (coleta, observação e ações); [worker.mjs](scripts/worker.mjs) (uma tentativa); [run.mjs](scripts/run.mjs) (supervisão e retomada); [model.mjs](scripts/model.mjs) (decisão estruturada); [prepare.mjs](scripts/prepare.mjs) (congelamento); [summarize.mjs](scripts/summarize.mjs) (JSON/CSV).

O gerenciador aceita múltiplos casos e um registro de aplicações/adaptadores. **Somente o adaptador Memos foi implementado e validado**; uma segunda aplicação requer seu adaptador e validação, sem alterar os casos congelados. A execução é sequencial e protegida por lock global da porta/estudo.

O modelo recebe somente relato comum, categorias autorizadas da referência, histórico de suas próprias ações e controles/texto atualmente visíveis. Cada chamada é sem estado remoto compartilhado (`store:false`, sem `previous_response_id`), com `tools:[]`. Não há shell, busca, arquivos, fonte, issue, oráculo ou evidência privada acessível pelo transporte. O workspace de cada tentativa contém apenas seu pacote. Isso é isolamento por **capacidades do transporte e construção da entrada**, não uma alegação de sandbox completo do host para o pesquisador ou para o backend.

O broker aceita apenas IDs atuais e as operações click/dblclick/fill/press/upload/reload/wait/finish. Teclas, tamanho dos valores e nomes dos arquivos são limitados. Upload só permite `exemplo.ps1` e `controle.txt`. Não aceita seletores, JavaScript, caminhos arbitrários ou URLs. A rede do navegador é restrita à origem local; popups são fechados. A aplicação é vinculada a `127.0.0.1:5281`.

Endpoints de autenticação e headers não entram em B. A sanitização remove campos de senha, cookies, tokens, segredos, email e chave API, além de padrões textuais de credenciais. As fixtures não têm dados pessoais. Não se salvam HAR/traces autenticados com headers; são preservados screenshots, estados e registros sanitizados. SQLite e diretórios de evidência são **privados do pesquisador** e não devem ser publicados automaticamente.

## 9. Protocolo fatorial congelado

Dois bugs × oito configurações × três repetições = **48 células planejadas**. C0=nenhuma categoria; C1=A; C2=B; C3=C; C4=AB; C5=AC; C6=BC; C7=ABC. O relato é idêntico entre configurações do mesmo bug. Usa-se sempre a r1 da referência como fonte, decisão prévia à coleta, sem escolher a execução mais informativa por desempenho do modelo.

Semente: `{p['seed']}`. Para cada par bug/repetição, C0–C7 são ordenadas pelos hashes SHA-256 de `semente|bug|repetição|configuração`, com desempate pelo ID. Isso produz uma permutação determinística auditável; não usa `Math.random` ou ordem incidental do filesystem. Cada célula tem ID estável; cada execução/reposição tem UUID próprio.

| Caso | Repetição | Ordem |
|---|---|---|
{orders}

| Parâmetro constante | Valor |
|---|---|
| Modelo / esforço | `gpt-6-astra` / `low` |
| Instruções | [instructions.txt](config/instructions.txt), hash congelado |
| Navegador | Chromium 159.0.8154.6, 1280×800, en-US, America/Sao_Paulo |
| Ações / decisões | Até 30 ações tentadas e 30 decisões por tentativa |
| Duração | 600 s a partir de READY; preparo limitado a 90 s |
| Uma decisão / ação | Até 90 s por chamada e 5 s por ação Playwright |
| Entrada | Até 60.000 caracteres do pacote+histórico+observação por decisão, além das instruções constantes |
| Saída | Até 2.000 tokens por chamada e 16.000 acumulados por tentativa |
| Finalização | finish, orçamento esgotado, interrupção externa ou falha de infraestrutura |

O oráculo é avaliado privadamente após ações e não encerra a execução ao detectar sucesso; isso evita dar ao decisor feedback privilegiado. A classificação final usa todos os estados observados. O relógio do backend não é artificialmente fixado.

A [documentação oficial do modelo](https://developers.openai.com/api/docs/models/gpt-6-astra) e o catálogo local do Codex listam o alias original e o esforço low. **Não foi necessária troca de modelo.** O transporte foi alterado de Codex CLI para Responses API para retirar ferramentas e permitir teto de saída por chamada. A [referência da API](https://developers.openai.com/api/reference/resources/responses/methods/create) foi consultada. Acesso à conta API ainda não foi demonstrado; autenticação ChatGPT do CLI não foi reutilizada como chave API. Aliases não garantem snapshot imutável; o executor registra a identidade retornada, quando disponível, e interrompe se ela mudar dentro da tentativa. Compare também as identidades entre tentativas antes da análise.

Mesmo com o mesmo alias, TodoMVC e Memos têm contextos, transporte, limites e protocolos diferentes. **Não constituem uma amostra homogênea.** O piloto ampliado permite descrição de efeitos principais/interações condicionais aos casos, com baixa potência e sem generalização entre aplicações. Não sustenta atribuição causal ampla ou conclusões populacionais com três repetições.

Congelamento: [manifest.json](frozen/manifest.json), SHA-256 `{manifest_hash}`. Ele fixa configuração, instruções, scripts, fixtures, pacotes, ordem, binários, evidências de validação e runtime reutilizado do original. Novas alterações exigem outra revisão de estudo; o runner verifica os hashes antes da coleta.

## 10. Métricas e validade

Cada resultado registra célula, tentativa, bug, configuração, repetição, validade, classificação, duração, tempo até primeira satisfação observada do oráculo, ações tentadas, chamadas reais ao modelo, tokens de entrada/cache/saída, motivo de término, falhas e consumo não mensurado. `duration_ms` exclui preparo; `setup_ms` e `total_wall_ms` o distinguem. O tempo até o oráculo é o instante de **detecção após uma ação**, não uma medida contínua exata do instante físico do defeito.

Entrada em cache é um subconjunto da entrada total e não deve ser somada duas vezes. Uma chamada interrompida sem uso retornado marca `unmeasured_consumption`; zero conhecido não significa custo total zero. Nos controles roteirizados, `model_calls=0`, `decision_calls` conta decisões determinísticas e o modo identifica expressamente teste de infraestrutura.

Alvo inválido, ação rejeitada, saída inválida do modelo ou ausência do defeito dentro de orçamento são falhas válidas de reprodução. Erro de backend, falha do provedor, perda de evidência ou interrupção externa invalidam a tentativa, com classificação nula. Esgotamento do prazo após READY é válido quando existe checkpoint e não há falha conhecida: usa a última classificação comprovada, registra censura da última ação e eventual consumo desconhecido. Isso evita descartar sistematicamente as tentativas mais demoradas como falhas de infraestrutura.

## 11. Validações realizadas

| Verificação | Evidência / resultado |
|---|---|
| Aplicação real, API e reset | Dez execuções de referência com backend/browser novos e invariantes de duas notas/zero anexos |
| Reprodução dos defeitos | 3/3 completas para cada bug, após reavaliação documentada |
| Oráculos | Anexo saudável `.txt`, correção upstream, busca ASCII e controle parcial aprovados |
| A/B/C | Requisições de negócio, console diagnóstico e sequência registrada presentes; r1 congelada |
| Oito pacotes / isolamento / 48 IDs / seed / prazo fracionário | Onze testes de infraestrutura aprovados; [log](evidence/tests/{validation['unit_tests']['log']}) |
| Executor real sem modelo | Upload completo com 3 ações; alvo inválido válido/malsucedido; falha simulada do provedor inválida; parada em 2 ações no teste de limite. [Resultados]({integration}/summary.json) |
| Interrupção rígida | Processo sintético travado encerrado; distinção entre preparo sem evidência e orçamento válido após READY. [Infraestrutura]({watchdog}/validation.json), [prazo válido]({watchdog}/valid-budget-validation.json) |
| Retomada e não sobrescrita | Escrita exclusiva/lock e regras de pular válidas/repor inválidas testadas; tentativas reais de LLM não executadas |
| Integridade upstream | {upstream_count} arquivos comparados; somente dois `dist/index.html` gerados pelo build diferem, sem alterações no código-fonte |
| Preservação do original | {preservation['files_checked']} arquivos, zero diferenças |
| Pacotes finais / plano / manifesto | Conferência offline e dois dry-runs de 24 células em `evidence/final-checks/` |
| Provedor/modelo remoto | **Pendente de credencial e acesso; nenhuma inferência usada na validação** |

Falhas de provedor e workers travados foram **injetadas somente em testes da infraestrutura**, identificados como sintéticos. Nenhum defeito foi inserido no Memos. Os testes sintéticos não contam como reproduções de bugs, tentativas experimentais ou exemplos reais das categorias.

## 12. Comandos para uso

A partir da raiz desta entrega:

```powershell
Set-Location [USER_HOME]\\Desktop\\PCC-Piloto\\piloto-ampliado
node scripts/prepare.mjs --verify
node scripts/preflight.mjs --remote-model
node scripts/run.mjs --case memos-5642 --dry-run
node scripts/run.mjs --case memos-5559 --dry-run
```

Antes da coleta futura, configure `OPENAI_API_KEY` no ambiente e confirme acesso ao modelo na API. Não coloque a chave em arquivos do estudo ou na publicação. O preflight consulta metadados, sem inferência; o primeiro `--execute` inicia a coleta real, que **não foi executada nesta preparação**.

Primeiro conjunto, 24 células do anexo:

```powershell
node scripts/run.mjs --case memos-5642 --execute
```

Segundo conjunto, posteriormente, 24 células da busca:

```powershell
node scripts/run.mjs --case memos-5559 --execute
node scripts/summarize.mjs
```

`summarize.mjs` gera JSON e CSV em diretório novo, preservando inválidas e reposições separadamente. Células pendentes não são contadas como malsucedidas.

Para manutenção/verificação sem modelo: `node scripts/test.mjs`, `python -B verificar-preservacao.py` e `node scripts/prepare.mjs --verify`. As compilações prontas estão em `bin/`. `obter-fontes.py` e `build.ps1` documentam a obtenção/build, mas recusam reconstrução depois do congelamento. Para outra máquina, crie outra cópia/revisão com dependências e runtime verificáveis; não modifique a revisão congelada silenciosamente.

## 13. Interrupção e retomada

Na primeira falha de infraestrutura o bloco para. Corrija a causa, inspecione a evidência e retome o mesmo comando com `--retry-invalid`: a reposição recebe outro ID e outro backend/browser. Tentativas válidas, inclusive malsucedidas, são puladas e nunca substituídas por conveniência. Sem essa opção, uma tentativa inválida/incompleta impede retomada silenciosa.

```powershell
node scripts/run.mjs --case memos-5642 --execute --retry-invalid
```

SIGINT/SIGTERM encerram a árvore do worker. Se um encerramento abrupto deixar `experiment.lock`, `node scripts/unlock.mjs --release-stale` arquiva o lock e só o remove quando o processo dono não existe. Nunca remova um lock de processo vivo. Em queda do sistema, não se retoma o meio de uma sessão: preserva-se a tentativa interrompida e cria-se uma reposição limpa. Checkpoints e journal permitem registrar consumo conhecido e censura, sem sobrescrever evidências.

## 14. Recursos e limites remanescentes

Máquina medida: quatro CPUs lógicas, aproximadamente 7,91 GiB de RAM total; cerca de 1,4 GiB livre na primeira inspeção e 0,5 GiB durante a compilação. Docker cliente estava instalado, sem daemon acessível; o runtime final não depende dele. A execução é serial, com apenas um Memos e um Chromium por vez. O somatório lógico dos diretórios medido nesta preparação foi **{logical_bytes/1024**3:.2f} GiB**, incluindo toolchain/caches/dependências; hardlinks podem inflar esse total frente ao espaço físico. Reservar alguns GiB adicionais é prudente para logs, screenshots e novas tentativas. Não foi medido pico RSS completo do runtime.

Limites planejados: até 1.440 chamadas e 768.000 tokens de saída para 48 tentativas válidas; reposições inválidas acrescentam consumo. Até oito horas de orçamento experimental, ou nove horas e doze minutos incluindo o teto de preparo de 90 s em cada célula, além da latência de encerramento/arquivamento. Isso é limite de planejamento, não previsão de duração ou custo. As referências reais levaram de {min(x['duration_ms'] for x in summary)/1000:.2f} a {max(x['duration_ms'] for x in summary)/1000:.2f} s, incluindo preparo, sem LLM. Tokens de entrada/cache, custo e latência do modelo permanecem não medidos.

Limitações: uma única SPA; dois bugs e três repetições; C diagnóstico concentrado no anexo; sobreposição semântica natural entre B e C; A contém roteiro completo e rótulos manuais identificados; reset semântico com IDs/timestamps variáveis; ausência de versão corrigida confirmada para a busca; alias de modelo sem snapshot imutável; transporte API ainda não exercitado com a conta; runtime Playwright/Chromium reutilizado somente em leitura do piloto original; mensuração do oráculo por checkpoints, com censura explicitada quando o prazo encerra uma ação.

Essas limitações não invalidam as seis reproduções determinísticas documentadas. Elas delimitam o alcance científico e impedem declarar a coleta com LLM operacionalmente liberada antes de resolver a credencial e verificar o acesso ao modelo. O estudo principal de 480 tentativas permanece fora do escopo.
'''
target=root/'PREPARACAO_PILOTO_AMPLIADO.md'
with target.open('x',encoding='utf-8',newline='\n') as f:f.write(text)
with (root/'PREPARACAO_PILOTO_AMPLIADO.md.sha256').open('x',encoding='ascii') as f:f.write(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name+'\n')
print(target)
