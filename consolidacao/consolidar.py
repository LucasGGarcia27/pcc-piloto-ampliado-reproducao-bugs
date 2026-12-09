import pathlib,json,csv,statistics as st,math,itertools,collections,datetime,html
O=pathlib.Path(__file__).resolve().parent;R=O.parent/'revisoes/revisao-3'
J=lambda p:json.loads(p.read_text(encoding='utf-8-sig'))
A=J(O/'auditoria-recalculada.json');P=J(R/'config/protocol.json');assert not A['findings']
for d in ['tabelas','graficos']:(O/d).mkdir(exist_ok=True)
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')
def csvfile(p,rows):
 with p.open('w',newline='',encoding='utf-8-sig') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
def stats(vals):
 v=list(vals);x=[float(a) for a in v if a is not None]
 return dict(n=len(x),missing=len(v)-len(x),mean=st.mean(x) if x else None,median=st.median(x) if x else None,sd_sample=st.stdev(x) if len(x)>1 else None,min=min(x) if x else None,max=max(x) if x else None,sum=sum(x) if x else None)
rows=[]
for a in A['results']:
 r=a['result'];tok=r.get('tokens',{})
 x={k:r.get(k) for k in ['attempt_id','cell_id','configuration','repetition','position','valid','model_requested','reasoning_effort','resolved_model','time_to_oracle_ms','duration_ms','total_wall_ms','setup_ms','actions_attempted','cli_invocations','decision_calls','model_calls','unmeasured_consumption','provider_request_count_unknown','termination']}
 x.update(bug=r['case_id'],classification=a['recomputed']['classification'] if r['valid'] else None,classification_recorded=r['classification'],oracle_recalculated_even_if_invalid=a['recomputed']['classification'],oracle_ambiguous=a['recomputed']['ambiguous'],start_utc=a['start_utc'],ready_utc=a['ready_utc'],input_tokens=tok.get('input'),output_tokens=tok.get('output'),cached_input_tokens=tok.get('cached_input'),observed_turns_recorded=r['observed_model_turns'],observed_turns_from_events=a['observed_turns_from_events'],completed_turns_from_events=a['completed_turns_from_events'],known_cli_usage_records=sum(d['usage'] is not None for d in a['decisions']),unknown_cli_usage_records=sum(d['usage'] is None for d in a['decisions']),failed_actions=sum(t['executed'] is False for t in a['actions']))
 x['reported_total_tokens']=x['input_tokens']+x['output_tokens'] if x['input_tokens'] is not None and x['output_tokens'] is not None else None
 x['cli_duration_sum_ms']=sum(d['cli_duration_ms'] for d in a['decisions'] if d.get('cli_duration_ms') is not None)
 rows.append(x)
valid=[x for x in rows if x['valid']];invalid=[x for x in rows if not x['valid']];assert len(valid)==48 and len(invalid)==1
csvfile(O/'resultados.csv',rows);csvfile(O/'tabelas/tentativa_invalida.csv',invalid)
metrics=['time_to_oracle_ms','duration_ms','total_wall_ms','setup_ms','actions_attempted','cli_invocations','decision_calls','input_tokens','output_tokens','cached_input_tokens','reported_total_tokens','cli_duration_sum_ms']
groups=[]
for keys in [(),('bug',),('configuration',),('repetition',),('bug','configuration'),('bug','repetition'),('configuration','repetition'),('bug','configuration','repetition')]:
 buckets=collections.defaultdict(list)
 for x in valid:buckets[tuple(x[k] for k in keys)].append(x)
 for vals,g in sorted(buckets.items()):
  cc=collections.Counter(x['classification'] for x in g)
  groups.append(dict(scope='+'.join(keys) or 'total',**dict(zip(keys,vals)),n=len(g),complete=cc['complete'],partial=cc['partial'],unsuccessful=cc['unsuccessful'],complete_rate=cc['complete']/len(g),symptom_rate=(cc['complete']+cc['partial'])/len(g),metrics={m:stats(x[m] for x in g) for m in metrics}))
flat=[];long=[]
for g in groups:
 base={k:g.get(k) for k in ['scope','bug','configuration','repetition','n','complete','partial','unsuccessful','complete_rate','symptom_rate']}
 flat.append({**base,**{m+'_mean':v['mean'] for m,v in g['metrics'].items()}})
 for m,v in g['metrics'].items():long.append({**{k:g.get(k) for k in ['scope','bug','configuration','repetition']},'metric':m,**v})
