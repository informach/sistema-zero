# MP-13: durabilidade antes da criação financeira

30/11/2026. Subetapa em andamento, sem push, deploy ou efeito financeiro real. Não conclui MP-13; o progresso global permanece em 9/64.

## Reprodução e plano

Dois testes controlados reproduziram ausência de pagamento local durante a chamada de criação e duas chamadas ao provedor depois de perder a resposta e expirar a reserva HTTP. O provedor é fake; isso não afirma duplicação observada em produção. Essas reproduções passaram após a ligação das etapas 3/4 abaixo. A assinatura normal também já foi ligada; recuperação comprovada e diagnóstico continuam pendentes.

O [plano de correção](../../superpowers/plans/2026-11-30-durabilidade-da-criacao-financeira.md) separa estado, proteção SQL, caminhos síncronos, worker, assinatura/recuperação e revisão integrada.

## Etapa 1 revisada: estado e persistência

Pagamento e assinatura conservam `providerCreation` no próprio agregado, sem tabela financeira paralela. PREPARED não autoriza confirmação; iniciar registra execução e instante canônicos, UNKNOWN conserva a mesma execução e não pode reiniciar. O vínculo externo existente não pode ser trocado por outro. O domínio retorna cópias e recusa estado corrompido ou campos extras. O hash desconhecido só é representável para fila ASYNC legada, cuja admissão ainda dependerá da proteção SQL da etapa 2.

Migration `0034_provider_creation` foi gerada pelo Drizzle oficial: somente duas colunas JSONB nullable, sem default ou backfill. Mappers incluem INSERT, UPDATE e restauração, mantendo a exclusão do token de cartão. Nenhum produtor foi habilitado por este checkpoint.

Evidência: 235 testes de domínio, 628 assertivas; typecheck completo de Payments. PostgreSQL real descartável: 15 testes, 86 assertivas, incluindo o diário financeiro existente. As novas verificações provam persistência do estado e estabilidade da referência/outbox financeira quando só a operação muda. A assinatura continua PENDING com zero ciclos. O estado operacional não concede acesso nem liquidação.

Revisão identificou uma mudança involuntária na prioridade dos erros do agregado; corrigida para preservar a transição inválida já esperada pelos consumidores. Guards SQL e proteção contra worker antigo são a etapa seguinte. O defeito reproduzido não está declarado corrigido só pela existência das colunas.

## Etapa 2 revisada: proteção SQL

Migration customizada `0035_provider_creation_guards`, criada pelo gerador oficial, valida estrutura, transições e identidade financeira nos dois agregados. Execução, modo e hash são permanentes; confirmação precisa do ID externo. Mudança operacional de claim exige uma transição ASYNC PREPARED → EXECUTING no mesmo UPDATE. O SQL do worker antigo é recusado antes de ele obter o lote, incluindo linhas SYNC e legado sem preparação.

Legado só admite preparação ASYNC com hash explicitamente desconhecido, contador zero e nenhum claim anterior. Não aceita fabricar o hash original, preparar legado SYNC ou iniciar diretamente um registro NULL. Cartão e assinatura não entram no modo ASYNC. A leitura histórica permanece disponível.

Evidência: RED de três casos SQL antes do guard; depois, 21 testes em PostgreSQL descartável, 111 assertivas, incluindo o diário existente. Duas conexões competem pela mesma versão e só uma inicia. Injeção de falha da outbox reverte juntos a confirmação, o pagamento PAID e o ponteiro financeiro. Depois da retirada da falha controlada, o mesmo agregado confirma. Typecheck completo e 11 testes do novo domínio passam.

Na revisão, a primeira fixture de rollback não liquidava o pagamento, portanto corretamente não produzia mudança financeira. Corrigida para testar a confirmação junto de uma liquidação efetiva. Isso conserva a regra de que simples criação não altera dinheiro.

Limite de publicação: o guard protege o claim do worker antigo; não intercepta uma chamada de rede de um produtor síncrono antigo que ainda cria antes do primeiro INSERT. O rollout precisará drenar esses produtores antes da ativação. Ainda não houve deploy e os caminhos de criação não foram ligados. A próxima etapa é o produtor síncrono.

## Etapa 3 revisada: produtor síncrono

