# Contrato da revisão

Baseline: `origin/staging` atualizado, com overlay identificado das alterações locais do lote19. Isolar em worktree próprio. Registrar SHA, hashes e proveniência de arquivos; nenhum reset/clean no workspace compartilhado.

Guias: CLAUDE raiz e dos pacotes; `docs/familias-e-escolas/LEIA-PRIMEIRO.md`; contratos dos lotes11 e14–19; `PLANO.md`, `CONTROLE.md`, regras e código real. Revisores leem os arquivos centrais completos e dependências antes de apontar achado. Não inferir prontidão por check verde ou código presente.

Correção exige causa raiz, reprodução antes e depois, autorização real nos caminhos de leitura/escrita/arquivo, operações idempotentes para dinheiro/matrícula, dados privados protegidos e banco real quando o bug é SQL. Não usar preloads que falsifiquem exports ausentes, casts para silenciar erro ou mock do comportamento que se quer provar.

Testes locais focados e leves, um processo por vez. Suítes integrais, typecheck, build/E2E e lint global seguem a restrição de memória do projeto e CI; não executar pesado em paralelo nesta máquina. PostgreSQL descartável se disponível; skip não prova SQL. Sem mensagem externa ou cobrança real. Produção fora do escopo.

Revisão delegada conforme skill cy-review-round: identidade/instituições; comércio/fiscal; aprendizagem/comunidades. Principal valida achados, integra correções e cobre UI/Gateway/infra. Revisores não editam arquivos compartilhados sem divisão explícita.
