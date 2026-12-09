# Licenciamento e impedimentos

Inspeção de 09/12/2026. Não foi encontrada licença autoral explícita do código, dados e documentação do PCC no ZIP final. Não se atribuiu MIT, Apache ou Creative Commons em nome do titular. **A escolha de licença pelo titular permanece pendente para conceder reutilização como projeto aberto.** Disponibilidade pública por si só não concede todos os direitos de reutilização. A decisão também deve abranger dados e imagens; nenhuma autorização institucional ou de coautores ausente foi presumida.

| Componente | Evidência de licença | Situação nesta distribuição |
| --- | --- | --- |
| Memos, commits affected/fixed | LICENSE MIT idêntico nos dois snapshots locais, copyright 2025 Memos | Fontes/builds não incluídos; aviso integral preservado em `LICENSES/Memos-MIT.txt`, inclusive para trechos visuais/mensagens da aplicação |
| Playwright declarado 1.65.1 | LICENSE/NOTICE da instalação local, conferida a versão em package.json; projeto oficial usa Apache-2.0 | Biblioteca e transitivas não incluídas; avisos locais preservados em `LICENSES/` |
| Chromium | Múltiplas licenças por componente | Navegador não incluído; adquirir por canal oficial e conservar os avisos da distribuição obtida |
| Node.js, Python, Go e pnpm | Runtimes/toolchains externos; licenças próprias e avisos de componentes | Não incluídos; nenhum inventário completo de dependências desses produtos é alegado |
| CLI/cliente usado na coleta | Projeto público Codex usa Apache-2.0; isso não autentica a licença do build/da extensão histórica | Binário, extensão e autenticação não incluídos; consultar termos do canal adquirido |
| Catálogo do cliente e templates internos | Permissão específica de redistribuição não comprovada | `config/model-catalog.json` excluído; só hashes e identificação científica preservados |
| Relatos de issues e saídas do serviço | Links de proveniência, relatos experimentais e saídas históricas | Não foi copiado o corpo integral dos issues; termos específicos do serviço/conta e titularidade das saídas não são comprovados pelos arquivos |

Os fontes experimentais importam bibliotecas padrão e Playwright; não foi encontrado vendoring de pacotes instalados na distribuição final. Os avisos existentes no código e nas evidências foram preservados. A licença MIT do Memos não é atribuída automaticamente ao PCC ou a terceiros. A exclusão de componentes externos evita presumir permissão de redistribuir seus binários e dependências.

Os textos LICENSE locais foram preservados integralmente e seus hashes constam no manifesto público. A comparação com fontes web oficiais confirmou Apache-2.0 para os projetos Playwright e Codex, sem certificar os builds históricos. Não foi possível confirmar pela web os URLs dos commits Memos nesta sessão; a verificação desses snapshots é local. Veja fontes e limites em `THIRD_PARTY_NOTICES.md` e como obter componentes em `DEPENDENCIAS_PUBLICAS.md`.

Pendências para publicação: decisão do titular sobre licença/autoria do material próprio e confirmação de eventuais condições institucionais/contratuais não presentes no pacote. Nenhum achado técnico nesta verificação substitui essas autorizações. A obtenção de builds históricos é um impedimento à reexecução exata da coleta, não à auditoria offline.