Pix, boleto e cartão agora gravam o rascunho, releem, iniciam a execução por CAS e só depois chamam o provedor. O token de cartão continua apenas na memória original da requisição; a restauração não precisa dele. Uma falha depois do commit do rascunho permite retomar a mesma fonte PREPARED, sem anunciar criação concluída. Uma falha depois do commit da permissão conserva EXECUTING/UNKNOWN, inclusive se o processo morreu antes de enviar.

A identidade e o hash do pedido sobrevivem à limpeza das reservas HTTP. Reutilização com outro hash é conflito e nunca retorna o resultado antigo nem anuncia `not_started`. Resposta perdida devolve a identidade PENDING para consulta; não declara pagamento. A resposta tardia relê o agregado e conserva pagamento/estorno já confirmados, em vez de sobrescrever uma versão mais nova. Falha de gravação do diagnóstico mantém a fence EXECUTING.

As duas reproduções originais passaram. A revisão corrigiu a própria observação do teste para afirmar fora do callback, impedindo que uma recuperação capturasse por engano a asserção. O fake agora conserva unicidade consumidor/chave e retirada do token como o repositório real.

## Etapa 4 revisada: worker assíncrono

O claim usa SKIP LOCKED e grava EXECUTING permanentemente na mesma transação antes de devolver o lote. Só admite ASYNC/PREPARED sem claim prévio ou fila legada comprovadamente nunca reivindicada; o hash legado continua NULL. SYNC e legado anteriormente reivindicado são excluídos. Execuções iniciadas nunca retornam à seleção após timeout, crash ou passagem do relógio.

O worker relê o pagamento na resposta, mantém resultado terminal concorrente e conserva UNKNOWN diante de resposta perdida. Não converte incerteza em FAILED. Foram retirados os parâmetros de repetição `CHARGE_MAX_ATTEMPTS` e `CHARGE_CLAIM_STALE_MS`, incluindo parser, composição, exemplo de ambiente e documentação; valores antigos presentes no ambiente não comandam mais esse worker. Não há variável nova a cadastrar.

Evidência desta integração: revisão final dos quatro arquivos de aplicação com 60 testes, 235 assertivas, incluindo idempotência e worker; suíte completa de Payments com 545 testes aprovados e 260 SQL opcionais pulados, sem falhas. Typecheck completo passou. Separadamente, PostgreSQL real descartável aprovou 26 testes, 138 assertivas, incluindo produtores reais, limpeza SQL da idempotência, dois claims concorrentes, legado e reinício após perda de resposta de boleto. As asserções de domínio não representam pagamento real ou homologação com Efí.

O teste antigo que esperava recriar depois de um erro/TTL foi corrigido para exigir a conservação da fonte incerta. A revisão síncrona ocorreu antes da ligação do worker; o checkpoint de código é conjunto para manter compatibilidade com a preparação ASYNC. Assinatura normal, associação comprovada por notificação e diagnóstico operacional continuam na etapa 5. MP-13 e as demais etapas do Multiplayer permanecem em andamento.

Verificação dos consumidores deste checkpoint: 9.494 testes aprovados, 1.123 SQL opcionais pulados, 528.252 assertivas em 891 arquivos. Nenhuma falha. Os testes SQL específicos rodam separadamente em banco descartável; os skips gerais não são apresentados como conferência de banco.

## Etapa 5, primeiro checkpoint revisado: assinatura normal

Duas novas reproduções vermelhas confirmaram ausência de assinatura local no envio e repetição após perder a resposta/expirar a reserva. O caminho normal agora grava a permissão e o hash originais antes do one-step. Rascunho PREPARED retoma a própria identidade e o plano que já estava gravado; execução incerta não volta ao provedor. Conflito depois da limpeza HTTP permanece conflito. Resposta tardia relê e conserva cancelamento já confirmado.

Os fluxos promocionais e de crédito mantêm seu protocolo anterior de preparação/ativação; não recebem uma segunda execução nem repetição do token. O fake conserva a mesma unicidade de assinatura do banco. O retorno continua respeitando o contrato existente: `firstPayment` é fornecido quando a resposta de criação o expõe, sem deduzir a primeira captura do último ciclo em consultas posteriores.

