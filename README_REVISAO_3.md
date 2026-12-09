# Revisao 3 do executor ? protocolo da revisao 2 preservado

Unica alteracao funcional: scripts/run.mjs aceita --repetition 1, 2 ou 3.
Sem a opcao, seleciona as 24 celulas do bug como antes. Com a opcao, seleciona
as oito configuracoes da repeticao na ordem original. Valores invalidos,
ausentes e repeticao duplicada sao rejeitados.

Protocolo, modelo gpt-6-astra, esforco low, 16 pacotes e agenda de 48 celulas
foram mantidos byte a byte. Os mecanismos de retomada e o trecho de execucao
nao mudaram. Artefatos de retomada existentes, se houver, sao copiados.

Esta e uma revisao de implementacao, nao um novo protocolo nem nova amostra:
o manifesto conserva revision=revisao-2 e informa executor_revision=revisao-3.
O relatorio e as evidencias copiados continuam sendo os registros historicos
da revisao 2. A nova validacao do filtro esta em evidence/repetition-dry-run.json.
A revisao 2 e seu manifesto foram preservados.

Na pasta revisao-3:
node scripts/run.mjs --case memos-5642 --repetition 1 --dry-run
node scripts/run.mjs --case memos-5642 --repetition 1 --execute

O segundo comando e apenas documentado; nao foi executado nesta alteracao.
As primeiras oito celulas sao selecionadas da agenda existente; nenhuma
reordenacao ou nova aleatorizacao e feita.
