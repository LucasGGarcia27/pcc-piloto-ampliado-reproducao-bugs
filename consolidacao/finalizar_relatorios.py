import pathlib,json,statistics as st,collections,hashlib
O=pathlib.Path('piloto-ampliado/consolidacao-final-revisao-3')
J=lambda p:json.loads(p.read_text(encoding='utf-8-sig'))
a=J(O/'auditoria-recalculada.json');s=J(O/'resumo.json')
valid=[x for x in a['results'] if x['result']['valid']]
invalid=next(x for x in a['results'] if not x['result']['valid'])
def table(headers,rows):return '| '+' | '.join(headers)+' |\n| '+' | '.join(['---']*len(headers))+' |\n'+''.join('| '+' | '.join(map(str,row))+' |\n' for row in rows)
checks=table(['Verificação','Aprovadas','Divergências'],[[k,v['passed'],v['failed']] for k,v in a['checks'].items()])
redacted=sum(x['redacted_usage_events'] for x in a['results'])
lat=[x['result']['duration_ms']-x['result']['time_to_oracle_ms'] for x in valid if x['result']['time_to_oracle_ms'] is not None]
audit=f"""# Auditoria final do piloto ampliado do PCC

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

Há {a['thread_count']} threads e diretórios de trabalho CLI únicos nas invocações existentes, sem resume/fork; as opções efêmeras, modelo, esforço, saída estruturada e restrições auxiliares coincidem com o transporte congelado. Foram observados zero eventos de ferramentas nativas. Há {a['thread_claims']} claims de threads bem-sucedidas; a thread da chamada fracassada por quota aparece no JSONL, mas não chegou a um resultado de transporte com thread_id.

A restauração é sustentada por reset/estado/código e pela unicidade de fixtures, não pela reabertura dos bancos privados ou por reexecução do ambiente. Não existe snapshot de cookies inicial salvo para uma verificação externa retrospectiva; o código congelado verifica estado inicial vazio. Sessões novas no cliente não demonstram independência estatística absoluta, ausência de cache no provedor ou imutabilidade do backend.

## Identidade do modelo

Todas as tentativas/invocações disponibilizam configuração gpt-6-astra / low, a mesma identidade de coleção e os mesmos hashes do CLI e do catálogo. O protocolo mantém revision=revisao-2; o manifesto informa executor_revision=revisao-3. Essa diferença é metadado intencional e não mudança de modelo ou desenho.

resolved_model é nulo. Logo, é possível confirmar a solicitação/configuração e a consistência dos identificadores disponíveis, mas não um snapshot fixo dos pesos ou roteamento interno. Limites de requisições/retries do serviço permanecem desconhecidos.

## Falha inválida e consumo

Tentativa: {invalid['id']}.
Em cli-4/events.jsonl, error e turn.failed informam explicitamente limite de uso atingido. cli-4/launch.json registra code=1, killed=false, sem erro de lançamento/event callback. A causa específica observável é **quota/limite de uso do serviço**, não falha da aplicação, erro de oráculo ou expiração do watchdog. Não se infere dessa mensagem o plano, o preço ou o saldo da conta.

O resultado preserva três usos conhecidos: 14.407 tokens de entrada, 117 de saída, zero em cache; quatro invocações solicitadas, três ações e consumo adicional desconhecido. A inválida não recebe desfecho experimental, mesmo que seus estados parciais possam ser reaplicados ao oráculo para diagnóstico.

Diferença de telemetria identificada: o resultado da inválida registra três turnos iniciados/observados, enquanto o JSONL contém **quatro turn.started e três turn.completed**. O fallback da chamada falha não preservou a contagem do turno iniciado. resultados.csv mantém observed_turns_recorded e observed_turns_from_events separados; não houve correção do original. A discrepância não muda os tokens conhecidos ou as quatro invocações CLI.

Em {redacted} eventos de conclusão, os contadores tokenizados no JSONL foram redigidos pelo sanitizador original. Os totais foram verificados nas decisões/transport-result com uso e raw_usage preservados, e confrontados com result.json; não se alegou recuperação de números ausentes do JSONL. Não é possível medir o uso faltante da quarta invocação com os arquivos disponíveis.

## Ordem, tempo e pausas

Os seis blocos observados correspondem a bug×repetição. A primeira passagem em cada célula segue a posição randomizada congelada; a reposição da inválida ocorre na mesma posição, antes da célula seguinte. Não há sobreposição temporal estimada entre tentativas. 5642 foi coletado antes de 5559, sem randomização entre bugs.

tabelas/blocos.csv e intervalos_tentativas.csv apresentam UTC e horários locais UTC−03, pausas entre blocos e a pausa por quota dentro do último bloco. Os inícios usam timestamps dos IDs, e os fins somam total_wall_ms; essa derivação depende do relógio/instrumentação originais.

Tempo até reprodução é conferido no primeiro checkpoint completo e não equivale à duração total. Nas 36 completas, a diferença entre duração após READY e tempo até reprodução tem média {st.mean(lat)/1000:.3f} s e mediana {st.median(lat)/1000:.3f} s: há decisões/encerramento após atingir o oráculo. As 12 parciais mantêm tempo de reprodução completo ausente. Não foram imputados zeros.

## Integridade e limites de proveniência

Manifesto congelado local: {a['integrity']['manifest_sha256']}.
Foram conferidas **{a['integrity']['local_verified']} entradas locais** do manifesto, sem divergências, além de seu sidecar. **{a['integrity']['external_not_read']} entradas externas** não foram lidas: a instrução restringe os dados à revisão 3. Não se afirma validação atual de binários instalados, revisão 2, piloto original ou dependências externas.

As tentativas foram produzidas após o congelamento e não têm seus hashes individuais ancorados naquele manifesto. integridade-originais-antes.json registra SHA-256/tamanho de todos os 5.352 arquivos existentes da revisão 3 no início da consolidação. A conferência final repete a leitura de hashes e atesta que a consolidação não alterou esse estado. Isso não prova retrospectivamente que nenhum arquivo de coleta foi alterado antes desta auditoria e não substitui uma assinatura ou testemunho externo.

O novo manifesto da consolidação e o manifesto do ZIP sanitizado cobrem os artefatos efetivamente entregues, com sidecars para evitar autorreferência. O manifesto congelado original continua disponível como proveniência; seus hashes não devem ser aplicados a cópias redigidas como se fossem originais.

## Controles executados sobre os dados

{checks}

Zero divergências nesses controles de consistência. O termo “aprovado” aqui se refere a leitura/recomputação dos artefatos existentes; não houve novos testes experimentais ou inferência.

## Limitações interpretativas

As classes completas/parciais são as definidas pelo oráculo existente. No upload, a mesma mensagem de erro pode ser parcial se faltar rascunho prévio preservado; na busca, a confirmação maiúscula é necessária para completa. Logo, efeitos sobre classificação podem refletir cumprimento da trajetória, não apenas descoberta de um defeito. Reaplicar o mesmo oráculo verifica reprodutibilidade de classificação, não a validade externa absoluta da definição.

A amostra permanece dois bugs da mesma SPA, três repetições por configuração, dependência temporal/quota possível, seleção de bugs e ausência de backend imutável observável. Não se apresentam significância estatística, causalidade ou conclusões generalizáveis.
"""
(O/'AUDITORIA_FINAL_PILOTO_AMPLIADO.md').write_text(audit,encoding='utf-8')
p=O/'RESULTADOS_PILOTO_AMPLIADO.md';text=p.read_text(encoding='utf-8')
note="""## Leitura dos contrastes e das trajetórias

A apresenta contraste de +50 pp nos dois bugs. B tem direções opostas: −50 pp no upload e +50 pp na busca. AB também se inverte (+50 e −50 pp). A média com peso igual cancela B e AB, ocultando essa heterogeneidade; por isso os resultados por bug são indispensáveis. C e as interações que a incluem têm contraste zero neste desfecho, o que não demonstra irrelevância geral.

No upload, as seis parciais são C2 e C6 (rede disponível, ações ausentes): upload e clique, sem preenchimento prévio de rascunho; todas as completas incluem fill antes do upload. Na busca, as seis parciais são C0 e C3 (sem ações nem rede): somente busca minúscula; as completas incluem a sequência de confirmação maiúscula. A diferença observada é compatível com informação de referência orientando trajetórias, mas não prova isoladamente esse mecanismo.

Os desfechos de cada configuração se repetiram nas três repetições; por isso a variabilidade entre os contrastes desses três blocos é zero para a resposta binária. Isso não implica incerteza populacional zero. Tempos e consumos continuam variando.

"""
if '## Leitura dos contrastes' not in text:text=text.replace('## Trajetórias e eficiência',note+'## Trajetórias e eficiência')
p.write_text(text,encoding='utf-8')
(O/'README.md').write_text("""# Consolidacao final — revisao 3
Fonte exclusiva: arquivos existentes em piloto-ampliado/revisoes/revisao-3.
Os scripts desta pasta fazem apenas leitura/recomputacao; nao executam o experimento.
- RESULTADOS_PILOTO_AMPLIADO.md: resultados e analise exploratoria.
- AUDITORIA_FINAL_PILOTO_AMPLIADO.md: verificacoes, falha invalida, limites de proveniencia.
- resultados.csv: 49 tentativas, com valida separada de invalida; campos ausentes ficam vazios.
- resumo.json: estatisticas e efeitos. Tempos em ms; taxas em [0,1]; efeito_display de complete em pp.
- tabelas/: contagens, estatisticas completas, trajetorias, efeitos e intervalos.
- graficos/: SVG vetoriais estaticos, sem bibliotecas instaladas.
- auditar.mjs e consolidar.py: fontes do processamento; importar o oraculo nao chama o modelo.
- integridade-originais-antes.json e integridade-preservacao-final.json: estado e preservacao dos originais.
- MANIFESTO_CONSOLIDACAO.json e sidecar: hashes dos artefatos locais.

A invalidada por quota nao integra as taxas das 48 celulas. Seu consumo conhecido e a parcela desconhecida sao separados. Cache e subconjunto de entrada. Desvio padrao e amostral, ausente se n<2. Tempo ate reproducao completa so existe nas completas.
""",encoding='utf-8')
print(json.dumps({'audit_written':True,'checks':sum(v['passed'] for v in a['checks'].values()),'failures':len(a['findings']),'usage_events_redacted':redacted,'thread_claims':a['thread_claims']}))

