# Consolidacao final — revisao 3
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
