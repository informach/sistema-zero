# MP-13: preparação e concessão na transação do consumidor

Data: 30/11/2026. Estado: **checkpoint local revisado; MP-13 permanece aberto**. Nenhum push, deploy ou dado de produção.

O consumidor financeiro precisa gravar concessão, inbox, cabeça de fonte, projeção e outbox na mesma transação. Chamar o serviço de concessão antigo de dentro dessa transação abriria outra conexão e faria a concessão commitar separadamente.

`GrantEntitlementService.prepare` resolve e copia a definição antes de adquirir os locks. Retorna uma operação com conta e fonte explícitas, cuja aplicação exige o escopo da transação do chamador. O escopo traz a conta realmente bloqueada; conta diferente é recusada antes da concessão. Contratos, matrículas e recibo usam os repositórios desse mesmo escopo. Catálogo e rede ficam fora da aplicação transacional.

O `execute` existente usa a mesma preparação e preserva a API e o comportamento anteriores. A definição preparada não acompanha mudanças posteriores no objeto de entrada, no prazo ou nos benefícios. A aplicação continua idempotente e conserva os guards de contrato e exclusão.

## Evidência

- PostgreSQL real: **11 testes passaram, zero falhas**, 87 asserções, dois arquivos. O ensaio inclui marcador de inbox gravado após a concessão e uma falha injetada: contrato, itens, recibo e marcador são revertidos; reaplicar a mesma preparação conclui o conjunto inteiro. A definição original de seis meses e o benefício `false` sobrevivem a alterações do objeto inicial. Outro escopo de conta é recusado. O DTO real do webhook também foi exercitado.
- A inbox usada nesse ensaio é um marcador sintético controlado, não um evento financeiro real. Não prova normalização, dedupe V2, verificação da fonte ou atualização de direitos.
- Regressão ampliada de Members: **2.796 passaram, 834 pulados e zero falhas**, 21.115 asserções, 421 arquivos. Os gates pulados não foram contados como SQL executado. A execução encontrou e corrigiu a precedência da autorização do Arquipélago, documentada em [MP-01](MP-01.md).
- Typecheck completo de Members aprovado com o orçamento existente de 8 GiB; Biome e `git diff --check` limpos. Não houve alteração de schema ou migração neste checkpoint.

Recibos em `.cache/mp13-prepared-*.log` e `.cache/mp13-arquipelago-*.log`.

## Trabalho seguinte

Conectar essa operação à inbox e à cabeça financeira persistente, inclusive para zero intervalos. Validar a observação atual depois dos RPCs e dos locks, respeitar a âncora realmente gravada para compras empilhadas e proteger também os caminhos antigos de confirmação e concessão. Revogação administrativa não pode ser desfeita por renovação automática. As fontes manual e institucional mantêm autoridade independente. O evento novo continua respondendo 503 até o consumidor real estar pronto.
