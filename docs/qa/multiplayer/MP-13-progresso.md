# MP-13: progresso do ciclo financeiro e da hospedagem

> Registro histórico de 01/12. A etapa foi concluída e revisada localmente em 03/12/2026; o estado atual e as evidências estão no [aceite MP-13](MP-13.md). As pendências abaixo descrevem aquele checkpoint, sem autorizar publicação isolada.

Data: 01/12/2026. Estado: **em andamento**. Não encerra o ciclo financeiro V2 nem autoriza promover o lote isoladamente. Não houve push, deploy, pagamento real ou alteração de dados de clientes.

## Estado atual consolidado

Para contratos novos já cumpridos, estão ligados os fatos financeiros atuais, benefícios congelados, histórico administrativo, fontes normalizadas e leitura de execução. A execução atualiza as fontes por transporte autenticado, com reserva durável, quatro trabalhos simultâneos, teto de doze segundos e cancelamento. O lease financeiro original continua limitado a quinze segundos. O Admin reage na própria transação, com invalidação de época e outbox; a leitura também recusa normalização atrás da auditoria atual. A política é V7, rede/kernel V1; o normalizador financeiro é V3. A revisão de capacidade recusa autoridade positiva de versões anteriores e de fontes explicitamente indisponíveis, mesmo com proposta positiva do normalizador atual.

Advertências nativas já são persistidas pelos consumidores canônicos antes de REVIEW. Sua captura não fornece hospedagem ou cauda individual; outro ciclo válido e uma restauração administrativa conservam suas próprias autoridades. Versão/hash do normalizador são conferidos na leitura e não podem regredir após a substituição. Checkpoints de [consumidores](MP-13-consumidores-da-revisao-financeira.md) e [projeção por captura](MP-13-revisao-por-captura-na-hospedagem.md) concluídos e revisados. Estorno externo integral, consumidor financeiro completo e primeira concessão continuam pendentes; MP-13 permanece aberto.

A [prova integral vinculada](MP-13-prova-integral-vinculada-a-fonte.md), a [leitura nativa](MP-13-leitura-nativa-do-estorno-integral.md) e a [conciliação local](MP-13-conciliacao-local-com-prova-monetaria.md) já estão ligadas e revisadas. A revisão de [crédito e dependências](MP-13-credito-reversao-e-dependencias.md) conserva dinheiro e auditoria, inclusive durante concorrência. A entrega externa integral ainda exige sua matriz integrada e de orçamentos; o contrato documentado de cartão não fornece os mesmos recibos Pix e não foi presumido como prova.

Ainda faltam primeira concessão/revogação financeiras completas, autoridades manuais iniciais, reconciliação legada, licenças e consumidor financeiro integrado. A homologação de toda a cadeia e a matriz de aceite continuam obrigatórias. Os detalhes atuais estão em [atualização na execução](MP-13-refresh-automatico-na-execucao.md), [reação administrativa](MP-13-reacao-administrativa-transacional.md) e [Admin na leitura](MP-13-conferencia-admin-na-leitura.md).

A [consulta inicial da fonte](MP-13-consulta-inicial-da-fonte.md) já permite conferir os fatos atuais antes de o chamador ter uma referência histórica. Não cria comprador nem acesso sozinha; prepara a ligação da primeira entrega.

Na primeira entrega, o [webhook](MP-13-webhook-da-primeira-entrega.md) e o [polling/checkout imediato](MP-13-polling-da-primeira-entrega.md) conferem a captura atual antes e depois de Auth. O [papel inicial comprovado](MP-13-primeira-entrega-funil-revisada.md) já conserva a identidade nativa/local e suporta recuperação fora de ordem, sem transformar o primeiro aviso em inicial. O [contexto autenticado](MP-13-contexto-da-resposta-financeira.md) fica separado do corpo e fixado entre as leituras. A composição conserva inscrições, troca e boas-vindas. A [recepção financeira de Members](MP-13-recepcao-financeira-composta.md) já liga HMAC, recibo completo, conta ativa, prova nova e primeira concessão atômica; a revisão também fixou o [titular do mini checkout](MP-13-titular-do-mini-checkout.md) contra reassociação de e-mail. Ajustes/retirada dos cursos, autoridade legada/manual, crédito e revisão integrada final continuam pendentes. O consumidor público de eventos financeiros continua em 503; MP-13 permanece aberto.

