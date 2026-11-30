---
status: resolved
file: packages/auth/src/domain/assurance/age-qualification.ts
line: 79
severity: medium
author: claude-code
provider_ref:
---

# Issue001: Trocar apelido invalidava uma avaliação etária vigente

## Review Comment

A avaliação usava `detailsVersion`, incrementada em qualquer edição privada ou
autoedição do aluno. Um apelido novo causava regularização etária sem mudança
de nascimento/faixa. Isso gerava trabalho humano desnecessário e poderia
interromper operações dependentes da aferição quando o consumo fosse integrado.

## Triage

- Decision: `FIXED`
- Notes: Criado `profiles.age_version`, alterado somente quando o nascimento
  persistido realmente muda, no escritor compartilhado e sob o mesmo lock.
  Registro/qualificação/contrato/evidência usam a versão etária. A0041 foi gerada
  pelo CLI, com rename explícito do campo de evidência;0040 não foi editada.
  Preflight readonly21:40UTC confirmou ledger ausente em staging/produção e
  nenhuma coluna age_version existente. Sem dados etários para converter.
  RED0/1 em912c319a4; GREEN1/4 comprova apelido, mesmo nascimento e mudança dentro
  da mesma faixa. Regressão41/180 e família185/865 passaram. Revisão independente
  verificou os escritores, incremento atômico/overflow e ausência da versão geral
  nesse fluxo, sem novos achados. Tipagem/SQL remotos do SHA novo ainda necessários.
