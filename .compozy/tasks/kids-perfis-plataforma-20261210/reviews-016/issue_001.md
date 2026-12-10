---
status: resolved
file: packages/studio/tests/multiplayer/harness-core.ts
line: 420
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Conservar a exceção original na limpeza repetida do harness

## Review Comment

runResetCycles fecha a partida anterior antes de aguardar Match.open para atribuir a próxima. Se a abertura falha, o finally tenta fechar novamente a partida já descartada. Match.close inspecionava os hosts em toda chamada; a segunda inspeção chamava findBoundEntity depois de dispose e lançava DETACHED, sobrescrevendo a causa anterior. A guarda do runtime funciona corretamente e não deve ser relaxada.

O teste novo harness-close-failure força a falha original na quinta janela, depois de encerrar a primeira partida, e exige a mesma instância de erro. Na prova remota48660793570@e133a1ba0b, o teste falhou recebendo DETACHED. O stress original isolado passou100recomeços/10encerramentos/304asserts; isso não identifica a causa primária da falha observada no CI completo.

Faça o fechamento reutilizar uma única promessa, executando inspeções, descarte e assertivas de vazamento apenas na primeira chamada. Chamadas posteriores precisam preservar o mesmo sucesso ou rejeição sem acessar novamente pontes descartadas. Mantenha todos os asserts e a recusa de leitura após dispose. Revalide a regressão forçada e o stress original em processos separados, além do CI completo que poderá revelar a exceção antes mascarada.

## Triage

- Decision: `ACCEPTED`
- Notes: Fix b8782bd47a revisado e revalidado no remoto48661625292. close guarda a promessa e delega a closeOnce; o corpo original é idêntico, SHA2569365366b9fa307e5e297307bba184e9a756c23eab9c17fba2bcea2f216535553. Log GREEN conferido: regressão1pass/0fail/2asserts e stress original1pass/0fail/304asserts,100recomeços/10encerramentos,16,15s, crescimentoRSS−4,4MiB. Nenhuma fonte de produto/runtime modificada. Fechado somente o mascaramento comprovado; causa primária do CI completo permanece sem prova e será reexercitada no próximo pipeline.
