---
status: resolved
file: packages/hub/src/application/showcase/showcase.service.ts
line: 1265
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Conservar publicação adulta fora da pré-moderação Kids

## Review Comment

Os candidatos de publicação do Showcase passaram a usar !actor.privileged && effectiveRequiresApproval(space, channel) para escolher pending. O helper também respeita requiresApproval nos espaços adultos, por isso a mudança de participação Kids altera a Mostra adulta existente: uma publicação adulta que antes nascia visible passa a pending quando o espaço está configurado com requiresApproval=true. O mesmo status é encaminhado na atualização da publicação.

Prova independente no teste existente adult-showcase: o caso de criação livre adulta publica, mas o link público retorna visible=false; o caso de moderação seguinte recebe409 ao tentar ocultar o post que deveria estar no ar. A comparação com a staging a395dd944b confirma que o fluxo de publicação adulta não escolhia pending dessa maneira. Isso retém publicações e entregas adultas por uma condição introduzida exclusivamente para a mediação Kids.

Limitar a nova escolha de pending ao público Kids, preservando o contrato adulto anterior e a conservação de hidden nas atualizações. Conferir as quatro ocorrências no serviço (incluindo a troca de mural, que já é Kids), as publicações de aula e as criações livres. Manter os testes Kids que exigem pending antes de aprovação e a entrega ao Members somente quando visible. Não corrigir a falha adulta alterando a fixture para autoaprovar uma publicação que historicamente não dependia dessa etapa.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador nas quatro ocorrências: pending somente para aluno no público Kids. Revisor leu o delta e reexecutou os dois cenários adultos que falhavam:2pass/32expectativas, com jogo público, marcos e moderação no contexto adulto preservados. Regressão Kidscohorts7/548 passou, mantendo pré-moderação e separação pessoal. O terceiro fail adulto original era consulta S2S sem learningActor; o caller produtivo NativeOwnGamification transmite o ator atual, e essa fixture permanece sob ajuste separado, sem novo issue ou relaxamento de autoridade. Nenhuma fonte de produto editada pelo revisor.