csvfile(O/'tabelas/resumo_grupos.csv',flat);csvfile(O/'tabelas/estatisticas_metricas.csv',long)
effects=[]
for bug in sorted(set(x['bug'] for x in valid)):
 for term in ['A','B','C','AB','AC','BC','ABC']:
  for metric in ['complete','duration_ms','total_wall_ms','actions_attempted','cli_invocations','input_tokens','output_tokens','cached_input_tokens','reported_total_tokens']:
   block=[]
   for rep in [1,2,3]:
    rr=[x for x in valid if x['bug']==bug and x['repetition']==rep];assert len(rr)==8
    val=lambda x:float(x['classification']=='complete') if metric=='complete' else x[metric]
    sign=lambda x:math.prod(1 if c in P['configurations'][x['configuration']] else -1 for c in term)
    block.append(sum(sign(x)*val(x) for x in rr)/4)
   effects.append(dict(scope=bug,term=term,metric=metric,effect=st.mean(block),unit='percentage_points' if metric=='complete' else 'ms' if metric.endswith('_ms') else 'count',effect_display=100*st.mean(block) if metric=='complete' else st.mean(block),sd_between_repetitions=st.stdev(block),repetition_1=block[0],repetition_2=block[1],repetition_3=block[2]))
for term,metric in sorted(set((e['term'],e['metric']) for e in effects)):
 ee=[e for e in effects if e['term']==term and e['metric']==metric and e['scope']!='equal_bug_weight'];assert len(ee)==2
 effects.append(dict(scope='equal_bug_weight',term=term,metric=metric,effect=st.mean(e['effect'] for e in ee),unit=ee[0]['unit'],effect_display=st.mean(e['effect_display'] for e in ee),sd_between_repetitions=None,repetition_1=None,repetition_2=None,repetition_3=None))
csvfile(O/'tabelas/efeitos_fatoriais.csv',effects)
def pearson(x,y):
 if len(x)<2:return None
 mx=st.mean(x);my=st.mean(y);den=sum((a-mx)**2 for a in x)*sum((b-my)**2 for b in y)
 return sum((a-mx)*(b-my) for a,b in zip(x,y))/math.sqrt(den) if den else None
def ranks(x):
 s=sorted(enumerate(x),key=lambda a:a[1]);out=[0]*len(x);i=0
 while i<len(s):
  j=i+1
  while j<len(s) and s[j][1]==s[i][1]:j+=1
  for k in range(i,j):out[s[k][0]]=(i+j-1)/2+1
  i=j
 return out
corr=[]
for scope,g in [('total',valid)]+[(b,[x for x in valid if x['bug']==b]) for b in sorted(set(x['bug'] for x in valid))]:
 for m,n in [('complete','duration_ms'),('complete','reported_total_tokens'),('complete','actions_attempted'),('duration_ms','reported_total_tokens'),('actions_attempted','reported_total_tokens'),('time_to_oracle_ms','reported_total_tokens')]:
  pairs=[(float(x['classification']=='complete') if m=='complete' else x[m],x[n]) for x in g if (m=='complete' or x[m] is not None) and x[n] is not None];xx=[p[0] for p in pairs];yy=[p[1] for p in pairs]
  corr.append(dict(scope=scope,x=m,y=n,n=len(pairs),pearson=pearson(xx,yy),spearman=pearson(ranks(xx),ranks(yy))))
csvfile(O/'tabelas/correlacoes_descritivas.csv',corr)
trajectory=[]
for a in A['results']:
 r=a['result'];signature=' > '.join(x['type'] for x in a['actions'])
 details=' > '.join(x['type']+('('+x['value'][:50].replace('\n',' ')+')' if x.get('value') else '')+(' [falhou]' if x['executed'] is False else '') for x in a['actions'])
 trajectory.append(dict(attempt_id=a['id'],bug=r['case_id'],configuration=r['configuration'],repetition=r['repetition'],valid=r['valid'],classification=r['classification'],signature=signature,details=details,finish_reason=next((d['decision']['reason'] for d in reversed(a['decisions']) if d.get('decision') and d['decision']['type']=='finish'),None)))