A revisão reproduziu uma falha de durabilidade na criação financeira quando a resposta se perde e a reserva HTTP expira. A correção está dividida em etapas no [recibo de durabilidade](MP-13-durabilidade-criacao-financeira.md). Estado, proteção SQL, produtores síncronos, worker assíncrono e criação da assinatura comum foram revisados com banco real. A primeira captura exige valor e data reais. Recuperação de Pix está ligada ao webhook e à reconciliação, com referência anterior ao envio e agendamento durável das consultas. Associação de boleto/assinatura pelos tokens e recebimento durável estão ligados e revisados em ambiente descartável. A fila guarda o aviso antes do GET e retoma leituras depois de uma queda, sem repetir criação. O [diagnóstico administrativo](MP-13-diagnostico-da-criacao-financeira.md) também está ligado e revisado: listas privadas, motivos finitos e releitura auditada sem recriar cobrança. Homologação do formato pago de boleto/Bolix, estorno externo e integração dos direitos continuam pendentes; isso não encerra a etapa financeira.

## Histórico dos checkpoints

A revisão financeira agora separa marcação manual, contestação e devolução observada em [sinais explícitos](MP-13-sinais-de-revisao-financeira.md). O [recibo Pix durável](MP-13-recibos-pix-duraveis.md) também está ligado: a rota guarda antes do ACK e o worker relê mesmo após o pagamento já deduplicado. A revisão operacional continua distinta da autoridade financeira; registrar essa incerteza na captura/diário e normalizá-la ainda é obrigatório antes de concluir MP-13.

As pendências citadas a seguir descrevem o estado de cada checkpoint quando ele foi registrado. O estado consolidado acima indica quais ligações já avançaram.

Código da correlação e do comprador: `eef78f698`. A evolução seguinte do período inicial e da fila está registrada em [períodos e recuperação](MP-13-periodos.md). O produtor versionado e a leitura da cabeça financeira atual estão em [fontes financeiras](MP-13-fontes-financeiras.md).

O encaixe da concessão na transação da inbox está registrado em [preparação transacional](MP-13-concessao-transacional.md). A normalização e o consumidor completo continuam pendentes.

A persistência da inbox e da cabeça financeira, inclusive com zero acessos e exclusão terminal, está registrada em [recibo financeiro de Members](MP-13-inbox-financeira.md). O fluxo real continua desabilitado até concluir a normalização e a projeção conjunta.

O cálculo dos períodos confirmados, lacunas e âncoras de compra está em [cobertura financeira](MP-13-cobertura-financeira.md). A ligação com benefícios, intervenções administrativas e projeção ainda não está concluída.

A aplicação da projeção, época e outbox no mesmo escopo do recibo financeiro está em [projeção transacional](MP-13-projecao-transacional.md). O cálculo da autoridade financeira atual e das fontes independentes ainda precisa ser ligado a esse escopo.

O registro explícito das alterações humanas, sem inferir intenção por status ou versão, está em [proveniência administrativa](MP-13-proveniencia-admin.md). Sua precedência no normalizador ainda precisa ser integrada.

A proteção SQL das fontes financeiras já registradas está em [fence dos escritores](MP-13-fence-escritores.md). Ela impede que um escritor antigo contradiga essas fontes; ainda não substitui a observação e a aplicação completas da primeira concessão.

O pedido exato de validade, separado do resultado e sem inventar o histórico, está em [intenção administrativa](MP-13-intencao-admin.md). A revisão também corrigiu a redução indevida de um acesso ativo ilimitado ao usar “Estender”.

A validação dos formatos antigos e novos com vínculo externo à matrícula está em [leitura administrativa](MP-13-leitura-admin.md). O resultado ainda precisa participar do cálculo completo da autoridade.

A gestão administrativa exige a transação de auditoria em todo construtor, conforme [transação obrigatória](MP-13-transacao-admin-obrigatoria.md). O serviço não mantém uma alternativa produtiva de escrita sem essa unidade.