Evidência: 550 testes da suíte de Payments, 264 SQL opcionais pulados, 1.725 assertivas; typecheck completo. Em banco descartável, 46 testes e 238 assertivas nos arquivos de criação, diário e atomicidade de outbox. Incluem perda de resposta da assinatura normal e confirmação do filho efetivo com ledger no snapshot financeiro. Não executam cobranças reais. Recuperação por dados comprovados do provedor e diagnóstico administrativo ainda estão pendentes nesta mesma etapa 5.

### Achado adicional da revisão: total diferente na resposta do cartão

Um teste vermelho reproduziu o avulso marcado PAID quando a resposta do provedor trazia total diferente do valor solicitado. O serviço agora conserva o ID externo, registra `amountMismatch` pelo caminho diagnóstico existente, salva PENDING e não emite `payment.paid`. Confirmação da criação continua significando somente vínculo externo, sem provar pagamento. Suíte de Payments: 551 testes, 264 opcionais pulados e 1.728 assertivas, sem falhas. A conferência estrita de detalhes e recuperação da primeira cobrança de assinatura continua exigida na etapa 5; não estender a prova do teste avulso a esse outro fluxo.

## Etapa 5, leitura estrita revisada

O [detalhamento de recuperação](../../superpowers/plans/2026-11-30-recuperacao-da-criacao-financeira.md) divide associação, recebimento durável e diagnóstico. Sua etapa A está revisada: `ProviderCreationReader` oferece somente consultas; o gateway implementa GETs com parsers próprios, IDs explícitos e valores exatos. Caminhos de associação e recebimento ainda não estão ligados.

Os parsers recusam identidade ausente/divergente, números inseguros, centavos ou quantidade fracionários, principal inconsistente no cartão, método/moeda divergentes e datas inválidas. Boleto conserva o principal dos itens sem confundir encargos com preço do produto. Referência/método/data ausentes são NULL explícito; o leitor não inventa a data do pagamento nem busca a última linha do histórico para preenchê-la. O tipo `paidAt: Date | null` exige tratar essa ausência antes de usar a assinatura opcional de `markPaid`. Pix com evidência de devolução não recebe prova positiva de cobrança limpa; precisa do caminho de conferência de estorno.

A revisão corrigiu o tratamento do horário fracionário sem fuso para manter São Paulo também em processo UTC. IDs grandes que vieram como string conservam os dígitos; número JSON já inseguro é recusado. Referências de consulta inválidas são barradas antes de qualquer rede. O fake exige configurar observações explicitamente: não promove o seu status PAID padrão a evidência financeira nova.

Evidência: 560 testes da suíte Payments, 264 SQL opcionais pulados, 1.797 assertivas e typecheck completo. Sete testes específicos de parser também passaram sob `TZ=UTC`. Dois testes com clientes HTTP reais e fetch controlado verificaram os três GETs, recusa de ID/método e ausência de POST de criação. Não são chamadas à Efí real nem homologação completa da cadeia.

A documentação oficial informa que consultar o token já confirma seu recebimento. O código atual não persiste o token antes dessa consulta; por isso o restante da etapa exige fila durável por geração, em vez de supor reentrega externa. O cancelamento atual já mantém o pedido pendente quando não existe ID externo; não foi substituído por cancelamento local fictício.

## Etapa 5, associação de identidade revisada isoladamente

`RecoverProviderCreationService` usa apenas `ProviderCreationReader`, sem capacidade de POST. Confere fonte/execução já iniciada, identidade local, provedor, valor, moeda, método, referência e, na assinatura, plano e periodicidade originais. Releitura e CAS preservam a associação concorrente. Fonte PREPARED ou legado sem execução não são convertidos em criação presumida. Um pagamento de ciclo não é associado pelo caminho avulso.

O serviço somente confirma o vínculo e conserva PENDING, sem PAID, ativação ou contador de ciclos. Resposta inválida recebe motivo tipado de conferência; indisponibilidade é propagada para nova leitura, e leitura vencida exige nova consulta. Não depende de contato, preço atual de catálogo ou primeiro/último elemento do histórico.

