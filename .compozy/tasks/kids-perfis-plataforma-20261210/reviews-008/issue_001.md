---
status: resolved
file: packages/members/src/application/gamification/current-ranking.service.ts
line: 303
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Preservar links de perfis públicos Kids na liga semanal

## Review Comment

A projeção das linhas de league() exige publicProfileEnabled === true para incluir profileId também no público Kids. O repositório decorate() só preenche esse campo consultando adultProfiles na audiência adulta; em Kids ele fica false. Assim, mesmo colegas Construtor–Realizador com opt-in público atual no Auth e publicProfileEligible perdem todos os links de perfil na liga. O ranking mensal já distingue corretamente a exigência adicional de opt-in adulto.

A reprodução com CurrentRankingService.league real e linhas com os fatos produzidos pelo repositório confirmou que os nomes públicos saem, mas profileId não aparece. Aplicar à liga a mesma condição contextual já usada em monthly: exigir publicProfileEnabled no público adulto, mantendo o opt-in Auth e a restrição de links Faísca/Explorador para Kids. Cobrir o caso na suíte SQL, preservando as recusas de privacidade adulta.

## Triage

- Decision: `VALID`
- Notes: Implementador confirmou a divergência e demonstrou o teste SQL vermelho antes do fix. Corrigido usando a condição contextual Kids já existente em monthly, sem remover opt-in adulto nem abrir links Faísca/Explorador. Revisor releu o fix e reexecutou SQL real: 9 pass, 0 fail, 118 expectativas, incluindo a expectativa explícita de profileId de colega Kids público na liga e privacidade adulta. Nenhuma fonte editada pelo revisor.