csvfile(O/'tabelas/trajetorias.csv',trajectory)
patterns=[]
for bug,cl in itertools.product(sorted(set(x['bug'] for x in valid)),['complete','partial']):
 aa=[a for a in A['results'] if a['result']['valid'] and a['result']['case_id']==bug and a['result']['classification']==cl];rr=[x for x in valid if x['bug']==bug and x['classification']==cl]
 patterns.append(dict(bug=bug,classification=cl,n=len(aa),patterns=dict(collections.Counter(' > '.join(x['type'] for x in a['actions']) for a in aa)),metrics={m:stats(x[m] for x in rr) for m in metrics},failed_actions=sum(x['failed_actions'] for x in rr)))
local=lambda s:datetime.datetime.fromisoformat(s.replace('Z','+00:00')).astimezone(datetime.timezone(datetime.timedelta(hours=-3))).isoformat()
blocks=[dict(bug=b['case_id'],repetition=b['repetition'],start_utc=b['start_utc'],start_local=local(b['start_utc']),end_utc=b['end_utc'],end_local=local(b['end_utc']),gap_after_previous_ms=b['gap_after_previous_ms'],attempts=len(b['attempts'])) for b in A['blocks']]
csvfile(O/'tabelas/blocos.csv',blocks)
ordered=sorted(rows,key=lambda r:r['start_utc']);gaps=[]
for a,b in zip(ordered,ordered[1:]):
 end=datetime.datetime.fromisoformat(a['start_utc'].replace('Z','+00:00'))+datetime.timedelta(milliseconds=a['total_wall_ms']);gap=(datetime.datetime.fromisoformat(b['start_utc'].replace('Z','+00:00'))-end).total_seconds()*1000
 gaps.append(dict(previous_attempt=a['attempt_id'],next_attempt=b['attempt_id'],gap_ms=round(gap),same_block=a['bug']==b['bug'] and a['repetition']==b['repetition']))
csvfile(O/'tabelas/intervalos_tentativas.csv',gaps)
invalid_a=next(a for a in A['results'] if not a['result']['valid'])
sumkeys=['cli_invocations','input_tokens','output_tokens','cached_input_tokens','actions_attempted','duration_ms','total_wall_ms']
summary=dict(source='piloto-ampliado/revisoes/revisao-3',date_local='2026-12-09',planned_cells=48,valid_attempts=48,invalid_attempts=1,groups=groups,factorial_effects=effects,correlations_descriptive_only=corr,trajectory_groups=patterns,blocks=blocks,invalid=invalid,invalid_cause=invalid_a['diagnostics'],known_consumption_all_49={m:sum(x[m] for x in rows if x[m] is not None) for m in sumkeys},known_consumption_valid_48={m:sum(x[m] for x in valid if x[m] is not None) for m in sumkeys},unmeasured_invocations=sum(x['unknown_cli_usage_records'] for x in rows),integrity=A['integrity'],audit_findings=A['findings'],missing_policy='Null remains missing; sample SD only with n>=2; reproduction time conditional on complete; cache included in input',factorial_definition='E_S=1/4 sum_over_8_configurations(sign_product*mean_outcome); aggregate=.5*effect_bug1+.5*effect_bug2; saturated coefficient=E_S/2',new_inference_calls=0)
dump(O/'resumo.json',summary)
def fmt(x,d=2):return '—' if x is None else f'{x:,.{d}f}'.replace(',','X').replace('.',',').replace('X','.')
def table(headers,lines):return '| '+' | '.join(headers)+' |\n| '+' | '.join(['---']*len(headers))+' |\n'+''.join('| '+' | '.join(str(c) for c in line)+' |\n' for line in lines)
def gf(scope,**keys):return next(g for g in groups if g['scope']==scope and all(g.get(k)==v for k,v in keys.items()))
def stattable(g):
 lines=[]
 for m,v in g['metrics'].items():
  vals=[v[k]/1000 if m.endswith('_ms') and v[k] is not None else v[k] for k in ['mean','median','sd_sample','min','max']]
  lines.append([m,v['n'],v['missing'],*[fmt(x) for x in vals]])
 return table(['Métrica (tempos em s)','n','Ausentes','Média','Mediana','DP','Mínimo','Máximo'],lines)