Revisão: 17 testes de aplicação, 103 assertivas, incluindo os três métodos, campos divergentes, ausência de envio, resposta vencida e estorno concorrente. Um mutante retirando a comparação do valor foi recusado pelos três casos; a guarda foi restaurada e os 17 passaram. PostgreSQL real: 16 testes, 78 assertivas no arquivo de criação. Duas conexões leem fora de locks de rede, somente uma associa e a outra reconhece o vínculo; o estado permanece PENDING, sem evento pago ou nova versão financeira.

Este checkpoint não conclui a etapa B: reserva prévia do txid nos produtores, recuperação pelos handlers, confirmação estrita do primeiro ciclo, fila de notificações e diagnóstico ainda serão ligados. A configuração de observações no fake é explícita; a prova SQL é de identidade/atomicidade, sem usar uma matrícula de teste como autorização real.

## Etapa 5, recibo inicial e reconciliação revisados

Dois testes vermelhos reproduziram a assinatura comum contando o primeiro ciclo PAID mesmo com valor divergente ou data ausente na fonte. `confirmInitialCharge` agora conserva o pai e o filho PENDING antes da consulta estrita do ID efetivamente devolvido pela criação. Só grava PAID depois de conferir ID, método, moeda, valor e data; depois confirma o ledger pelo `recordPaidCycle` canônico. Não seleciona a primeira cobrança pela ordem do histórico. Falha de consulta conserva a identidade para acompanhamento; releitura preserva estorno ou outro resultado concorrente.

A revisão encontrou que os caminhos seguintes poderiam desfazer essa proteção usando o leitor histórico. O handler de ciclos dos pais com criação durável e a reconciliação dos novos avulsos passam pelo leitor estrito `readSettlementCharge`, que não entrega PAID com data ausente. O teste negativo passou também pela notificação e pela reconciliação configurada. O teste positivo demonstrou que a reconciliação do filho chama o handler canônico e conta o ciclo apenas uma vez.

O worker genérico não confirma um pagamento de assinatura por conta própria. A composição resolve o pai real, confere consumidor/provedor e delega ao handler do ciclo. Ausência desse handler mantém a cobrança pendente com diagnóstico; não existe fallback que declare o filho pago sem o ledger. Promoção/crédito conservam sua reserva de ativação; a qualificação dos seus contratos V2 continua na integração pendente.

As observações do fake são conservadas após uma criação efetivamente simulada, ou configuradas explicitamente nos testes de faturas emitidas pelo provedor. Consultar um ID arbitrário continua sem produzir prova automática. Isso não qualifica a cadeia real com a Efí.

Evidência: 49 testes SQL reais, 255 assertivas, nos arquivos de criação, diário e atomicidade de outbox. Os novos casos de valor divergente/data ausente mantêm filho PENDING, contador/ledger zero, nenhuma captura financeira e nenhum evento pago. Typecheck completo de Payments passou. Verificação ampliada: 9.529 testes aprovados, 1.128 opcionais pulados, 528.455 assertivas em 893 arquivos, sem falhas. Os pulos não são contados como prova SQL.

Este lote ainda não conclui MP-13: faltam ligar reserva e recuperação de txid, associação no recebimento de notificações, retomada durável do token, diagnóstico e consumidor completo de direitos. O progresso global permanece em 9/64 e não houve push/deploy.

## Etapa 5, recuperação de Pix e agendamento de leitura revisados

Produtores síncrono/assíncrono gravam a referência Pix antes da chamada. A adoção legada conserva essa referência sob a execução permanente; se houver crash entre o claim e esse registro, a reconciliação parte do UUID real e consulta sua referência determinística, sem reenviar. Uma referência de outra fonte, mesmo com valor igual, é recusada. O domínio impede trocar uma referência reservada na confirmação.

Webhook Pix e reconciliação usam o serviço de associação. Somente depois do vínculo fazem a leitura estrita da liquidação; ausência de recuperação configurada ou de data efetiva mantém PENDING. O vínculo por si não emite pagamento nem altera a versão financeira. A leitura conserva instruções efetivamente informadas pelo provedor: copia e cola/localização Pix, vencimento calculado somente do calendário original, linha digitável e PDF HTTPS do boleto. Ausência não vira instrução fictícia; vencimento civil de boleto não vira um instante presumido.

