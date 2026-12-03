# Handoff — histórico de denúncias protegido

Unidade congelada para revisão Root, sem publicação nem aceite de fase. Manifesto: `.tmp/legacy-report-history-held-manifest.json` (22 arquivos, SHA256 `b0bf84e4fd40d61b69e2bbfaf70819d86215cbf5542f6020d3be00c0befbdc40`). Blobs em `.tmp/legacy-report-history-held-frozen/`. O manifesto anterior do intake permanece byte a byte SHA256 `3d6ddc38d7d22d67d9b679108a79600bdba99880acf16beb930218d84e2125b0`; esta unidade é camada posterior, inclusive nos arquivos compartilhados.

## Comportamento

A fila comum conserva os gates atuais de Staff/Admin e recusa listagem/resolução histórica com503 `HUB_LEGACY_REPORT_HISTORY_HELD`, antes de repositório ou replay. Não é lista vazia nem acesso Admin alternativo. Testes tornam leituras históricas proibidas no fake para provar que o gate ocorre antes delas. Evidência original não é alterada por resolver/descartar nessa rota.

`myModeration` deixa de consultar relatos. Retorna o mesmo `reportsState:protected_hold`/reports vazio com ou sem denúncia, sem desfechos/textos/notificações/contagens por perfil. Remoções próprias, motivos públicos, recursos e unseen dessas decisões permanecem. Study prova antes/depois iguais, decisão pública independente e aviso de recurso após seen. MemberShell recusa resposta antiga que contenha relato; não mostra botão por existência de denúncia. A aba Admin isola somente o erro tipado, sem contador ou falso vazio, e mantém aprovação/recursos. Outros erros continuam erros.

## Provas frescas

- RED oficial Hub0/3/7asserts em `.tmp/legacy-report-history-official-red.log`.
- Hub28/0/141asserts em `.tmp/legacy-report-history-hub-final.log`.
- Admin3/0/5asserts externos; fixture React3/21 internos, em `.tmp/legacy-report-history-admin-final.log`.
- Kids28/0/90asserts sem actwarning em `.tmp/legacy-report-history-kids-final.log`.
- BFF5/0/22asserts em `.tmp/legacy-report-history-bff-green.log` (inclui intake novo receipt-only).
- Biome17 arquivos,0erro em `.tmp/legacy-report-history-biome-final.log`.

Hub desta rodada usa HTTP Elysia real e dublês explícitos de autoridade/repositório em memória; não declarar Auth/SQL aceitos por essa prova. Intake protegido novo não foi alterado. A fixture Admin antiga esperava payload sem operationId, embora o escritor atual já o envie: assert atualizado exige UUIDv4 e preserva action/note exatos. Testes antigos que exigiam leitura/resolução comum agora provam hold e retenção, sem skip. Biome formatou os17TS/TSX alterados; não tocou workflows/DI/DDL.

## Próxima decisão Root

Plano e SQL de inventário SOMENTE LEITURA: `docs/superpowers/plans/2026-12-03-historico-denuncias-protegido-p1-14.md` e `2026-12-03-historico-denuncias-inventario.sql`. NÃO EXECUTADOS. Propõem coortes apta/revisão protegida/importada por recibo/retenção a decidir, qualificadas por proveniência e namespace, jamais UUID/audiência. Importador interno usa operador atual e denunciante histórico factual, chave `(sourceSystem,legacyReportId)`+digest; caso/evidência/recibo/exclusões iniciais atômicos no Helpdesk. Sem contato adulto comprovado não há e-mail ou denunciante fictício; revisão protegida requer modelo explícito antes de DDL. Alvo atual não vira snapshot original. Timeout reconcilia mesma chave; anotação/redação de origem só após recibo confirmado e política de retenção aprovada.

Isso contém a exposição, não encerra a coorte histórica. Faltam autorização/inventário de ambiente, classificação protegida, desenho aprovado do importador/recibos/solicitantes históricos, testes de migração e destinação conciliada. Não fiz DDL, migração, acesso de ambiente, tipos globais, browser, git stage/commit/push. Nenhum teste executado desta rodada continua falhando; gates remotos e pendências anteriores do manifesto do intake não foram declarados resolvidos.

Publicação precisa coordenar Hub+MemberShell+Admin com intake protegido anterior (ou após ele), preservando a rota nova Helpdesk. Não publicar apenas UI como se a origem estivesse protegida. Não operar migração com estes arquivos sem revisão Root.

## Tipos snapshot8 — corrigidos sem alteração de produto

Somente `tests/integration/legacy-report-history-held.test.ts`: eliminada atribuição de outcome inexistente em ReportRecord; resposta validada por schema runtime estrito que satisfaz MyModerationView, sem retirar campos extras silenciosamente, e guardas reais de remoção/decisão. GREEN Hub29/146 novamente (inclui controle novo Root no arquivo compartilhado) em `.tmp/legacy-report-history-types8-green.log`; Biome1limpo. Sem casts, supressões ou typecheck local. Blob congelado atualizado somente dessa fixture. O contrato mínimo da coorte real é documento separado `docs/superpowers/plans/2026-12-03-coorte-historica-denuncias-protegidas-p1-14.md`, ainda sem DDL/importação.
