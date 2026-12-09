# Exclusões da distribuição pública

Fonte: PCC-Piloto-Ampliado-Resultados-Finais.zip, raiz `revisao-3/`.

## Herdadas do pacote consolidado

O ZIP já exclui 2.056 arquivos de bancos e estado local CLI/Memos; a lista nominal e os motivos permanecem em [ARQUIVOS_EXCLUIDOS.md](ARQUIVOS_EXCLUIDOS.md) e [SANITIZACAO.json](SANITIZACAO.json). Dependências instaladas, executáveis, perfis, caches e autenticação não integram a distribuição recebida. Não se afirma que esses componentes estavam todos entre os 2.056 arquivos listados.

## Adicional nesta preparação

- `config/model-catalog.json`: excluído da cópia pública. Contém templates extensos de instruções internas do cliente; a permissão específica para redistribuir esse conteúdo não está comprovada. Não é necessário para auditoria offline. O hash histórico permanece nos registros de proveniência. Obtenha eventual catálogo por instalação autorizada do cliente, sujeito às condições do fornecedor; não se promete obter a mesma revisão.

Nenhum arquivo de `runs/`, `evidence/`, `frozen/`, `fixtures/`, `scripts/`, `tests/` ou dos resultados consolidados foi excluído ou redigido nesta preparação. O README raiz foi substituído por apresentação pública; o anterior foi preservado em `publicacao/README_ORIGEM.md`. A lista nominal de todos os membros de origem, seus hashes e destinos está em `publicacao/PROVENIENCIA_DISTRIBUICAO.json`.

Arquivos temporários de testes `.cache/tests/` não são evidências experimentais e não compõem a distribuição. Não foi incluído histórico Git local ou qualquer configuração de remoto.