A revisão reproduziu no PostgreSQL um problema adicional: com lote de uma cobrança, uma fonte antiga sem resposta impedia a conferência de outra válida nos ciclos seguintes. A migration gerada 0036 acrescenta coluna operacional nullable e índice. A seleção registra a tentativa com relógio PostgreSQL em transação curta SKIP LOCKED; as leituras seguintes respeitam o intervalo e a fila avança. Não altera versão, snapshot financeiro ou updatedAt do negócio, não mantém locks durante o GET e não concede outro envio. Duas conexões selecionaram cinco fontes sem sobreposição e sem alterar o diário.

Evidências revisadas: RED das instruções ausentes e do bloqueio dos lotes; seis testes de recuperação Pix pela aplicação; API autenticada com resposta perdida, webhook repetido e polling da mesma compra; 53 testes no PostgreSQL descartável e 285 assertivas nos arquivos de criação, diário e atomicidade do outbox. Suíte Payments: 590 aprovados, 271 opcionais pulados, 1.989 assertivas, sem falhas. Typecheck completo de Payments e Biome passaram. Verificação ampliada: 9.539 aprovados, 1.132 opcionais pulados, 528.533 assertivas em 894 arquivos, sem falhas. Testes opcionais pulados não são prova SQL.

Revisão deste checkpoint encerrada; etapa B geral continua aberta para boleto/assinatura pelos tokens e qualificação de promoção/crédito. Recebimento durável, diagnóstico e consumidor completo dos direitos continuam pendentes. Não houve chamada à Efí real, push, deploy ou mudança em cliente. Progresso global permanece 9/64.

## Etapa 5, prova dos recibos de cartão e promoção/crédito revisada

A revisão seguinte reproduziu cartão avulso declarando PAID a partir do one-step sem a data real, inclusive com leitura atual ausente, valor divergente ou estorno já informado na fonte. O produtor agora conserva o vínculo antes do GET, usa o leitor estrito e relê a compra antes de aplicar a liquidação. A observação também precisa continuar válida depois da releitura local: um teste reproduziu o atraso de quinze segundos nesse ponto. Uma resposta paga anterior não sobrescreve um estorno concorrente. Sem prova suficiente, a mesma compra continua PENDING para acompanhamento, sem outro POST.

No handler canônico, referência de compra V2 também exige a leitura estrita quando o pai usa o protocolo promocional/crédito, sem `providerCreation`. Esse protocolo não foi embrulhado em outra reserva. A primeira cobrança com data ausente, total divergente ou estorno na fonte permanece PENDING, com zero ciclos/capturas novas. No crédito, incerteza conserva UNKNOWN e a captura original protegida; prova válida registra APPLIED e o pagamento com a data observada. Retomar a configuração não repete preparação/ativação nem acrescenta pagamento duplicado. O fake só oferece essa observação após a ativação efetivamente simulada; os testes de período já registrado fornecem sua própria fonte explícita.

Revisão concluída deste trecho: os testes vermelhos de data/valor/estado e atraso local passaram após as correções. PostgreSQL descartável: 62 testes e 359 assertivas nos arquivos de criação, diário e outbox, incluindo cinco casos de cartão avulso e quatro de promoção V2. Verificam dinheiro, ledger e eventos com os repositórios reais. Payments: 603 aprovados, 280 opcionais pulados, 2.062 assertivas, sem falhas; typecheck completo e Biome limpos. Suíte ampliada: 9.552 aprovados, 1.141 opcionais pulados e 528.606 assertivas em 894 arquivos, sem falhas. Os pulos não são contabilizados como testes SQL executados.

Continua pendente a associação pelo token de boleto/assinatura, seu recebimento durável, diagnóstico e consumidor de direitos. Este checkpoint não conclui MP-13 nem qualifica o deploy público. Sem chamada à Efí real, push, deploy ou escrita em cliente; progresso global 9/64.

## Etapa 5, projeção dos candidatos de notificação revisada

O parser histórico descartava `custom_id` e entradas que tinham apenas assinatura, impedindo recuperar uma criação cuja resposta se perdeu. O adapter agora usa uma única projeção tipada e limitada do histórico autenticado: IDs reais, candidato local e conflito explícito de referência/pai. Uma entrada somente de assinatura conserva o pai sem inventar cobrança. O parser não seleciona primeiro/último evento para desempatar referências; o vínculo futuro ainda exige o GET de detalhe e sua conferência completa. Status, datas, mensagens e valores do token não entram na liquidação.