A interpretação por matrícula com extensões, suspensões e lacunas está em [linha do tempo administrativa](MP-13-linha-do-tempo-admin.md). Sua combinação com capturas confirmadas, benefícios e fontes independentes permanece pendente.

A composição por captura com a autoridade administrativa está em [precedência financeira](MP-13-precedencia-financeira-admin.md). Ela evita restaurar dinheiro antigo depois de uma revogação; a aplicação transacional às fontes e aos acessos ainda precisa ser ligada ao consumidor real.

A normalização dos contratos novos já se liga à unidade financeira real em [normalização transacional](MP-13-normalizacao-transacional-real.md), usando registros gravados e sem fonte manual artificial no teste de projeção. Leitura com prova fresca, reação automática do Admin, concessão/revogação completa e consumidor público continuam pendentes.

A leitura já confere a cabeça financeira atual e limita a decisão à observação original, conforme [lease financeiro na execução](MP-13-lease-financeiro-na-execucao.md). O refresh autenticado automático e as demais ligações continuam pendentes; não há liberação pública isolada.

O transporte limitado e o serviço que vincula a atualização à compra e ao comprador estão em [transporte de refresh](MP-13-transporte-refresh-financeiro.md). A coordenação entre réplicas e a aplicação automática em Members continuam pendentes.

A entrada autenticada Members → Gateway → Funil está em [refresh S2S](MP-13-refresh-s2s.md), sem ampliar a rota privada de Payments. Coordenação, orçamento financeiro e aplicação automática continuam pendentes.

O orçamento de observação em Payments já está separado do checkout em [isolamento dos limites](MP-13-orcamento-refresh-financeiro.md). A coordenação distribuída e a aplicação automática ainda são obrigatórias antes de ativar consultas das partidas.

O cliente de Members já consulta a rota privada e revalida a resposta, conforme [cliente de refresh](MP-13-cliente-refresh-members.md). O leitor estrito e o pedido agora são compartilhados no Core; o adaptador ainda precisa da coordenação durável e da composição com a unidade financeira.

A reserva SQL durável, com duas conexões, prazo e proteção de token contra conclusão atrasada, está em [reserva de refresh](MP-13-reserva-refresh-financeiro.md). Ela mantém a rede fora dos locks e não renova direitos. Sua composição automática continua pendente.

A composição por fonte já liga reserva, autoridade e normalização pela unidade financeira real, conforme [refresh transacional](MP-13-refresh-normalizacao-compostos.md). Descoberta limitada de fontes e chamada automática pelos players continuam pendentes, junto dos demais aceites de MP-13.

A seleção limitada já identifica os benefícios originais e deduplica a fonte financeira em [benefícios e seleção](MP-13-beneficios-originais-e-selecao.md). A política V4 também impede que uma compra sem hospedagem vire indisponibilidade monetária ou aceite janela contraditória. A ligação automática e os demais aceites continuam pendentes.

O cancelamento recebido já atravessa os dois clientes e o handler do Funil. Em Members, resposta tardia não altera a cabeça financeira e libera sua reserva; ver [cancelamento do refresh](MP-13-cancelamento-refresh.md). A homologação da conexão interrompida em todos os ambientes continua exigida na revisão integrada.

A execução já aciona a atualização autenticada com lote limitado e agenda por fonte, antes de resolver a política atual; ver [atualização automática](MP-13-refresh-automatico-na-execucao.md). A revisão também corrigiu a [revalidação de instantes financeiros](MP-13-revalidacao-do-relogio-financeiro.md). Reação administrativa, concessão/revogação e consumidor completo ainda são obrigatórios.

Para contratos novos já cumpridos, a [reação administrativa transacional](MP-13-reacao-administrativa-transacional.md) liga matrícula, auditoria, fontes normalizadas, invalidação de época e outbox, sem renovar a prova monetária. Proteção de leitura contra Admin desatualizado, reconciliação legada/manual/institucional e consumidor completo continuam pendentes.

A [conferência administrativa na leitura](MP-13-conferencia-admin-na-leitura.md) também recusa fontes financeiras e manuais derivadas cuja normalização não acompanha a auditoria atual. A política é V5. As autoridades das fontes manuais iniciais, legadas e institucionais e o consumidor financeiro completo continuam pendentes.

