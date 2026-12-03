---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/learning-submission.repository.ts
line: 82
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Confirmar ACK histórico antes de exigir revisão atual

## Review Comment

save exige que o bloco exista e esteja na revisão atual antes de consultar a
evidência imutável pelo nonce da entrega. Isso impede confirmar o recibo de uma
operação já aceita quando o conteúdo é editado após a gravação.

Reprodução: salvar uma entrega com nonce N e revisão R, perder a resposta e
publicar R+1 no mesmo bloco; repetir exatamente N e o corpo original de R.
Embora a evidência histórica correlacione sujeito, proveniência, aula, bloco,
revisão, projeto e metadados, a chamada falha com conflito antes de consultá-la.

Sob scope atual, binding, lifecycle, namespace e janela válidos, consultar e
comparar o recibo histórico antes da validação do bloco atual. Se ele corresponder,
devolver replayed e submittedAt originais sem reter/copiar arquivos de novo,
alterar a entrega atual ou modificar seu backup. Uma tentativa inédita continua
exigindo bloco e revisão atuais. Não renovar a autoridade apenas para confirmar
um efeito após vencer a janela do scope.

Provar entrega aceita em R, publicação de R+1, replay de N com ACK histórico e
último projeto/backup inalterados; provar também nonce inédito com R recusado.
O achado trata ACK de entrega sem nota, não muda a política de correção do quiz.

## Triage

- Decision: `FIXED`
- Notes: A consulta/comparação da evidência passou a ocorrer sob wrapper e lock de
  sujeito/bloco antes da validação do bloco atual. Recibo correspondente devolve
  apenas ACK histórico; nonce inédito continua exigindo revisão atual. O teste
  mínimo registra entrega em R, publica R+1, confirma replay, recusa nonce inédito
  antigo e preserva backup vazio/evidência única. Logs
  submission-replay-publication-red.log (0pass/1fail, LEARNING_CONFLICT no82) e
  submission-replay-publication-green.log (1pass/0fail/4asserts) foram lidos pelo
  revisor, além das fontes e do teste; nenhuma execução pelo revisor. Resolução
  restrita a este ACK; porta ainda sem DI, sem aprovação do cutover, da P1-02 ou
  do021001. Conjunto SQL final adicional será executado pelo mantenedor.
