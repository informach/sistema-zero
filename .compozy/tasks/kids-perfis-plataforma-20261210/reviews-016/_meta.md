---
provider: manual
pr:
round: 16
created_at: 2026-12-10T22:24:26Z
---

## Summary
- Total: 1
- Resolved: 1
- Unresolved: 0

## Escopo e prova

Revisão pontual de Match.close, regressão harness-close-failure, seletor da criação no teste pedagógico e workflow temporário de diagnóstico. Rodadas001–015 deduplicadas. Explorador obrigatório confirmou o ciclo de dupla limpeza e a preservação das inspeções. Nenhuma fonte ou teste editado pelo revisor.

RED válido lido em TEMP/sz-kids-lifecycle-red-2.log, execução48660793570@e133a1ba0b: o novo teste com falha forçada na quinta janela esperava a exceção original e recebeu DETACHED do host anterior no finally. A execução48660191780 anterior não descobriu o teste por causa do root src do bunfig e não conta como RED. O diagnóstico corrigiu o comando para caminho explícito ./tests/multiplayer/harness-close-failure.test.ts. O runner canônico test-isolated.mjs descobre também tests/ e isola cada arquivo Multiplayer, mantendo a regressão durável fora do workflow temporário.

O stress original isolado passou1teste/304asserts,100recomeços/10encerramentos,12,77segundos e crescimentoRSS−0,36MiB na prova remota. Isso refuta uma conclusão automática de bug do runtime ou vazamento naquele ensaio, mas não recupera a falha anterior mascarada no CI completo. A rodada registra somente o erro comprovado de limpeza do harness.

Delta b8782bd47a revisto: close reutiliza uma promessa única; closeOnce conserva exatamente o corpo anterior. Probe independente TEMP/sz-kids-review016-close-body.ts conferiu igualdade textual normalizada apenas de CRLF, SHA2569365366b9fa307e5e297307bba184e9a756c23eab9c17fba2bcea2f216535553. As guardas do runtime, inspeções, assertivas de réplicas/listeners/kernel/memória e o stress original permanecem. Não há supressão da exceção que precisa emergir na próxima qualificação.

O seletor pedagógico passa de regex ampla /Novo projeto/ para o nome exato + Novo projeto, correspondente ao CTA do cabeçalho já documentado em ProjectList e distinto do cartão Novo projeto Comece do zero. Não remove verificações de criação, edição, salvar, retomada, viewport ou erros. Listagem Playwright independente manteve os sete casos. Biome3arquivos e gitdiffcheck passaram; nenhum browser/build ou stress local iniciado.

O workflow executa regressão e stress em processos separados, exige sucesso de ambos e usa o kernel certificado conferido pelo script canônico. O resultado desta revisão não declara resolvida a causa primária desconhecida do CI completo.

## Fechamento após a prova remota

Log TEMP/sz-kids-lifecycle-green.log conferido, execução48661625292@b8782bd47aad5e41efb70544b0317295ee285559: regressão forçada1pass/0fail/2asserts, processo1161ms; stress original1pass/0fail/304asserts,100recomeços/10encerramentos, processo16,15s, crescimentoRSS−4,4MiB. Os dois comandos explícitos passaram em processos separados e o artefato posterior foi publicado. A frente principal confirmou lifecyclejobSUCCESS. O RED válido anterior e esse GREEN cobrem o mascaramento da exceção; issue001 resolvido.

O diagnóstico pedagógico de sete casos ainda estava em execução na informação da frente principal; o seletor exato foi aprovado por leitura e mantém a seleção dos sete casos, sem alegar resultado de browser ainda não disponível. O CI completo repetirá o stress para revelar eventual causa primária sob a suíte. A rodada015 de capacidade Firefox tem sua própria prova pendente e não é fechada por este resultado.
