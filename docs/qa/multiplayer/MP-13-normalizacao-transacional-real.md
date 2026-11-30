# MP-13: normalização financeira na transação real

Data: 30/11/2026. Checkpoint local de contratos novos congelados. MP-13 continua aberto. Não houve push, deploy, pagamento de verdade ou alteração de dados de clientes.

## Ligação

A unidade financeira oferece `scope.hosting.normalize()` sem receber fonte, matrícula, benefícios ou intervalos pelo corpo de uma chamada. Ela usa a observação de Payments já verificada e congelada pela unidade, a conta confirmada do escopo e os repositórios da própria transação. A prova é conferida depois dos locks e novamente antes do commit.

O normalizador lê o contrato cumprido, os registros de matrícula e o histórico administrativo completo da fonte. Confere produto, oferta, origem, vínculo de assinatura, versão/hash/termos do contrato, definição original de entrega e política comprada. Os benefícios vêm do snapshot original; não há consulta ao catálogo. Uma concessão de perfil antiga não é promovida à conta: os registros precisam corresponder ao comprador confirmado e ao contrato efetivo.

O cálculo financeiro é preparado uma vez por fonte e âncora de acesso. Depois, cada matrícula aplica sua própria autoridade administrativa antes da união. Cabeças financeiras de hospedagem e fontes manuais administrativas são gravadas pelo escritor transacional, com dependências separadas. A revisão normalizada continua própria de Members. Estorno não muda o contador da fonte manual se a intenção e os benefícios dela não mudaram.

O chamador pode projetar a publicação no mesmo escopo. Concessão, recibo financeiro, cabeças normalizadas, época e outboxes então commitam ou revertem juntos. O normalizador é uma ligação interna; não habilita uma rota pública de escrita de fontes ou o consumidor incompleto do Funil.

## Limites e leitura de dados

O contrato admite até 128 produtos. A consulta aceita até 130 matrículas para acomodar somente derivados conhecidos do Mural, com conferência do conjunto efetivo, sem truncar itens. Antes dos corpos, a metadata limita os snapshots das matrículas a 4 MiB. O histórico é lido em lote com até 4.096 ações no total da fonte, não 4.096 buscas para cada produto. O limite excedido causa indisponibilidade.

Uma visita permanente gerada pelo Mural Kids ou adulto é reconhecida pela definição exata produzida pela plataforma e pelo contrato que inclui seu Mural completo. Ela não ganha direito de hospedagem nem é tratada como benefício legado desconhecido. Outro produto fora do contrato é conflito. A matrícula de visita criada por ciclo continua independente da fonte pai, como já é no fluxo existente.

Benefício explícito falso produz zero confirmado. Benefício ausente fica em conferência. Uma matrícula atualmente revogada sem intenção administrativa demonstrada e sem estorno correspondente também fica em conferência; seu status não fabrica um instante histórico de decisão humana. Históricos administrativos inválidos não mantêm uma fonte manual positiva antiga quando o normalizador os processa.

A revisão reproduziu uma lacuna no código deste lote: depois da pendência por revogação inexplicada, mudar apenas o status para ativo permitia reutilizar o pagamento antigo. O teste falhou antes da correção. A fonte agora conserva a pendência e o hash da interrupção observada na dependência ainda desconhecida. Isso não declara o campo SQL como instante de decisão humana. Um estorno da mesma fonte só explica essa pendência quando corresponde à mesma interrupção e ao mesmo histórico observado; outro estorno posterior não apaga uma interrupção anterior desconhecida. Se a prova não existir, é preciso revisão de histórico, não limpar o status ou reiniciar a fonte. Uma extensão humana explícita continua podendo fornecer sua própria janela manual, limitada ao pedido, sem recuperar a cauda financeira antiga.

## Evidência direcionada

- PostgreSQL real direcionado, após a correção da revisão: 27 testes passaram, zero falhas, 151 asserções. O lote usa os repositórios e o journal reais de Payments, o contrato imutável e o grant real de Members, além das ações reais do Admin. A identidade do comprador e o provedor permanecem controlados; não é homologação Auth/Efí.
- O teste de projeção deixou de semear uma fonte manual artificial. Ele normaliza os produtos comprados e comprova rollback de concessão, fonte financeira, fontes normalizadas, época e outbox, seguido de retry e replay sem duplicação.
- Revogação e restauração menores cortam o pagamento antigo. Um estorno real registrado depois conserva o snapshot manual anterior e seu prazo pedido; ele não recupera o prazo financeiro antigo.
- Kids e adulto conservam a visita permanente ao Mural sem direito de hosting. Também foram conferidos benefício ausente, falso explícito e revogação sem proveniência demonstrada.
- Os 128 produtos do contrato foram normalizados sem truncar, usando relógio de parede no lease financeiro real de quinze segundos. O cenário direcionado após a revisão levou 2.766 ms no ambiente local; isso não é benchmark de Railway nem garantia de latência de produção.
- Expirar a prova durante a aplicação reverte também as fontes normalizadas e sua outbox.
- Domínio final: 74 testes passaram, zero falhas, 5.335 asserções, cinco arquivos, incluindo a persistência de fontes e a composição reutilizável por captura.
- Regressões finais após a correção: Multiplayer com 117 testes passando, zero falhas, 558 asserções, 18 arquivos; Members com 2.879 passando, 834 pulados, zero falhas, 26.486 asserções, 427 arquivos. Gates pulados não foram contados como SQL executado.
- Typechecks completos finais de Members e Multiplayer passaram, incluindo o projeto separado dos testes Multiplayer. Biome conferiu os seis arquivos de código/testes sem erros, avisos ou mudanças. `git diff --check` passou.

Recibos: `.cache/mp13-real-normalizer-*.log`. Não há mudança de schema ou migration neste lote.

## Trabalho ainda exigido

A leitura da execução ainda precisa conferir a correspondência e a validade das dependências financeiras atuais, limitando a decisão a `sourceObservedAt + 15 s`, sem renovar a prova apenas pela passagem do relógio do leitor. A ação real do Admin ainda precisa disparar a reprojeção na própria unidade, sem esperar uma entrega financeira futura. Esta conferência manual em teste não se apresenta como essa reação automática.

Também faltam o consumidor financeiro completo, a concessão/revogação efetiva por origem em todos os caminhos, as primeiras concessões manuais, licenças e identidades de MP-14, os caminhos legados/síncronos e o plano de dados/benefícios para ativação. O evento novo do Funil continua em 503. Não publicar este checkpoint isoladamente ou usá-lo para declarar o recurso Multiplayer pronto.