Os benefícios congelados e a evidência de um candidato administrativo estão em [candidato de fonte](MP-13-candidato-admin.md). A revisão administrativa e a revisão normalizada de hospedagem são distintas; sua ligação ao consumidor completo continua pendente.

O armazenamento da versão atual, inclusive zero ou pendência, e seu histórico/outbox atômicos estão em [fontes normalizadas](MP-13-heads-normalizadas.md). A decisão de execução já usa os ponteiros atuais, conforme [leitura atual](MP-13-leitura-atual.md). A composição dos normalizadores e a prova financeira fresca continuam pendentes.

## Implementado e revisado

- A referência validada ao contrato aceito acompanha `payment.paid` e `payment.subscription_period_confirmed`. O produtor lê a metadata persistida pelo Payments, sem publicá-la inteira. Referência malformada é rejeitada antes de iniciar cobrança ou assinatura. A revisão seguinte corrigiu a conferência do dono: o Gateway re-assina como seu consumidor no Payments, que pode diferir de `FUNNEL_CONSUMER_ID`. Após verificar o webhook, ele atesta essa identidade em um header reservado, removido de toda entrada externa.
- Um aviso recupera a resposta de criação perdida usando o contrato salvo antes do RPC. ID, hash, tipo e fonte precisam corresponder. Referência ausente continua sendo legado; nula, inválida ou futura não vira legado.
- O comprador é resolvido no Auth com o contato congelado e vinculado uma única vez ao contrato. Há recibo de concessão por compra. Guards SQL impedem trocar conta, evidência de registro ou recibo. Os dados atuais do lead não decidem a renovação.
- Cada ciclo ganha fatura vinculada ao contrato original, sem substituir primeiro pagamento ou ponteiros de outra compra já paga. A assinatura exige período confirmado na fonte, sem calcular cobertura pelo relógio do consumidor.
- Falha no Members conserva comprador e contrato e permite reentrega. Os passos pós-concessão existentes precedem o recibo. O espelho do lead e as mensagens não decidem a propriedade.
- A confirmação síncrona usa o contato congelado. O pós-pagamento usa `paidPaymentId` quando o ponteiro de checkout já aponta para uma cobrança pendente.
- O cupom é contabilizado só na cobrança inicial. A fatura de renovação mantém o contrato original, com `couponCode` próprio nulo. O guard SQL distingue os casos.

Migrations do Funil: `0030_accepted_purchase_buyer` gerada, `0031_accepted_purchase_buyer_immutable` e `0032_accepted_purchase_cycle_coupon` customizadas. Migrations anteriores não foram reescritas. Nenhuma foi aplicada a staging ou produção.

## Evidência local

- Regressão Funil e Payments: **1.442 passaram, 25 pulados, zero falhas**, 228.960 asserções, 122 arquivos.
- PostgreSQL real do Funil: **sete passaram, zero falhas**, 52 asserções. Concorrência do comprador, negativas por SQL direto, recibo imutável, ciclos, primeiro pagamento e cupom apenas inicial.
- PostgreSQL real de Payments: **17 passaram, zero falhas**, 76 asserções. Pagamento e referência na outbox na mesma transação, rollback com falha injetada e retenção de eventos não commitados. O runner configurou `TEST_DATABASE_URL` só no processo filho, para banco descartável verificado.
- Recuperação e registro direcionados: **19 passaram, zero falhas**, 88 asserções. Foram reproduzidos antes da correção: referência ausente no evento, metadata inválida aceita, contato editado usado e cobrança pendente usada no pós-pagamento. Falha injetada após o recibo também confirmou que a reentrega conclui o espelho sem repetir a concessão avulsa.
- Typechecks completos Core e Payments passaram. Astro verificou 479 arquivos: **zero erros, zero avisos e 12 hints**. Build do funil concluído. Geração Drizzle sem diferenças, hashes preservados e journals/snapshots válidos em Multiplayer, Members, Hub e Funil.

As fontes são controladas e os dados são sintéticos. Não houve homologação Efí. Recibos em `.cache/mp13-*.log`.

Biome: 23 arquivos próprios limpos, sem avisos ou erros. `git diff --check` limpo. A integração na raiz compartilhada continua dependente do alinhamento Hub descrito em MP-11.

## Próxima parte obrigatória

