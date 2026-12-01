---
status: resolved
file: packages/members/tests/unit/staff-recipient-directory-http.gateway.test.ts
line: 71
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Estados da fixture não atendem ao contrato de perfil

## Review Comment

O job de tipos142660634944 do commitfbee44ca4 reprova TS2769 no toEqual:
status/admissionState do array da fixture foram ampliados para string, mas a
resposta do gateway usa as unions estritas do Core. Usar satisfies com o tipo
real do registro para validar a fixture e manter inferência literal. Não fazer
cast do resultado nem enfraquecer as unions ou o contrato de produção.

## Triage

- Decision: `VALID`
- Notes: Fixture usa satisfies StaffRecipientDirectoryRecord[]. Gateway6/19
  aprovado dentro de11/35 com o novo source ainda local. O mesmo cuidado foi
  aplicado à fixture local do ciclo de entregas. Tipos completos ficam no GitHub;
  run46658085737 confirmou a lane aprendizagem aprovada no commit75e0452e3;
  Members compilado semTS2769. Interfaces estavam pendentes, sem alegar
  aprovação geral dessa lane ou do novo componente local.
