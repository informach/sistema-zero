# Qualificação da leitura financeira e estornos externos

Continuação da revisão integrada da recuperação, dentro de MP-13. Execução autorizada nesta sessão, em sequência e com revisão entre entregas. Não publicar o lote nem abrir o consumidor de direitos prematuramente. Este plano não substitui as 64 tarefas do Multiplayer.

## Achados comprovados e fronteira

- [x] `settled` é uma marcação manual na [fonte primária da Efí](https://dev.efipay.com.br/docs/api-cobrancas/status/), e não prova de recebimento. Três testes vermelhos reproduziram data paga indevida. O leitor estrito foi corrigido e testado até a fila, recuperação e diário SQL, conservando vínculo e zero dinheiro até um `paid` qualificado. Checkpoint `73195844b`.
- [ ] Qualificar formato de boleto/Bolix efetivamente pago. Leituras readonly de até dois candidatos em staging e produção não encontraram nenhuma linha BOLETO/PAID com ID nativo numérico do provedor. Não houve GET financeiro, criação, liquidação ou alteração de cliente nessas sondagens. O SDK foi instanciado seguindo as mesmas credenciais/configuração da composição, sem imprimir valores. Não converter essa ausência em homologação concluída. O `paid_at` da listagem beta não comprova que o detalhe tem o mesmo formato; pesquisar o contrato exato antes de oferecer um leitor alternativo documentado.
- [x] A advertência externa agora muda a própria fonte e sua projeção por captura. REVIEW não mantém aquela autoridade positiva nem inventa pedido/data de estorno. Checkpoints de consumidores e normalização concluídos; a comprovação externa integral ainda é a entrega 4.
- [x] Pix: reproduzido e corrigido o dedupe antes do GET e o processamento direto no HTTP. A mesma fila agora conserva recibos TOKEN/PIX e consulta antes do dedupe financeiro. Evidência em `docs/qa/multiplayer/MP-13-recibos-pix-duraveis.md`. A persistência da revisão na autoridade ainda pertence à entrega 3.

## Regras que continuam valendo

Nenhum POST/PUT financeiro neste trabalho de retomada. Token recebido antes de GET; Pix recebido antes de responder 200. IDs/status do callback são candidatos, nunca dinheiro. Leituras têm identidade/consumidor/método/moeda/principal e prazo original de até quinze segundos, também depois da espera local. Não segurar SQL durante rede. Uma ocorrência operacional não é refundOperation nem pagamento.

Pedido de cancelamento não encerra o período já pago. Reembolso parcial não é integral. Status de devolução em processamento não é confirmação de reembolso. `observedAt` é a hora da observação, nunca uma data de pagamento/estorno fabricada. REFUNDED local prevalece sobre resposta paga antiga. Fonte manual/licença independente não é apagada pela revisão financeira de outra origem.

## Entrega 1: contrato efetivo dos leitores

**Arquivos:** parsers/clientes Efí existentes, `provider-creation-observation.ts`, `read-settlement-charge.ts`, testes de gateway/observação e recibo de durabilidade.

- [x] Conferir contrato documentado de detalhe e consulta alternativa. A listagem beta e o SDK PHP oficial confirmam `custom_id` e `date_of: creation`, mas não resolvem a inconsistência de `paid_value` nem homologam o detalhe pago. Não foi acrescentado fallback beta ou pesquisa por contato/data. Boleto sem instante efetivo continua em conferência; a homologação externa permanece aberta acima.
- [x] Representar sinais qualificados de revisão (manual, contestação/devolução) separadamente da data paga. `reviewReason` é opcional e finito; a leitura canônica valida identidade/método/moeda antes de devolver erro de conferência específico. Pix com devolução válida, inclusive parcial, pendente ou recusada, não prova novo pagamento nem estorno integral. JSON malformado continua inválido. Uma observação de identidade ainda permite associação sem conceder dinheiro.
- [x] Revisar parser, transporte real com fetch controlado, tipos e testes da ligação. Evidência em `docs/qa/multiplayer/MP-13-sinais-de-revisao-financeira.md`. A entrega de contrato defensivo está revisada. Ela não encerra a qualificação externa nem substitui a persistência da revisão na fonte da entrega 3.

## Entrega 2: recibos Pix duráveis na fila existente

**Arquivos:** port da fila, schema/migration oficial, repositório, receive/worker existentes, handler Pix, rota HTTP, composição e testes SQL/HTTP. Preservar o recibo de tokens e auditoria 0039 já revisados.

- [x] Modelar alvo discriminado TOKEN ou PIX, com chave própria e constraints inequívocas. Migration gerada 0040 conserva gerações, lease SQL, backoff e retenção. Tokens anteriores permanecem TOKEN, sem dados inventados.
- [x] Guardar o lote Pix validado antes do ACK HTTP, em uma instrução atômica. Worker executa apenas leituras pelo alvo correto. Falhas por item têm resultado explícito. GET precede o dedupe financeiro, inclusive depois de e2eId já processado.
- [x] Provar duas conexões, nova chegada durante leitura, queda antes/depois do GET e depois do commit pago, perda de reserva e evento Pix posterior ao pagamento. Sem segundo envio ou evento pago duplicado. Diagnóstico/recheck SQL validado também para PIX, sem chaves públicas.
- [x] Revisar/validar o lote inteiro antes de seguir. SQL completo: 269 passaram/cinco pulados/zero falhas. Regressão Core/Members/Gateway/Funil/Payments: 9.624 passaram/1.177 pulados/zero falhas. Tipos completos de Payments passaram. Evidência e plano de implantação futura no recibo; nenhuma publicação ocorreu.

## Entrega 3: revisão financeira na fonte e no diário

**Arquivos:** agregado Payment e metadados reservados, leitores/handlers canônicos, `financial-source-journal.ts`, contrato do Core, normalizadores de Members e migrations oficiais necessárias.

- [x] Definir registro estrito e saneado de revisão por captura, com identidade/principal/motivo/proveniência e leitura/CAS autenticados. Entrada pública não injeta a chave reservada; malformado não vira ausência. Contrato e agregado revisados no subplano `2026-11-30-revisao-financeira-na-fonte.md`.
- [x] Guardar revisão, cabeça e evento no mesmo diário existente; campo opcional sem default preserva JSON/hash históricos. Snapshots antigos não foram reescritos. Rollback e old-writer conferidos em PostgreSQL.
- [x] Projetar somente capturas válidas, preservar ciclos e fontes administrativas independentes e manter falha fechada estrutural. Normalizador financeiro V2 e política V6, com leitura da dependência atual e invalidação de época/outbox.
- [x] Resposta positiva antiga não resolve advertência posterior. CAS e prazo original até o commit exigem nova consulta; resolução manual qualificada conserva auditoria. Contestação/devolução observada não são resolvidas por `markPaid`.
- [x] Migration customizada 0041 protege JSON/histórico/identidade/revisão e correspondência com a cabeça atual. O watermark do normalizador impede regredir após a atualização. Auditoria histórica readonly antes de eventual implantação continua obrigatória.
- [x] Conferir repetição, reordenação, concorrência e rollback nos respectivos componentes e reflexão SQL real na execução. Payments: 694 testes e 285 SQL; Core/Members: 7.604 testes; Multiplayer completo: 159 testes com SQL/Redis; zero falhas executadas. Tipos completos passaram. Recibos de consumidores e projeção por captura registram os limites. A matriz HTTP integrada completa continua na entrega 5, antes de habilitar o fluxo.

## Entrega 4: prova externa de reembolso

**Arquivos:** leitores estritos de devolução existentes e serviço de conciliação canônico, sem transformar ausência de pedido local em execução autorizada.

- [x] Pix integral qualificado por fonte/valor/identidade/data reais; parcial, pendente, recusado, contestação e prova ausente mantêm REVIEW. Cartão sem prova adicional não usa o total original como estorno. Revisão concluída no subplano `2026-12-01-prova-de-estorno-integral.md`.
- [x] Transição/evento canônicos e prova reservada, sem refundOperation ou ator fictícios; operação local correspondente ou supersessão auditada, sem novo envio. CAS/lease e guards SQL conferidos.
- [x] Integral/parcial/pendente, retorno pago antigo, crédito em uso, ciclos e fonte manual independente exercitados nas matrizes dos respectivos componentes e na ligação nativa até Members.
- [x] Aplicação, SQL, diário e projeção revisados, incluindo limites de capacidade e leitor V3/política V7. Recibo `MP-13-estorno-nativo-ate-members.md`. A primeira concessão e o consumidor público permanecem na entrega seguinte; não habilitar o lote.

## Entrega 5: revisão integrada e retorno ao consumidor de MP-13

Parte da matriz já comprovada: HTTP/worker nativos até observação, unidade financeira e normalização reais de Members, dezoito casos novos e 48 direcionados juntos sem falhas. Ainda falta a integração pública entre serviços, Auth/primeira concessão e recebimento de `entitlement_source.changed`; não marcar essa entrega pela prova controlada de armazenamento.

- [ ] Matriz completa com HTTP real, worker, leitura qualificada, fonte, diário, inbox/outbox e normalização, com bancos descartáveis e dois executores. Provar zero intervalos, source review, estorno e notícia paga antiga.
- [ ] Tipos/testes completos dos pacotes afetados; consultas e budgets separados do checkout; nenhuma API financeira real de criação ou QA em dados de clientes. Diagnóstico deve mostrar o trabalho retido sem contato/token.
- [ ] Atualizar recibos e checklists de recuperação/durabilidade. Fechar suas etapas 5/6 somente depois da integração comprovada. Continuar a primeira concessão e o consumidor financeiro de MP-13, ainda sem habilitar writer incompleto. A revisão final de todo o Multiplayer continua obrigatória no fim das 64 tarefas.