IDs ausentes, inseguros/fracionários ou contraditórios, formato inválido, referências inválidas e histórico acima de 4.096 entradas recebem `ProviderCreationEvidenceError`, sem corpo bancário no erro. Token de consulta aceita segmento limitado alfanumérico, hífen e sublinhado, incluindo o UUID documentado; caminhos, query, controles e excesso de tamanho são recusados antes da rede. O cliente também codifica o segmento. Os exports históricos dos parsers delegam ao mesmo código, sem manter um leitor paralelo permissivo.

Revisão: RED de perda da referência reproduzido e corrigido; testes cobrem formato documentado, identidade sem cobrança, conflito independente da ordem, campos inválidos/limites e token inválido antes do GET. Suíte Payments: 610 aprovados, 280 opcionais pulados e 2.116 assertivas, sem falhas. Typecheck completo de Payments, Biome e whitespace limpos. Este delta só muda contratos/leitura da resposta e não exige uma nova migration ou prova SQL; a última conferência real do banco está registrada no checkpoint anterior.

O parser não conclui a associação dos handlers nem o recebimento durável do token. A ligação produtiva continua pendente da fila e revisão integrada; sem chamada à Efí real, push ou deploy. MP-13 continua aberto, 9/64 no progresso global.

## Etapa 5, propriedade da identidade externa revisada

Dois testes vermelhos reproduziram uma associação indevida: editar a referência na fonte poderia anexar à nova compra uma cobrança/assinatura já vinculada a outro registro local. A recovery agora consulta o vínculo existente antes da associação. A migration gerada 0037 garante a unicidade de provedor/ID nas tabelas de pagamento e assinatura. Depois de conflito, o perdedor relê o vínculo efetivo e conserva a própria fonte em conferência; não transfere o identificador. Ausência de ID externo continua permitida nos rascunhos.

Duas conexões disputaram fontes diferentes sob observações com referências distintas, simulando metadado editado entre as leituras: apenas uma associação comitou, a outra retornou PROVIDER_MISMATCH. Ambas conservaram seus dados e versões financeiras, sem dinheiro/ativação/evento pago. Outro teste executou os comandos SQL oficiais de 0037 sob savepoint com duplicidades legadas explícitas; a criação do índice falhou, ambos os registros e índices anteriores permaneceram, e o rollback da fixture restaurou o schema atual. Isso prova recusa/atomicidade do DDL, não uma auditoria de dados reais nem um upgrade de produção. As contagens prévias de duplicidades estão no CLAUDE do pacote e continuam obrigatórias antes do rollout.

A suíte SQL completa revelou fixtures que reutilizavam o mesmo ID bancário em assinaturas distintas. Elas agora usam IDs próprios, mantendo cancelamento, troca de cartão e isolamento de usuários. Encontrou também um teste de leitura tentando gravar recibo de outro consumidor por um writer que já o recusa: o teste agora verifica essa recusa e insere a linha legada inválida explicitamente para conferir o filtro de leitura, sem enfraquecer o writer financeiro.

Revisão concluída: 241 testes SQL aprovados, 1.107 assertivas, sem falhas, em 19 arquivos. Cinco opcionais da audiência comercial exigem seu banco loopback próprio (`BUSINESS_AUDIENCE_TEST_DATABASE_URL`) e não foram executados por esse harness; não são prova de backfill. Payments sem banco: 612 aprovados, sem falhas; as verificações opcionais de banco ficam puladas nessa execução. Typecheck completo de Payments, Biome e whitespace limpos. Suíte ampliada: 9.561 aprovados, 1.145 opcionais pulados e 528.664 assertivas em 895 arquivos, sem falhas.

Este checkpoint fecha a proteção da identidade, antes da ligação dos handlers recuperadores. Recebimento durável, diagnóstico e integração completa dos direitos continuam pendentes. Não houve auditoria/alteração em banco real de usuário, chamada à Efí real, push ou deploy. MP-13 segue aberto; progresso global 9/64.

## Etapa 5, descoberta pelo detalhe atual revisada