report=['# Resultados do piloto ampliado do PCC','','Consolidação de 09/12/2026, exclusivamente de dados existentes da revisão 3. Nenhuma nova tentativa ou inferência foi realizada. O executor é revisão 3; o protocolo mantém a identificação revisão 2.','','## Resultados observados','','As 48 células possuem exatamente uma tentativa válida cada. O recálculo pelos oráculos confirma **36 completas (75%), 12 parciais (25%) e zero não reproduzidas válidas**. Cada bug tem 18 completas e seis parciais em 24 tentativas. Qualquer sintoma (completo ou parcial) ocorreu em 100%; essa medida não equivale à reprodução completa. A inválida adicional é excluída dos denominadores.','',table(['Bug','Válidas','Completas','Parciais','Não reproduzidas','Completa (%)'],[[g.get('bug','Total'),g['n'],g['complete'],g['partial'],g['unsuccessful'],fmt(100*g['complete_rate'])] for g in groups if g['scope'] in ['bug','total']]),'## Configurações','',table(['Configuração','Categorias','5642 completas/3','5642 parciais/3','5559 completas/3','5559 parciais/3','Agregada completa (%)'],[[c,'+'.join(P['configurations'][c]) or 'Nenhuma',gf('bug+configuration',bug='memos-5642',configuration=c)['complete'],gf('bug+configuration',bug='memos-5642',configuration=c)['partial'],gf('bug+configuration',bug='memos-5559',configuration=c)['complete'],gf('bug+configuration',bug='memos-5559',configuration=c)['partial'],fmt(100*gf('configuration',configuration=c)['complete_rate'])] for c in P['configurations']]),'## Repetições','',table(['Bug','Repetição','Completas','Parciais','Completa (%)'],[[g['bug'],g['repetition'],g['complete'],g['partial'],fmt(100*g['complete_rate'])] for g in groups if g['scope']=='bug+repetition']),'## Métricas','','Tempo até reprodução é o primeiro checkpoint completo após READY; fica ausente nas 12 parciais. Não foi imputado zero, duração final ou limite. duration_ms mede READY ao encerramento; total_wall_ms inclui preparação e limpeza; setup_ms mede preparação. Aqui os tempos estão em **segundos**; CSV/JSON preservam milissegundos. DP é amostral e fica ausente com n<2.']
for bug in ['memos-5642','memos-5559','total']:report+=['','### '+bug,'',stattable(gf('total') if bug=='total' else gf('bug',bug=bug))]
report+=['','Todas as combinações bug×configuração×repetição e demais agrupamentos estão em tabelas/estatisticas_metricas.csv e tabelas/resumo_grupos.csv. Com uma observação, DP é ausente, não zero.','','## Consumo e tentativa inválida','',f"48 válidas: {summary['known_consumption_valid_48']['cli_invocations']} invocações CLI, {summary['known_consumption_valid_48']['input_tokens']} tokens de entrada, {summary['known_consumption_valid_48']['output_tokens']} de saída e {summary['known_consumption_valid_48']['cached_input_tokens']} em cache. Cache é subconjunto da entrada e não é somado novamente.",'',f"A inválida é {invalid[0]['attempt_id']} (5559, C4, r3). Na quarta invocação, o serviço retornou explicitamente 'You’ve hit your usage limit', seguido de turn.failed. O processo saiu com código 1, sem timeout. Preservados: {invalid[0]['input_tokens']} tokens de entrada e {invalid[0]['output_tokens']} de saída conhecidos das três invocações anteriores; quatro invocações solicitadas; {invalid[0]['actions_attempted']} ações; {fmt(invalid[0]['duration_ms']/1000)} s após READY; {fmt(invalid[0]['total_wall_ms']/1000)} s totais. A quarta invocação não tem uso mensurado e não é contabilizada como custo zero. Sua reposição válida foi mantida separadamente.",'',f"As 49 tentativas somam {summary['known_consumption_all_49']['cli_invocations']} invocações e consumo conhecido de {summary['known_consumption_all_49']['input_tokens']} tokens de entrada e {summary['known_consumption_all_49']['output_tokens']} de saída. O consumo total é parcialmente desconhecido; o número exato de requisições internas/retries e o custo monetário não são observáveis.",'','## Efeitos fatoriais exploratórios','','A: ações; B: rede; C: console/ciclo de vida. Para cada termo S, E(S)=¼Σ[produto dos sinais × média da resposta nas oito configurações], com presença=+1 e ausência=−1. A/B/C são diferenças entre médias com/sem a categoria; AB/AC/BC são metade da diferença de diferenças; ABC é um quarto da diferença tripla. O coeficiente da regressão saturada ±1 seria E/2. O agregado tem peso ½ por bug. A tabela usa resposta completa binária em pontos percentuais; os mesmos contrastes para duração, ações, CLI e tokens, por repetição, estão em tabelas/efeitos_fatoriais.csv.','',table(['Termo','5642 (pp)','5559 (pp)','Média dos bugs (pp)'],[[t,*[fmt(next(e['effect_display'] for e in effects if e['scope']==b and e['term']==t and e['metric']=='complete')) for b in ['memos-5642','memos-5559','equal_bug_weight']]] for t in ['A','B','C','AB','AC','BC','ABC']]),'','Não foram calculados p-valores, testes de significância ou intervalos inferenciais. Os contrastes são descrições deste conjunto, sem atribuição de causalidade ou generalização.','','## Trajetórias e eficiência','']
for z in patterns:
 report+=[f"**{z['bug']} / {z['classification']} (n={z['n']}):** "+'; '.join(f"{sig} ({n})" for sig,n in z['patterns'].items())+'.','',f"Médias: {fmt(z['metrics']['duration_ms']['mean']/1000)} s após READY; {fmt(z['metrics']['actions_attempted']['mean'])} ações; {fmt(z['metrics']['input_tokens']['mean'])} tokens de entrada; {fmt(z['metrics']['output_tokens']['mean'])} de saída. Ações malsucedidas: {z['failed_actions']}.",'']
