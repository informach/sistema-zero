---
status: resolved
file: packages/members/src/application/access-check/hub-access-check.service.ts
line: 55
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Encerrar a autorização social na virada da idade pessoal

## Review Comment

A idade retornada pelo Auth é validada contra o dia de São Paulo apenas quando é recebida. O prazo de HubAccessCheckService continua sendo o da identidade, até dois segundos depois, e não termina na próxima meia-noite. Assim, uma operação iniciada antes da virada pode retornar ou consumir uma autorização para a faixa do dia anterior depois do aniversário. O mesmo ocorre em KidsPeerAccessService: scope.assertCurrent() verifica somente a identidade depois de executar o callback, sem encerrar a evidência etária na virada civil.

Reprodução isolada com o serviço real e o capturador Core: identidade emitida em 2026-12-10T02:59:59.900Z, Auth hoje=2026-12-09/faixa=visionario, leitor comercial avançando 200 ms. HubAccessCheckService devolve state=resolved e personalBand=visionario em 2026-12-10T03:00:00.100Z, com validUntil=2026-12-10T03:00:01.900Z. KidsPeerAccessService.read também devolve o colega menor depois da mesma virada quando o callback consome 200 ms. No aniversário de 18 anos, isso preserva temporariamente acesso à partição de menores e pode atribuir a faixa anterior a uma publicação nova.

Estreitar a validade da evidência pessoal até a próxima meia-noite de São Paulo, preservando o prazo original da identidade e eventuais limites comerciais. Aplicar a verificação tanto antes da resposta/retorno do callback quanto no validUntil transmitido ao Hub, para que uma autorização emitida antes da virada não continue utilizável depois dela. Cobrir leitura comercial que atravessa a virada, lease consumido depois da virada e callback de perfil público. O ranking já usa esse limite civil em CurrentRankingAges, mas os dois caminhos sociais não o aplicam.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador: HubAccessCheck estreita o deadline e o validUntil transmitido ao leitor/Hub até a próxima meia-noiteSP; KidsPeerAccess aplica o mesmo limite à autorização e ao retorno do callback. O helper civil compartilhado também é usado pelo ranking. A rechecagem encontrou uma corrida síncrona entre comparar today e calcular o limite com um novo instante; reproduzida em TEMP/sz-kids-fullreview-hub-midnight-between-checks.ts, foi corrigida conservando acceptedAt nos dois cálculos (Hub e ranking). Revisor releu as fontes e executou os quatro testes duráveis kids-social-calendar, incluindo lease consumido pelo gateway real e a virada entre leituras; conjunto Members19/19,55expectativas passou. As três reproduções originais agora recusam com LEARNING_IDENTITY_UNAVAILABLE. Core65/65,448expectativas e Biome7 arquivos passaram. Nenhuma fonte de produto editada pelo revisor.
