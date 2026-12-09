# Resultados finais do piloto ampliado ? pacote sanitizado

Fonte experimental exclusiva: revisao 3. Foram incluidas as evidencias das 49 tentativas,
com 48 validas (36 completas, 12 parciais) e uma invalida por limite de uso do CLI.
Os relatorios e tabelas estao em consolidacao/. Nenhuma nova tentativa ou inferencia foi
realizada para a consolidacao ou para este ZIP.

## Organizacao
- scripts/, config/, fixtures/, tests/: codigo e protocolo existentes.
- runs/: job, prompts, decisoes, journals, estados, capturas e resultados das 49 tentativas.
- evidence/: validacoes de infraestrutura ja existentes, inclusive a chamada real historica.
- frozen/: manifesto cientifico original da revisao 3, 16 pacotes e agenda de 48 celulas.
- consolidacao/: RESULTADOS_PILOTO_AMPLIADO.md, AUDITORIA_FINAL_PILOTO_AMPLIADO.md,
  resultados.csv, resumo.json, tabelas, graficos SVG, scripts e manifestos da analise.
- SANITIZACAO.json e ARQUIVOS_EXCLUIDOS.md: exclusoes e redacoes na copia.
- package.json: dependencia Playwright declarada; nenhum lock proprio foi inventado.

## Integridade
frozen/manifest.json e seu sidecar permanecem byte a byte originais. Referenciam arquivos
externos/excluidos e originais diferentes de copias redigidas: sao proveniencia, nao uma
alegacao de que prepare.mjs --verify funcionara neste ZIP. Os 16 pacotes e a agenda nao
foram alterados. O manifesto original da consolidacao cobre os arquivos locais anteriores
a sanitizacao; copias redigidas podem ter hashes diferentes.
MANIFESTO_ZIP_SANITIZADO.json e o manifesto autoritativo para os bytes compartilhados:
cobre todos os membros exceto ele mesmo e seu proprio sidecar.
Os manifestos nao sao assinaturas independentes nem prova retroativa de integridade dos runs.

## Privacidade e uso
Foram excluidos caches, perfis, bancos Memos e estado SQLite interno do CLI, dependencias
instaladas, executaveis e material de autenticacao. Caminhos pessoais, senha operacional
da fixture, identidade da maquina e identificadores de sessao/processo foram redigidos ou
pseudonimizados, inclusive nomes de arquivos de threads. Os aliases preservam correspondencia.
Os literais artificiais JWT/email em tests/infrastructure.test.mjs sao fixtures nao funcionais
para testar sanitizacao; nao sao segredos reais. Dados das notas sao sinteticos do experimento.
Capturas PNG mantidas possuem somente chunks de imagem/metadados graficos aprovados.

Auditoria estatica: nao executar run.mjs --execute, cli-smoke.mjs ou reabrir ambientes.
O ZIP nao e uma instalacao pronta para coleta; binarios e autenticacao nao acompanham.
A ausencia de snapshot de backend, consumo desconhecido da chamada invalidada e demais
limites estao descritos nos relatorios. Para verificar apenas os hashes do pacote:
python verificar_zip_sanitizado.py