report+=['A mensagem de erro sozinha não garante classificação completa. No upload, exige-se rascunho preservado, anexos privados vazios e correlação com a ação. Na busca, a falha minúscula sozinha é parcial; a confirmação completa também exige encontrar a mesma nota pela busca maiúscula. Os detalhes e os motivos de finish estão em tabelas/trajetorias.csv.','',table(['Escopo','Métricas','n','Pearson','Spearman'],[[c['scope'],c['x']+' × '+c['y'],c['n'],fmt(c['pearson'],3),fmt(c['spearman'],3)] for c in corr if c['x'] in ['complete','duration_ms']]),'','Correlações são descritivas: verificações adicionais podem aumentar tempo, ações e tokens; eficácia e custo compartilham a trajetória e a política de parada. Maior consumo não implica causar reprodução. Tempo até reprodução condiciona a análise às completas.','','## Ordem e intervalos','','Dentro de cada bloco bug×repetição, a ordem coincide com a agenda congelada; a inválida foi repetida na mesma posição antes das células seguintes. 5642 foi executado antes de 5559; não houve randomização entre bugs. As pausas são estimadas pelo início UTC do ID e total_wall_ms, não por relógio independente.','',table(['Bloco','Início local UTC−03','Fim local UTC−03','Pausa anterior (s)','Tentativas'],[[b['bug']+' r'+str(b['repetition']),b['start_local'],b['end_local'],fmt(b['gap_after_previous_ms']/1000) if b['gap_after_previous_ms'] is not None else '—',b['attempts']] for b in blocks]),'',f"Pausa entre o término estimado da inválida e a reposição: {fmt(next(g['gap_ms']/1000 for g in gaps if g['previous_attempt']==invalid[0]['attempt_id']))} s. Pausas e execução sequencial dos bugs podem acompanhar mudanças temporais de quota/serviço.",'','## Figuras e limitações','','Figuras vetoriais: graficos/reproducao_configuracoes.svg; graficos/efeitos_fatoriais.svg; graficos/tempo_tokens.svg. Dados subjacentes em CSV. Geradas estaticamente com biblioteca padrão, sem instalar dependências.','','A amostra contém dois bugs da mesma SPA e três repetições por configuração; a unidade é a tentativa, não a ação ou a decisão. Há seleção de falhas, relatos/pacotes fixos, possível dependência temporal do serviço, política de parada e um retry por quota. Não se mistura com TodoMVC. Não existe snapshot imutável do backend; gpt-6-astra/low são identificadores/configuração observáveis. Essas limitações impedem conclusões generalizáveis ou causais. Consulte AUDITORIA_FINAL_PILOTO_AMPLIADO.md.']
(O/'RESULTADOS_PILOTO_AMPLIADO.md').write_text('\n'.join(report)+'\n',encoding='utf-8')
def start(title):return ['<svg xmlns="http://www.w3.org/2000/svg" width="1050" height="640" viewBox="0 0 1050 640"><rect width="100%" height="100%" fill="white"/><g font-family="Arial,sans-serif" fill="#172b4d">',f'<text x="30" y="35" font-size="21">{html.escape(title)}</text>']
def text(s,x,y,t,z=12):s.append(f'<text x="{x}" y="{y}" font-size="{z}">{html.escape(str(t))}</text>')
def rect(s,x,y,w,h,c):s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/>')
def save(name,s):(O/'graficos'/name).write_text('\n'.join(s+['</g></svg>']),encoding='utf-8')
s=start('Reproducao por configuracao — n=3 por bug/configuracao')
for i,bug in enumerate(['memos-5642','memos-5559']):
 yy=100+i*235;text(s,30,yy-20,bug,16)
 for j,c in enumerate(P['configurations']):
  g=gf('bug+configuration',bug=bug,configuration=c);x=110+j*110;hc=g['complete_rate']*150;hp=g['partial']/g['n']*150;rect(s,x,yy+150-hc,55,hc,'#2369bd');rect(s,x,yy,55,hp,'#e3a52d');text(s,x,yy+174,c);text(s,x,yy+194,str(g['complete'])+'/3')
 text(s,35,yy+5,'100%');text(s,45,yy+150,'0%')