A notificação documentada pode não trazer referência local. A recovery agora reconhece um vínculo já existente ou consulta o detalhe atual do ID externo, sem procurar por contato/preço/plano. `observeInvoiceCharge` permite descobrir o método real de boleto/cartão por GET, sem adivinhá-lo. Referência UUID ausente/inválida fica em conferência. A primeira leitura só fornece um candidato; outra leitura fresca faz a associação com todas as guardas de origem, execução, valor, moeda, método, plano e propriedade já revisadas. Descoberta de assinatura não ativa o pai nem conta dinheiro.

Revisão: 27 testes de recovery, 134 assertivas, incluindo referência/plano alterados entre descoberta e associação, referência ausente, vínculo existente e indisponibilidade distinta de evidência inválida. Clientes HTTP reais com fetch controlado verificaram quatro GETs e nenhum POST de recurso, incluindo o novo leitor sem método previamente conhecido; caminho inválido é recusado antes da rede. Payments: 620 aprovados, 284 opcionais pulados e 2.149 assertivas, sem falhas. Typecheck completo, Biome e whitespace limpos. Não houve mudança de persistência neste delta; a prova SQL de associação e unicidade permanece no checkpoint anterior.

Esta revisão isolada não encerra a ligação dos handlers nem o recebimento durável. Sem chamada à Efí real, push, deploy ou escrita em cliente. MP-13 continua aberto, progresso global 9/64.

## Etapa 5, handlers de associação e resultado por recibo revisados

Os handlers agora recuperam a identidade de boleto/cartão e assinatura antes da liquidação. Uma notificação só de assinatura pode vincular o pai, conservando PENDING e zero ciclos; a cobrança efetiva passa pelo handler canônico. Um ciclo já conhecido continua pelo vínculo ao pai mesmo que o token omita a assinatura. Ausência desse handler conserva conferência, sem marcar filho pago por atalho avulso. O primeiro ID não é adivinhado de um histórico recuperado.

O resultado distingue COMPLETE, RETRY e REVIEW. Uma reserva ocupada do inbox não é conclusão: `isProcessed` consulta a conclusão real. Falha de item conserva retry mesmo que outro item já tenha pago; a repetição não duplica eventos. Leitura expirada tem erro próprio e volta para retry. Valor divergente conserva a notificação sem consumi-la como sucesso, permitindo outra leitura realmente qualificada. Estorno externo recebe REFUND_REQUIRES_REVIEW, sem inferir reembolso integral nem apagar a captura; sua integração à autoridade financeira continua parte da revisão final.

A revisão reproduziu e corrigiu três falhas: filhos podiam retentar associação de um pai bloqueado; uma referência já presente no token não era comparada ao detalhe atual; e a projeção misturava referência da cobrança com referência da assinatura. Pai não concluído agora bloqueia seus filhos nesse recibo, referências disponíveis precisam corresponder e cada entidade conserva seu próprio escopo.

Evidência: 46 testes e 246 assertivas no conjunto recovery/notificações/projeção de escopo. PostgreSQL descartável: 67 testes e 419 assertivas em criação, diário e outbox, incluindo perda de resposta dos três meios, inbox ocupado/expirado e recuperação de assinatura seguida de um único ciclo no ledger. Payments sem banco: 634 aprovados, 285 opcionais pulados e 2.220 assertivas, sem falhas. Suíte ampliada: 9.583 aprovados, 1.146 opcionais pulados e 528.764 assertivas em 896 arquivos, sem falhas. Typecheck completo de Payments, Biome e whitespace limpos.

O port da fila e seus resultados estão definidos; a fila, worker e ACK anterior ao GET ainda não estão implementados neste checkpoint. A composição privada já fornece a recovery aos handlers, mas não pode ser publicada isoladamente. Homologação do formato de boleto pago/Bolix na fonte, diagnóstico, estorno externo e consumidor completo de direitos permanecem pendentes. Sem chamada à Efí real, push, deploy ou alteração de cliente. MP-13 aberto, progresso global 9/64.

## Etapa C de recuperação: recebimento durável revisado

A migration oficial gerada 0038 cria somente a fila operacional `payments.provider_notification_requests`. Guarda o token de notificação antes de qualquer GET; não guarda token de cartão nem autoriza envio financeiro. A rota só devolve recebimento bem-sucedido depois do commit. Falha de persistência produz 503 com erro saneado, sem causa/parâmetros SQL que possam expor o token. Autenticação, limite de entrada e resposta de teste vazio existentes foram preservados.

