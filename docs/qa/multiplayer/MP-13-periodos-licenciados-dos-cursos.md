# MP-13: períodos licenciados dos cursos

Preparação da projeção, em 01/12/2026. O cálculo de licença de curso agora é separado dos fatos de dinheiro: retorna `periods` com base `course-policy`, sem o campo `captures` usado pela cobertura financeira. Reutiliza a conferência de capturas e a política original de carência, sem alterar os períodos que sustentam a hospedagem.

A carência parte do fim do período original e é cortada pelo instante real de estorno. Não é acrescentada a um fim que já foi cortado pelo estorno. Pagamento devolvido antes de um início futuro não ganha acesso. Compra avulsa conserva sua política original e não recebe carência de assinatura. Política indisponível e prazo fora do intervalo suportado produzem revisão, sem prazo positivo inventado. Zero comprovado permanece zero.

Revisão: 135 testes de domínio passaram, zero falhas, 5.537 verificações em 12 arquivos; tipos completos de Members e Biome passaram. Os 11 casos novos cobrem as três posições do estorno em relação ao período/carência, início futuro, incerteza, zero, política ausente/futura, compra avulsa, overflow e ledger. Comparam os fatos monetários antes/depois e mantêm a lacuna do dinheiro mesmo quando a licença de curso cobre aqueles dias. A correção dos testes conservou a ordenação por identidade da fonte, sem presumir que UUIDs aleatórios sigam a ordem de datas.

Este resultado ainda é cálculo de períodos, não autorização de execução ou acesso. O corte pela auditoria, as definições/cabeças persistidas e os leitores continuam pendentes. Nenhum serviço publicado ou evento público habilitado.
