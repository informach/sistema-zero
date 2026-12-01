# Qualificação da leitura financeira e estornos externos

Continuação da revisão integrada da recuperação, dentro de MP-13. Execução autorizada nesta sessão, em sequência e com revisão entre entregas. Não publicar o lote nem abrir o consumidor de direitos prematuramente. Este plano não substitui as 64 tarefas do Multiplayer.

## Achados comprovados e fronteira

- [x] `settled` é uma marcação manual na [fonte primária da Efí](https://dev.efipay.com.br/docs/api-cobrancas/status/), e não prova de recebimento. Três testes vermelhos reproduziram data paga indevida. O leitor estrito foi corrigido e testado até a fila, recuperação e diário SQL, conservando vínculo e zero dinheiro até um `paid` qualificado. Checkpoint `73195844b`.
- [ ] Qualificar formato de boleto/Bolix efetivamente pago. Leituras readonly de até dois candidatos em staging e produção não encontraram nenhuma linha BOLETO/PAID com ID nativo numérico do provedor. Não houve GET financeiro, criação, liquidação ou alteração de cliente nessas sondagens. O SDK foi instanciado seguindo as mesmas credenciais/configuração da composição, sem imprimir valores. Não converter essa ausência em homologação concluída. O `paid_at` da listagem beta não comprova que o detalhe tem o mesmo formato; pesquisar o contrato exato antes de oferecer um leitor alternativo documentado.
- [ ] Estorno externo: o resultado REVIEW da notificação ainda não muda os fatos financeiros locais de uma captura PAID. Isso não basta para impedir uma autoridade paga antiga de continuar positiva. Precisamos registrar a incerteza/negativa na mesma fonte, sem inventar pedido de estorno nem data efetiva.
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

- [ ] Definir registro estrito e saneado de revisão por captura na própria fonte: identidade local/nativa, método, moeda, principal, motivo finito, observação e sua proveniência. Registrar apenas a partir do leitor autenticado, com releitura/CAS da fonte. Entrada de usuário/consumidor não injeta esse campo; dado malformado não vira ausência.
- [ ] Guardar a revisão e a nova cabeça/evento financeiro no mesmo commit, preservando a captura histórica. Se o contrato crescer, campo opcional sem default mantém a representação/hash de snapshots históricos sem esse campo. Nunca reescrever história para acrescentá-lo. Testar explicitamente hashes antigos.
- [ ] Normalizar a captura em revisão sem apresentar autoridade monetária atual indevida. Preservar outras capturas verificadas e permissões independentes conforme o plano aprovado. Versionar a dependência do normalizador e conferir invalidação/época/outbox existentes.
- [ ] Uma resposta positiva antiga não limpa revisão ou negativa posterior. Limpeza/resolução exige nova prova identificada do mesmo motivo/fonte, não um `markPaid` idempotente. A auditoria permanece.
- [ ] Proteger contra escritor anterior: a guarda SQL deve impedir que uma cabeça nova omita a revisão persistida ou que um save comum a remova. Falha de writer incompatível precisa reverter fonte/diário/outbox juntos. Não criar um motor financeiro paralelo.
- [ ] Provar callbacks repetidos/fora de ordem, CAS concorrente, negativa durante leitura, rollback real e reflexão no consumidor de execução. Revisar antes da próxima entrega.

## Entrega 4: prova externa de reembolso

**Arquivos:** leitores estritos de devolução existentes e serviço de conciliação canônico, sem transformar ausência de pedido local em execução autorizada.

- [ ] Distinguir devolução parcial, pendente, recusada, contestação e integral confirmada. Só aplicar REFUNDED com prova completa de fonte/valor/identidade e instante efetivo qualificado. Ausência mantém REVIEW durável, sem preservar autoridade positiva indevida nem inventar data.
- [ ] Reutilizar transição/evento canônicos quando houver prova completa. Não fabricar refundOperation, ator administrativo, ID externo ou relógio. O pedido local de refund e o leitor de efeitos externos mantêm seus próprios papéis.
- [ ] Provar integral/parcial/pendente, retorno pago antigo, crédito em uso e múltiplos ciclos. Uma observação negativa de uma captura não elimina uma concessão manual independente.
- [ ] Revisar aplicação, SQL real, diário e projeção. Documentar limites efetivos da API.

## Entrega 5: revisão integrada e retorno ao consumidor de MP-13

- [ ] Matriz completa com HTTP real, worker, leitura qualificada, fonte, diário, inbox/outbox e normalização, com bancos descartáveis e dois executores. Provar zero intervalos, source review, estorno e notícia paga antiga.
- [ ] Tipos/testes completos dos pacotes afetados; consultas e budgets separados do checkout; nenhuma API financeira real de criação ou QA em dados de clientes. Diagnóstico deve mostrar o trabalho retido sem contato/token.
- [ ] Atualizar recibos e checklists de recuperação/durabilidade. Fechar suas etapas 5/6 somente depois da integração comprovada. Continuar a primeira concessão e o consumidor financeiro de MP-13, ainda sem habilitar writer incompleto. A revisão final de todo o Multiplayer continua obrigatória no fim das 64 tarefas.
