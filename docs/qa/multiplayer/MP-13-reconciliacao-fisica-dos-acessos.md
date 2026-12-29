# MP-13: reconciliação física dos acessos

Checkpoint local de 01/12/2026, após o visitante derivado. MP-13 continua em implementação.

O recibo corrente vincula o CAS, status e datas reais da matrícula à cabeça exata de permissão. Seu hash tem namespace próprio e não contém o relógio de observação. O recibo não concede licença, não fornece autoridade administrativa e não renova a evidência financeira.

O armazenamento confere o conjunto inteiro sob locks antes de gravar definições. Cabeças e recibos usam a mesma transação financeira ou administrativa. Alteração do CAS com permissão inalterada atualiza somente o recibo; replay idêntico conserva a observação. Expiração natural exige a transição exata de ativo para expirado, incremento único do CAS e prazo original já decorrido.

As migrations geradas são `0203_dazzling_cerebro` e `0204_cold_vector`; a customização gerada `0205_entitlement_access_reconciliation_guards` acrescenta a FK deferida e as constraints. Nenhuma migration anterior foi alterada. A tabela começa vazia, sem backfill que reconstrua autoridade histórica.

As guards recusam matrícula ou cabeça sem reconciliação corrente, writer incompleto na mesma versão financeira, contrato cumprido sem os itens/visitante prometidos, troca de identidade e remoção sem exclusão terminal. O writer do visitante de assinatura usa o pai financeiro, preservando sua cobrança física de origem. As linhas finais da transação são conferidas mesmo quando ocorrem várias alterações no mesmo commit.

Evidência registrada:

- Domínio: 190 testes, 5.782 verificações, zero falhas.
- Matriz SQL: 157 testes em cinco arquivos, 1.208 verificações, zero falhas.
- Primeira concessão e visitante após a revisão final: 25 testes SQL, 151 verificações, zero falhas.
- Members completo: 3.029 testes passaram, 860 ignorados no ensaio, zero falhas, 444 arquivos.
- Tipos completos de Members e dos testes de Multiplayer, Biome dos arquivos alterados e diff passaram.
- Capacidade: 2.800 capturas e 2.799 períodos normalizados em 704 ms; lote de 128 produtos acima do orçamento recusado em 4.227 ms, com rollback conjunto. O lease real permaneceu em quinze segundos.

Foram exercitados writers antigos, captura inicial, recibos históricos já cumpridos, contrato concluído depois do registro financeiro, registro ainda vazio, replay, expiração natural, alteração administrativa concorrente, fonte avançada, falha após gravação e exclusão. O teste de contrato tardio usa concessões SQL reais e omite deliberadamente o marcador histórico; a rejeição é conferida no banco real. Não há método de produção criado só para ensaio.

A implantação ainda depende dos leitores efetivos e da recuperação explícita das fontes antigas. Writers antigos precisam ser coordenados antes da ativação das novas guards em um ambiente com fontes registradas. Rollback de aplicação não deve remover constraints para permitir concessão incompleta; reter a fila e republicar a versão compatível. O consumidor público financeiro permanece fechado. Staging e produção não foram alterados neste checkpoint.