1. **Período inicial na fonte.** Implementado e verificado no [lote seguinte](MP-13-periodos.md), incluindo primeira cobrança promocional, dedupe anterior, fila durável e pais cancelados/expirados. O aceite financeiro integrado ainda depende dos itens seguintes.
2. **Versão financeira por fonte.** Produtor, fence, snapshots, heads, outbox e leitura fresca implementados no [lote de fontes](MP-13-fontes-financeiras.md). O filho PAID sem ledger continua explícito; sua confirmação e seu estorno avançam a mesma fonte pai. Ainda falta conectar a normalização e o consumidor transacional de Members.
3. **Semântica.** `renewal-stopped` preserva cobertura paga, inclusive por cliente, Admin e troca de plano. `access-revoked` usa instante efetivo explícito. O endpoint legado `members/webhooks/subscription` corta imediatamente, mas o funil atual não encaminha automaticamente `subscription.canceled` para ele. Não inferir defeito publicado nem usá-lo como cancelamento normal V2.
4. **Inbox e projeção.** Evento, versão, hash, cobertura completa, resultado obsoleto/aplicado, projeção e outbox na mesma transação. Zero intervalos exige uma cabeça de versão persistida: procurar só a maior versão dos intervalos ressuscitaria a cobertura antiga. Mesmo evento/versão com conteúdo diferente deve falhar.
5. **Fontes independentes.** Compras, concessões manuais e licenças mantêm origem própria, sem assinatura fictícia. Licença escolar depende da autoridade de MP-14. Benefício aprovado não substitui licença, matrícula ou supervisão.
6. **Aceite.** Reordenação, falha antes/depois do commit, duas réplicas, estorno, revogação, restauração, exclusão e reentrega. Concluir sandbox/plano comercial de MP-12, alinhar a base Hub e fazer a revisão integrada antes de habilitar o fluxo.

## Produtores e consumidores conferidos

Payments grava agregado e eventos em `DrizzlePaymentRepository.save` e `DrizzleSubscriptionRepository.write`. O ledger `subscription_paid_cycles` é confirmado na escrita da assinatura. Pagamento filho e confirmação podem estar em transações diferentes. Cancelamento compartilha operação durável entre origens e emite eventos pela assinatura. Estorno confirmado grava estado e evento pela mesma outbox do pagamento.

`registerPaymentEventHandlers` mantém o fan-out antigo. O evento novo `entitlement_source.changed` vai somente ao dono, com dedupe pelo eventId da versão, sem inscrever outros consumidores na fonte. O Gateway valida a assinatura e atesta a identidade financeira. O funil ainda responde 503 a esse evento novo, sem marcá-lo como processado, até conectar a inbox versionada de Members. O remetente conserva o retry, inclusive após o teto normal e durante ausência de configuração do consumidor. Estes testes não substituem o restante.

## Reconciliação física e visitante em 01/12

O visitante derivado está vinculado à cobrança original e, quando recorrente, à fonte financeira pai. A [reconciliação física dos acessos](MP-13-reconciliacao-fisica-dos-acessos.md) acrescentou recibo corrente, FK deferida e guards de todo o conjunto. A revisão passou em 157 ensaios SQL e 3.029 testes completos de Members, seguida de 25 testes SQL específicos da concessão/visitante, com tipos e formatação conferidos. MP-13 permanece parcial e o evento público financeiro fechado.

Os leitores efetivos, originais nativos e a recuperação privada da oferta/comprador já estão ligados aos checkpoints posteriores. A [fila durável](MP-13-fila-financeira-duravel.md), o [worker limitado](MP-13-worker-financeiro.md), a [primeira entrega recuperada](MP-13-primeira-entrega-recuperada.md) e a [composição privada real](MP-13-composicao-privada-do-consumidor.md) foram implementados e revisados localmente. Notificações pendentes não criam conta nem permissão; atualizações e primeira concessão usam a unidade financeira existente. A composição real inicia/encerra o worker e compartilha os clientes autenticados; seu orçamento foi conferido sem ampliar a prova monetária. Faltam financiamento de crédito, ingresso/ativação do consumidor, matriz integrada final e qualificação histórica com autoridade original. Não habilitar o evento público com esses aceites ainda abertos.
