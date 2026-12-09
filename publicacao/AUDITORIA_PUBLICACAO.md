# Auditoria da distribuição pública — 09/12/2026

Fonte: ZIP final da revisão 3, conferido contra seu sidecar SHA-256. O verificador histórico aprovou os 3.326 arquivos cobertos pelo manifesto de origem antes das mudanças públicas. A proveniência nominal compara cada membro do ZIP com o destino, preserva o README anterior e registra a exclusão do catálogo.

Todos os arquivos de runs, evidence, frozen, fixtures, scripts, tests e consolidação permanecem byte a byte iguais aos membros sanitizados do ZIP. Isso não significa igualdade com as evidências privadas anteriores à sanitização herdada. Nenhum arquivo da revisão 3 ou do piloto original foi escrito.

A verificação pública confere a integridade e cobertura do manifesto, a proveniência dos bytes preservados, 16 pacotes, agenda de 48 células, 49 tentativas, uma válida por célula, CSV versus resultados individuais, consumo conhecido, 48 desfechos válidos e 171 checkpoints reaplicados ao oráculo original. A inválida continua separada, com classificação experimental ausente.

Passaram os 56 testes originais, sem falhas, cancelamentos ou skips. Os testes usam fixtures e stub offline; somente um processo Node auxiliar verifica UTF-8. Não houve nova coleta, inferência, inicialização de navegador ou Memos. Comandos, versões e contagens em VERIFICACOES.json.

A varredura inclui todos os textos, logs, JSON e JSONL, candidatos a segredos, caminhos de perfis pessoais e valores estruturados sensíveis. As únicas exceções são os literais artificiais dos testes de sanitização e suas referências documentais; os valores candidatos não são copiados aos relatórios. Todos os 196 PNGs têm CRC/chunks verificados e nenhum metadado textual permitido; cinco capturas foram inspecionadas visualmente, abrangendo os dois bugs. Os três SVGs não apresentaram conteúdo ativo ou referências externas. Não se alega OCR completo, ausência de esteganografia ou garantia absoluta contra dados sensíveis.

RESULTADO_VERIFICACAO.json é a fotografia da verificação anterior à inclusão do próprio relatório e do manifesto. O comando público deve ser executado após o fechamento e inclui esses arquivos na varredura. O manifesto cobre todos os bytes finais exceto ele mesmo e seu sidecar; .git e caches locais não são distribuição.

Licenças MIT do Memos e LICENSE/NOTICE do Playwright local foram preservados; os componentes completos não são redistribuídos. O catálogo de instruções foi excluído por permissão não comprovada. LICENCIAMENTO.md registra pendências autorais/institucionais e a impossibilidade de certificar termos do build histórico do cliente. Não foi atribuída licença nova ao PCC. Nenhum remoto, commit, push ou publicação foi efetuado na preparação.