Cada chegada incrementa a geração, mesmo se o mesmo token estava concluído ou em conferência. Claim em transação curta usa SKIP LOCKED, UUID próprio por linha, geração reivindicada persistida e relógio SQL. Renovação e conclusão exigem essa identidade e lease ainda vivo; uma geração recém-chegada não pode ser reconhecida pelo executor antigo. COMPLETE avança somente a geração efetivamente lida. RETRY usa backoff até uma hora; REVIEW conserva o registro sem repetição automática até outra chegada ou futura ação auditada. Retenção só exclui concluídos antigos, nunca pendências ou conferências.

O worker inicia na composição real e drena ao parar. Polling de 1s, lote de 20, concorrência 2, lease de 60s e renovação de 20s. Reivindica somente lugares disponíveis, para não gastar a reserva esperando outra leitura. Queda depois do GET retoma a leitura do mesmo token. Perda do ACK depois do commit pago também retoma sem outro evento nem outro POST financeiro. Falhas por item continuam representadas pelo resultado agregado do handler canônico.

Revisão e provas: 252 SQL aprovados, cinco opcionais da audiência comercial pulados pelo requisito de banco próprio, 1.219 assertivas em 20 arquivos. Reforço posterior da janela entre pagamento comitado e conclusão da fila: 46 SQL e 330 assertivas em dois arquivos, sem falhas. Aplicação/HTTP verificaram persistência anterior à consulta, falha de banco sem GET, boleto/cartão/ciclo pelo worker, renovação perdida, shutdown e erro de conclusão. Suíte ampliada: 9.595 aprovados, 1.158 opcionais pulados, 528.808 assertivas em 898 arquivos, sem falhas. Typecheck completo de Payments, Biome e whitespace limpos. Logs `.cache/mp13-notification-queue-*.log`; testes só usam dados/fontes controlados.

Etapa C fechada no código privado; diagnóstico da etapa D, homologação de boleto pago/Bolix na fonte, estorno externo e consumidor financeiro completo permanecem pendentes. Não houve consulta Efí real, push, deploy, cobrança real ou alteração em cliente. MP-13 continua aberto, progresso global 9/64. A migration 0038 deve preceder o binário novo; este lote ainda não pode ser promovido isoladamente.

## Revisão integrada: marcação manual não é dinheiro recebido

A [documentação primária de estados da Efí](https://dev.efipay.com.br/docs/api-cobrancas/status/) distingue `paid` de `settled`: o segundo é uma confirmação manual. A revisão reproduziu três casos em que o leitor estrito aceitava data dessa marcação como prova de recebimento. Agora `settled` conserva identidade/método/principal, mas nunca oferece `paidAt` qualificado; uma entrada manual no histórico também não fornece nem conflita com a data de um pagamento posterior realmente identificado como `paid`. O leitor de liquidação continua recusando prova sem data efetiva, sem marcar PAID, inferir agora ou reenviar criação. Os leitores históricos não foram reescritos por esse ajuste.

Prova SQL com o parser real, recovery, fila/worker e diário reais: boleto e cartão com criação incerta são associados ao mesmo ID, permanecem PENDING, conservam notificação REVIEW e zero capturas/eventos pagos. Uma notificação posterior com `paid` e data própria liquida a mesma compra exatamente uma vez. Nenhum POST de recurso é feito. A fixture usa ID numérico distinto por fonte; o primeiro ensaio reutilizava 391 entre os dois casos e o inbox corretamente impediu reutilizar o evento consumido. A correção foi na fixture, sem apagar dedupe ou relaxar a regra financeira.

PostgreSQL descartável: 38 testes e 292 assertivas, sem falhas. Payments sem banco: 651 aprovados, sem falhas; testes opcionais SQL pulados nessa execução. Typecheck e Biome do ajuste limpos. Logs `.cache/mp13-manual-settled-*.log`. O diagnóstico administrativo já foi fechado em recibo próprio. Homologação do detalhe efetivamente pago de boleto/Bolix, detecção de estorno externo e integração dos direitos permanecem pendentes; progresso global 9/64, sem deploy ou chamada financeira real.
