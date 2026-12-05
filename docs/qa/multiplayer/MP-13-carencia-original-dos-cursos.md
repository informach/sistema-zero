# MP-13: carência original dos cursos

Checkpoint preparatório da projeção, em 01/12/2026. A política de carência de curso/ferramenta agora é congelada no snapshot das primeiras matrículas V2 recorrentes. Reenvios/renovações usam essa política original; uma mudança posterior em `SUBSCRIPTION_GRACE_DAYS` não altera a validade do recibo já entregue. Não muda fingerprint comercial, contrato de entrega, período monetário ou cálculo de hospedagem.

O domínio exige versão explícita e dias inteiros não negativos, inclusive zero. Campo ausente, nulo, futuro ou malformado não é inferido pela configuração atual nem pelo prazo resultante da linha. Uma matrícula V2 histórica sem a prova mantém sua linha intacta nesse caminho e precisa da revisão de política na projeção; o fluxo legado sem V2 conserva sua compatibilidade. Datas derivadas fora do intervalo suportado não concedem prazo.

Revisão: 2.963 testes de Members passaram, 844 ignorados pelas condições existentes, zero falhas, 26.919 verificações em 438 arquivos. Domínio e grant passaram em 155 casos, 5.614 verificações. SQL da primeira concessão/inbox passou em 68 casos com 333 verificações; após acrescentar as duas conferências de prazo de curso/hospedagem, os oito testes específicos passaram com 39 verificações. Tipos completos de Members e Biome passaram.

O caso de banco real cria a assinatura/captura/ledger em Payments, concede com carência de três dias e repete com servidor configurado para doze dias. Prazo e snapshot originais permanecem iguais, sem nova outbox. A fonte normalizada de hospedagem termina no fim do período efetivamente pago, enquanto a matrícula de curso recebe os três dias previstos.

O cálculo completo dos períodos licenciados, seu corte por estorno/auditoria e o uso pelos leitores continuam pendentes. Nenhuma migration nova, alteração em produção ou habilitação de evento público foi feita.
