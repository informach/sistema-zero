# Avisos anuais do catálogo digital

F48. A seleção SQL em annual-notice-store ainda exigia o recurso histórico journey/kids,
apesar de isFamilyBaseDelivery já reconhecer digital_catalog/family como base familiar.
As ofertas novas não precisam do recurso antigo: ficavam fora dos avisos de30 e7 dias.

Reprodução a207b8eb5e / execução48754648312 / job149878875938: o cenário novo falhou em134ms,
19 casos passaram e1 falhou,89 asserções,12,46s. A seleção omitiu as duas bases com catálogo
digital e manteve a histórica. A negativa ocorreu na asserção de candidatos.

Correção f57f4efbf5 / execução48755258398 / job149880939226:20 casos passaram,98 asserções,
zero falhas,16,51s. O cenário novo passou em290ms e confere candidatos, reivindicação,
rechecagem da lease e recibo final. A base digital com biblioteca também é reconhecida,
conforme o Core; biblioteca avulsa, base histórica misturada com biblioteca e capacidade
nula continuam excluídas. O snapshot aceito não é alterado nem recebe uma Jornada.

O predicado SQL compartilhado familyBaseDeliveryPredicate reproduz a definição atual do
Core antes do LIMIT. Preserva recursos históricos, filtros de período, financiamento,
saída antecipada, fila, lease, idempotência e cortes civis de São Paulo. Nenhuma migration,
alteração de contrato, reativação de recurso ou envio real de mensagem neste ensaio.

O workflow temporário foi retirado após o recibo focal. Qualificação global e implantação
da revisão final ainda são necessárias. F47 e F08/F17 permanecem em frentes isoladas.
