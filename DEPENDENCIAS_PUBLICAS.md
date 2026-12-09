# Dependências e limites de execução

## Verificação offline

Python 3 (somente biblioteca padrão) e Node.js com `node:test`. Ambiente efetivamente utilizado e comandos constam em `publicacao/VERIFICACOES.json`. Não é necessário instalar Playwright ou autenticar o CLI para conferir os dados e executar os quatro arquivos de testes originais.

## Infraestrutura histórica para coleta futura

O arquivo `package.json` foi preservado (`private: true` evita publicação acidental no npm); declara Playwright **1.65.1**. Não existe lock próprio na revisão 3: não foi inventado um lock posterior como prova de resolução histórica. Node **v24.22.1** e Chromium **159.0.8154.6** são versões observadas nos registros, não garantia de disponibilidade atual.

Playwright: obtenha a versão declarada no [registro npm](https://www.npmjs.com/package/playwright) ou [projeto oficial](https://github.com/microsoft/playwright), conservando LICENSE e NOTICE da versão adquirida. `npm install --ignore-scripts` em uma cópia de trabalho resolve dependências, mas não comprova identidade da instalação de coleta. A instalação de Chromium é separada, via ferramenta oficial do Playwright. Nenhuma instalação foi feita nesta preparação.

Memos: [repositório oficial](https://github.com/usememos/memos), commits affected `874a4a71420f0beb6d8a4d7fe44dd57e78460979` e fixed `e1941e78435eab82871989446235f9dd5c6fe143`, conforme protocolo. Para obter fontes, use `git clone https://github.com/usememos/memos.git` em local separado e confira cada commit com `git checkout --detach <hash>`. Siga o processo de build e lockfiles do próprio commit; preserve licenças das dependências Go/web. Não são redistribuídos fontes completos, pacotes transitivos, builds ou bancos da aplicação.

O CLI histórico identificado em `config/cli.json` é **0.162.0-alpha.17.2**, SHA-256 `f5521b058ca08e249afd3b25b4681e81100181d92e73aa6b94bb8e75c2aa487b`. Obtenha clientes por canais oficiais autorizados, confira versão/hash e use sua própria autenticação; a licença Apache do projeto público não comprova os termos da extensão/binário específico. O executável, a extensão, credenciais e catálogo de instruções não são redistribuídos. Não há garantia de recuperação pública desse build nem de acesso ao mesmo modelo/backend.

`scripts/runtime.mjs` mantém referências relativas históricas a `../../../piloto-pcc` e `../..`; `browser.mjs` procura Playwright/cache no piloto original, e `memos.mjs` procura binários no diretório externo `bin/`. `config/cli.json` tem caminho anonimizado, e a senha da fixture está redigida. **A pasta independente não inicia coleta sem reconstrução deliberada em uma cópia separada**. Não aponte esses caminhos ao piloto preservado, não tente reexecutar `bootstrap.py` e não use `prepare --verify` como verificação pública. Nenhuma adaptação funcional foi implementada.

A montagem exata é limitada pela disponibilidade desses artefatos e das versões transitivas. Esta distribuição torna reproduzíveis as verificações offline dos resultados existentes; não promete repetição bit a bit do serviço de inferência.
