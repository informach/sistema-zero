# MP-13: normalização da cobertura financeira

Data: 30/11/2026. Estado: **checkpoint local; MP-13 permanece aberto**. Nenhum push, deploy ou dado de produção.

`normalizeFinancialCoverage` transforma um snapshot financeiro completo e os termos comprados em janelas de cobertura da mesma fonte real. Não consulta catálogo, não concede acesso e não substitui a prova fresca da inbox. O resultado conserva a versão, os IDs de todas as cobranças contribuintes e os casos que exigem conferência.

O escopo transacional entrega a observação realmente verificada por `scope.observation`. Seus objetos e arrays são copiados e congelados, assim como o próprio escopo. A aplicação não precisa capturar o objeto mutável da requisição para calcular os períodos. O teste altera proprietário, hash, referência e estado da entrada durante o primeiro `await`; a concessão e o cálculo continuam usando a evidência PAID verificada.

## Regras implementadas

- Assinatura: somente captura com confirmação no ledger, instante de pagamento e período verificado. Cancelar renovação ou marcar a assinatura expirada não corta um período pago comprovado. Pagamento tardio não desloca o período original.
- União: períodos contíguos ou sobrepostos podem ser unidos dentro da mesma fonte. Lacunas permanecem lacunas. O consumidor consulta o intervalo vigente no instante dado; não usa o maior vencimento para liberar períodos futuros.
- Compra: a data de início precisa ser a âncora efetivamente gravada em Members, inclusive quando uma renovação antecipada começa no futuro. Ausência dessa âncora exige conferência. Não usar a data do pagamento ou o relógio como substituto.
- Prazo: meses usam o calendário UTC já adotado pela plataforma, com ajuste no fim do mês; dias mantêm a duração exata. Vitalício exige essa política explícita no contrato. Resultado fora do calendário não vira acesso vitalício.
- Estorno: corta somente a captura correspondente no instante efetivamente registrado. Cobranças independentes conservam seus intervalos. Estorno anterior ao início de um período pré-pago não cria intervalo invertido.
- Conferência: ledger, período, pagamento, data de estorno ou âncora ausentes não recebem valores inventados. Datas financeiras futuras ou contraditórias também são separadas para conferência. As outras capturas confirmadas permanecem independentes.
- Limites: até 4.096 capturas pelo contrato financeiro existente, sem truncar identidades, períodos ou fatos para caber em um evento. A normalização ocorre antes de aplicar benefícios por item, evitando uma concessão por combinação de cobrança e item.

## Evidência

- **20 testes de domínio passaram, zero falhas**, 787 asserções. Incluem uma matriz determinística com 128 períodos conferidos em 721 fronteiras de hora, o limite completo de 4.096 capturas, cancelamento, lacunas, estorno parcial, calendário e datas ausentes/incompatíveis.
- **28 testes de PostgreSQL passaram, zero falhas**, 180 asserções, quatro arquivos. O novo cenário grava duas compras pelos repositórios reais de Payments e Members. A segunda usa a âncora empilhada persistida: começa em 29/05/2027 e termina em 29/11/2027. O normalizador não a antecipa para a data do pagamento nem libera acesso antes do início.
- Regressão Members: **2.816 passaram, 834 pulados e zero falhas**, 21.902 asserções, 422 arquivos. Gates pulados não foram contados como testes SQL executados.
- Typecheck completo de Members aprovado com o orçamento existente de 8 GiB. Biome conferiu os cinco arquivos próprios sem alterações; `git diff --check` limpo.

Recibos locais: `.cache/mp13-coverage-*.log`. Dados e instantes são controlados. Não houve nova migração neste checkpoint.

## Integração ainda obrigatória

O cálculo não é uma decisão de hospedagem ou matrícula. Ainda é necessário vinculá-lo à definição comercial imutável, aos benefícios por item, à proveniência das intervenções administrativas e às fontes manual/institucional. A carência individual de doze meses pertence à política de hospedagem, não é adicionada a estes períodos financeiros.

Concessão ou revogação, intervalos, projeção, época e outbox precisam ser aplicados na mesma transação da [inbox financeira](MP-13-inbox-financeira.md). A autorização também precisa renovar a observação na fonte, fora dos locks, e não prolongar indefinidamente uma prova antiga. Os caminhos antigos e síncronos de concessão ainda precisam da mesma proteção. O evento novo continua respondendo 503 no Funil até essa integração estar pronta.
