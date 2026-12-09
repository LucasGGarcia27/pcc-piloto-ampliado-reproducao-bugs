# Sanitização e integridade pública

Preparação: 09/12/2026. Nenhuma nova tentativa, inferência, inicialização do Memos ou navegador. O ZIP de origem e a revisão 3 foram acessados somente para leitura.

A fonte já sanitizou 1.026 arquivos e excluiu 2.056 arquivos segundo seu manifesto. As transformações herdadas incluem caminhos pessoais, senha operacional da fixture, identidade da máquina e pseudônimos de threads/processos. Esses números pertencem à etapa anterior; não são alterações adicionais desta preparação. `SANITIZACAO.json` preserva seu registro.

Nesta etapa foi excluído apenas o catálogo descrito em `ARQUIVOS_EXCLUIDOS_PUBLICACAO.md`. Não houve redação adicional de evidências, código, protocolo, pacotes, agenda ou dados consolidados. O README foi substituído e o anterior preservado. Foram acrescentados documentação de distribuição, avisos legais, verificações offline, relatórios e manifesto público. A proveniência registra individualmente hashes de origem e destino, inclusive arquivos mantidos byte a byte.

## Escopo da verificação de publicação

O verificador percorre todos os arquivos distribuídos, sem limite de tamanho por arquivo, incluindo logs, JSON e linhas JSONL. Procura caminhos de perfis pessoais Windows/Linux/macOS, e-mails, padrões formatados de CPF/CNPJ e telefone, tokens com prefixos conhecidos, JWT, cabeçalhos Bearer, chaves privadas e atribuições literais de segredos. Valores de chaves sensíveis em estruturas JSON também são inspecionados recursivamente, preservando contadores de tokens científicos. Verifica a ausência de bancos, executáveis e arquivos compactados não auditados. PNGs têm assinatura, chunks e CRC conferidos; metadados textuais não são permitidos. SVGs são verificados contra conteúdo ativo e referências externas. Os achados são registrados sem copiar valores candidatos.

Fixtures sintéticas `test@example.org` e `Bearer abc` aparecem exclusivamente no teste original de sanitização; não são contas ou credenciais reais. Placeholders `[REDACTED]`, `[USER_HOME]`, aliases de sessão e referências a variáveis são esperados. Endereços loopback, notas sintéticas e identificadores experimentais não são dados pessoais. Os relatórios distinguem candidatos e exceções conhecidas, em vez de apagar termos como `tokens` que representam métricas.

Detecção por padrões e inspeção de imagens não provam ausência absoluta de informação sensível ou esteganografia. Não se executa OCR como parte do verificador. A inspeção visual documentada é amostral. Uma nova revisão é necessária se qualquer arquivo for alterado antes de publicação.

## Manifestos

`MANIFESTO_DISTRIBUICAO_PUBLICA.json` cobre cada arquivo público, com tamanho e SHA-256, exceto ele mesmo e seu sidecar. `.git/`, `.cache/`, `node_modules/` e `__pycache__/` são apenas diretórios locais não distribuídos. A verificação rejeita outros arquivos adicionais, faltantes ou alterados.

O manifesto do ZIP permanece intacto como proveniência, mas seu verificador histórico passa a divergir devido à exclusão documentada e aos acréscimos desta distribuição. Use `python publicacao/verificar_publicacao.py`. O manifesto científico congelado referencia arquivos externos e bytes anteriores à sanitização. Não foi recalculado nem apresentado como se cobrisse as evidências públicas.

Manifestos e sidecars não são assinaturas independentes nem ancoragem retroativa das tentativas. O SHA-256 do ZIP foi confrontado com seu sidecar antes e depois da preparação; a identidade dos arquivos distribuídos preservados foi conferida diretamente com seus membros.