rect(s,130,570,18,18,'#2369bd');text(s,160,584,'Completa');rect(s,350,570,18,18,'#e3a52d');text(s,380,584,'Parcial');text(s,30,625,'Sem nao reproducoes validas. Invalida excluida; qualquer sintoma nao equivale a completa.')
save('reproducao_configuracoes.svg',s)
s=start('Efeitos sobre reproducao completa (pontos percentuais)')
for i,t in enumerate(['A','B','C','AB','AC','BC','ABC']):
 y=95+i*65;text(s,30,y+15,t,15);s.append(f'<line x1="490" x2="490" y1="{y-5}" y2="{y+43}" stroke="#888"/>')
 for j,b in enumerate(['memos-5642','memos-5559','equal_bug_weight']):
  v=next(e['effect_display'] for e in effects if e['scope']==b and e['term']==t and e['metric']=='complete');w=abs(v)*3;rect(s,490-w if v<0 else 490,y+j*15,w,12,['#2369bd','#e3a52d','#258455'][j]);text(s,835,y+j*15+11,b+': '+fmt(v),10)
text(s,30,600,'E=2 x coeficiente +/-1. AB=metade da diferenca de diferencas. Sem inferencia estatistica.')
save('efeitos_fatoriais.svg',s)
s=start('Duracao apos READY e tokens reportados — 48 validas');maxx=max(x['reported_total_tokens'] for x in valid)*1.08;maxy=max(x['duration_ms']/1000 for x in valid)*1.08
for k in range(6):
 xx=100+k*155;yy=510-k*85;s.append(f'<line x1="{xx}" x2="{xx}" y1="85" y2="510" stroke="#eee"/>');s.append(f'<line x1="100" x2="875" y1="{yy}" y2="{yy}" stroke="#eee"/>');text(s,xx-15,535,round(maxx*k/5));text(s,35,yy+4,fmt(maxy*k/5,0))
for x in valid:
 px=100+x['reported_total_tokens']/maxx*775;py=510-x['duration_ms']/1000/maxy*425;c='#2369bd' if x['classification']=='complete' else '#e3a52d'
 shape=f'<circle cx="{px}" cy="{py}" r="5" fill="{c}"/>' if x['bug']=='memos-5642' else f'<path d="M {px} {py-6} L {px-6} {py+5} L {px+6} {py+5} Z" fill="{c}"/>'
 s.append('<g><title>'+html.escape(x['cell_id'])+'</title>'+shape+'</g>')
text(s,180,575,'Tokens de entrada + saida (cache incluido na entrada)',14);text(s,30,70,'Duracao (s)',14);text(s,30,620,'Azul: completa; amarelo: parcial. Circulo: 5642; triangulo: 5559. Invalida excluida.')
save('tempo_tokens.svg',s)
print(json.dumps({'valid_totals':summary['known_consumption_valid_48'],'all_known':summary['known_consumption_all_49'],'effects_complete':[e for e in effects if e['metric']=='complete'],'patterns':[{k:v for k,v in z.items() if k!='metrics'} for z in patterns]},ensure_ascii=True))

