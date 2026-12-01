---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/access-rights-operations.repository.ts
severity: high
author: codex
provider_ref: independent-p103-integration-review
---

# Segurança, namespace, prazo e repetição da P1-03

Revisão de bb2 encontrou problemas além das dependências D1–D4.

- Emissão agora trava a fonte original e relê sua segurança; revogação encerra
  derivados existentes na mesma transação, ordem original→derivada. Fim natural
  anterior não contorna segurança. Outras fontes legítimas permanecem válidas.
- API manual permite escalada comercial→segurança com nova operação auditada.
  Ledger completo correlaciona ator/motivo/causa, preserva ambos os ACKs históricos
  e recusa mudança de comando no mesmo nonce ou downgrade de segurança.
- Diretório usa tipo+UUID para fontes, concessões e encerramentos, inclusive
  alocações familiares. Não mistura dados de duas fontes com o mesmo UUID.
- Cobertura confere o menor prazo Auth/licença após leitura e no fim do lote.
- Novo prazo manual é validado dentro da TX depois do replay histórico.

SQL real: RED2 namespace/replay, RED3 segurança, RED1 escalada; GREEN20/93
incluindo CHECKs. Unitários: RED3 prazo e RED1 prazo menor da licença; GREEN74/246.
Revisão independente detectou dois residuais (prazo da licença no lote e escalada
manual); corrigidos e revistos. Fixture antiga preserva ranking/Mural e verifica
404 da rota do jogo removida, sem recriar autorização por degrau.

0200 gerada por db:generate muda só dois CHECKs, quatro instruções; fecha UNKNOWN.
SQLnega{}, JSONnull, kind desconhecido e motivo SQLNULL. Resolve reviews036.
Revisão independente confirmou snapshot e prefixo anterior do journal intactos.
Evidências p103-*.log em D:/sistema-zero-review-fase1-20261129-evidencias.

P1-03 não aceita: sessão administrativa atual e integração D1–D4 ainda pendentes.
Banco local descartável não comprova implantação. Nenhuma operação em produção.
