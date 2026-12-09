# Auditoria final do piloto ampliado do PCC

Data local: 09/12/2026. Fonte exclusiva: piloto-ampliado/revisoes/revisao-3.
Os artefatos desta auditoria ficam em diretório separado. Nenhum executor, teste de infraestrutura, backend, navegador ou chamada de inferência foi iniciado.

## Veredito

As evidências existentes sustentam a consolidação descritiva de **48 células válidas e uma inválida preservada**, com as ressalvas de observabilidade e integridade histórica abaixo. Não foram encontradas divergências nas classificações válidas, nos pacotes/prompts/histórias/decisões/ações verificados ou na ordem dentro dos blocos. Isso não é uma garantia independente sobre o processamento interno do provedor.

## Procedimento independente e cobertura

auditar.mjs lê os arquivos e importa apenas a função evaluate do oráculo existente e o validador de ações. Não importa nem aciona run.mjs ou decideCLI. A avaliação é reaplicada aos estados e à rede finais e a todos os checkpoints de ações, confrontando classificação, ambiguidade e evidência associada. Checkpoint-0 é uma sentinela de inicialização com classificação unsuccessful e observações vazias; não é uma reprodução nem um objeto completo do oráculo.

Foi verificado o plano de 48 IDs únicos, duas falhas, oito configurações e três repetições, com exatamente uma válida por célula. Todos os 49 diretórios têm job, result, reset, estado inicial, prompts, decisões, ações, estados e capturas necessários às verificações. A célula 5559/r3/C4 tem duas tentativas: a inválida e uma reposição válida. Não houve remoção de tentativa nem duplicação válida.

O pacote de cada job e de cada prompt coincide com o arquivo congelado correspondente; as categorias e o relato coincidem com o protocolo. O protocolo no job permanece igual ao arquivo local. As chaves dos prompts se limitam a packet/history/observation, e as observações a text/elements/files, com IDs públicos sequenciais, sem controles de senha. As histórias coincidem com as ações anteriores da própria tentativa. As decisões são estruturadas; ações, alvos públicos, valores e sucesso de execução coincidem com as decisões e o journal, na sequência correta. Nenhuma ação do conjunto foi registrada como malsucedida.

IDs da fixture privada atual, snapshots privados, issue original e marcadores do avaliador não apareceram nas observações/payloads indevidos checados. Os dados de referência compartilhados pelas configurações são os pacotes congelados autorizados, não vazamento entre tentativas. Não foi encontrado desvio estrutural ou evidência de transferência de histórico entre configurações. Não há captura independente do estado mental do modelo ou de todo contexto interno enviado pelo serviço; portanto a ausência absoluta de qualquer vazamento não pode ser provada.

## Restauração e independência operacional

Todos os 49 resets declaram banco novo, exatamente as duas notas sintéticas esperadas, nenhum anexo e o commit affected congelado. O estado inicial confirma fixture presente/inalterada e anexos vazios. São 49 IDs diferentes da nota de referência; os snapshots antes/depois preservam a nota no respectivo ambiente.

Há 220 threads e diretórios de trabalho CLI únicos nas invocações existentes, sem resume/fork; as opções efêmeras, modelo, esforço, saída estruturada e restrições auxiliares coincidem com o transporte congelado. Foram observados zero eventos de ferramentas nativas. Há 219 claims de threads bem-sucedidas; a thread da chamada fracassada por quota aparece no JSONL, mas não chegou a um resultado de transporte com thread_id.

A restauração é sustentada por reset/estado/código e pela unicidade de fixtures, não pela reabertura dos bancos privados ou por reexecução do ambiente. Não existe snapshot de cookies inicial salvo para uma verificação externa retrospectiva; o código congelado verifica estado inicial vazio. Sessões novas no cliente não demonstram independência estatística absoluta, ausência de cache no provedor ou imutabilidade do backend.

## Identidade do modelo

Todas as tentativas/invocações disponibilizam configuração gpt-6-astra / low, a mesma identidade de coleção e os mesmos hashes do CLI e do catálogo. O protocolo mantém revision=revisao-2; o manifesto informa executor_revision=revisao-3. Essa diferença é metadado intencional e não mudança de modelo ou desenho.

resolved_model é nulo. Logo, é possível confirmar a solicitação/configuração e a consistência dos identificadores disponíveis, mas não um snapshot fixo dos pesos ou roteamento interno. Limites de requisições/retries do serviço permanecem desconhecidos.

## Falha inválida e consumo

Tentativa: ampliado-1-memos-5559-r3-C4-2026-12-09T03-24-34-688Z-ad623108.
Em cli-4/events.jsonl, error e turn.failed informam explicitamente limite de uso atingido. cli-4/launch.json registra code=1, killed=false, sem erro de lançamento/event callback. A causa específica observável é **quota/limite de uso do serviço**, não falha da aplicação, erro de oráculo ou expiração do watchdog. Não se infere dessa mensagem o plano, o preço ou o saldo da conta.

O resultado preserva três usos conhecidos: 14.407 tokens de entrada, 117 de saída, zero em cache; quatro invocações solicitadas, três ações e consumo adicional desconhecido. A inválida não recebe desfecho experimental, mesmo que seus estados parciais possam ser reaplicados ao oráculo para diagnóstico.

Diferença de telemetria identificada: o resultado da inválida registra três turnos iniciados/observados, enquanto o JSONL contém **quatro turn.started e três turn.completed**. O fallback da chamada falha não preservou a contagem do turno iniciado. resultados.csv mantém observed_turns_recorded e observed_turns_from_events separados; não houve correção do original. A discrepância não muda os tokens conhecidos ou as quatro invocações CLI.

Em 219 eventos de conclusão, os contadores tokenizados no JSONL foram redigidos pelo sanitizador original. Os totais foram verificados nas decisões/transport-result com uso e raw_usage preservados, e confrontados com result.json; não se alegou recuperação de números ausentes do JSONL. Não é possível medir o uso faltante da quarta invocação com os arquivos disponíveis.

## Ordem, tempo e pausas

Os seis blocos observados correspondem a bug×repetição. A primeira passagem em cada célula segue a posição randomizada congelada; a reposição da inválida ocorre na mesma posição, antes da célula seguinte. Não há sobreposição temporal estimada entre tentativas. 5642 foi coletado antes de 5559, sem randomização entre bugs.

tabelas/blocos.csv e intervalos_tentativas.csv apresentam UTC e horários locais UTC−03, pausas entre blocos e a pausa por quota dentro do último bloco. Os inícios usam timestamps dos IDs, e os fins somam total_wall_ms; essa derivação depende do relógio/instrumentação originais.

Tempo até reprodução é conferido no primeiro checkpoint completo e não equivale à duração total. Nas 36 completas, a diferença entre duração após READY e tempo até reprodução tem média 14.946 s e mediana 14.294 s: há decisões/encerramento após atingir o oráculo. As 12 parciais mantêm tempo de reprodução completo ausente. Não foram imputados zeros.

## Integridade e limites de proveniência

Manifesto congelado local: 13b2044b5b0d33092d4a47e55e138853d776dc5698c5c3e394ae52a0d372c6ac.
Foram conferidas **482 entradas locais** do manifesto, sem divergências, além de seu sidecar. **1550 entradas externas** não foram lidas: a instrução restringe os dados à revisão 3. Não se afirma validação atual de binários instalados, revisão 2, piloto original ou dependências externas.

As tentativas foram produzidas após o congelamento e não têm seus hashes individuais ancorados naquele manifesto. integridade-originais-antes.json registra SHA-256/tamanho de todos os 5.352 arquivos existentes da revisão 3 no início da consolidação. A conferência final repete a leitura de hashes e atesta que a consolidação não alterou esse estado. Isso não prova retrospectivamente que nenhum arquivo de coleta foi alterado antes desta auditoria e não substitui uma assinatura ou testemunho externo.

O novo manifesto da consolidação e o manifesto do ZIP sanitizado cobrem os artefatos efetivamente entregues, com sidecars para evitar autorreferência. O manifesto congelado original continua disponível como proveniência; seus hashes não devem ser aplicados a cópias redigidas como se fossem originais.

## Controles executados sobre os dados

| Verificação | Aprovadas | Divergências |
| --- | --- | --- |
| planned_cells | 1 | 0 |
| balanced_design | 16 | 0 |
| manifest_sidecar | 1 | 0 |
| frozen_local_integrity | 1 | 0 |
| planned_job_row | 49 | 0 |
| result_row_fields | 49 | 0 |
| protocol_unchanged | 49 | 0 |
| packet_exact | 49 | 0 |
| authorized_categories | 49 | 0 |
| model_effort | 49 | 0 |
| reset | 49 | 0 |
| initial_fixture | 49 | 0 |
| independent_fixture_id | 49 | 0 |
| oracle_recalculation | 48 | 0 |
| saved_oracle | 48 | 0 |
| observation_count | 49 | 0 |
| fixture_persistence | 49 | 0 |
| decision_transport_file | 220 | 0 |
| decision_native_final | 219 | 0 |
| decision_native_event | 219 | 0 |
| prompt_shape | 220 | 0 |
| prompt_packet | 220 | 0 |
| prompt_history | 220 | 0 |
| public_observation | 220 | 0 |
| no_private_prompt_fields | 220 | 0 |
| cli_model_effort_flags | 220 | 0 |
| independent_cli | 220 | 0 |
| cli_restricted_capabilities | 220 | 0 |
| transport_identity | 220 | 0 |
| no_native_tools | 220 | 0 |
| unique_threads | 220 | 0 |
| usage_raw_agreement | 219 | 0 |
| structured_decision | 219 | 0 |
| action_decision | 171 | 0 |
| action_capture | 171 | 0 |
| initial_checkpoint_sentinel | 49 | 0 |
| checkpoint_oracle | 171 | 0 |
| time_to_complete | 48 | 0 |
| usage_totals | 49 | 0 |
| cli_count | 49 | 0 |
| turn_count | 48 | 0 |
| one_valid_attempt_per_cell | 48 | 0 |
| within_block_randomized_order | 6 | 0 |
| nonoverlapping_attempts | 48 | 0 |
| successful_thread_claims | 1 | 0 |


Zero divergências nesses controles de consistência. O termo “aprovado” aqui se refere a leitura/recomputação dos artefatos existentes; não houve novos testes experimentais ou inferência.

## Limitações interpretativas

As classes completas/parciais são as definidas pelo oráculo existente. No upload, a mesma mensagem de erro pode ser parcial se faltar rascunho prévio preservado; na busca, a confirmação maiúscula é necessária para completa. Logo, efeitos sobre classificação podem refletir cumprimento da trajetória, não apenas descoberta de um defeito. Reaplicar o mesmo oráculo verifica reprodutibilidade de classificação, não a validade externa absoluta da definição.

A amostra permanece dois bugs da mesma SPA, três repetições por configuração, dependência temporal/quota possível, seleção de bugs e ausência de backend imutável observável. Não se apresentam significância estatística, causalidade ou conclusões generalizáveis.
