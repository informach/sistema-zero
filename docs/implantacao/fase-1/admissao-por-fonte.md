# P1-02 — admissão por fonte e capacidade

Estado do código em01/12: c16aa05ef compõe criação por fonte e admissão no
worker. A coordenação corrigiu a consulta de fontes e a janela D2 em
[ajustes de fontes](ajustes-fontes-perfis.md). O aceite continua aberto.
Auth/Members efetivamente implantados ainda eram d560c24ac na conferência de
01/12; composição publicada não comprova ativação operacional nem autoriza
dispensar a qualificação dos produtores. As seções abaixo preservam o histórico
das unidades preparadas. Detalhes em [materialização](materializacao-infantil.md)
e [tentativas](tentativas-admissao.md).

## Cancelamento terminal no produtor Members

Contrato Core próprio recebe operação de cancelamento e comando original de
reserva. POST privado `/members/internal/profile-admission/reservations/cancel`
usa o mesmo token/guarda e DI reais, sem Gateway. Corpo estrito, recibo privado
correlacionado e distinção409/503 permanecem iguais ao protocolo de reserva.

O produtor cancela antes/depois da reserva, usando o ledger e o contador existentes.
A nova tabela profile_reservation_cancellations prende IDs e hash originais ao
recibo de cancelamento, sem documento pessoal nem alocação fictícia. Reserve,
applySource e alocação comum respeitam a terminalidade; locks de alocação globais
cobrem fontes diferentes. Cancelar a criação pendente libera apenas sua reserva,
mesmo se a fonte expirou/revogou; não revoga grants ou outras vagas. ADR005 detalha.

SQL40/178 passaram na rodada final, incluindo disputa real entre fontes; revisão independente
P2namespace corrigida com RED0/2→GREEN e confirmada (reviews-017). A tabela0185_heavy_prima
foi gerada pelo CLI, sem alterações/índices em tabelas ativas ou backfill. Preflight
readonly00:19UTC confirmou o nome livre nos dois ambientes e dependências presentes
no staging. Há divergência do watermark de produção documentada em
`reconciliacao-journal-members.md`; a promoção permanece fechada até o ensaio e
reconciliação completos. Sem DDL remoto manual neste bloco.

Consumidor de cancelamento, intenção de compensação Auth, worker e UX continuam
abertos. O RPC não foi ligado a um cancelamento público ou a perfil pronto.

## Estado atual da preparação Auth

O escritor local canônico já conserva perfil pending, custódia, aceite/autoridade
iniciais reais, fonte/revisão, allocationId/reservationOperationId e o job existente
atomicamente. Replays não criam outro perfil ou IDs remotos. O worker legado está
cercado para não concluir esses perfis. SQLnovo13/53, regressão familiar185/865,
admissão legada20/86 e unit12/46 passaram; revisão independente sem novos achados.
Migration0043 foi gerada pelo CLI e ainda aguarda qualificação remota. O escritor
não tem DI/rota pública e não chama Members. Idade declarada já foi integrada na
mesma transação com política real e insuficiência preservada (SQL18/73+regressão48/220).
Worker canônico, cancelamento/liberação e UX continuam abertos. Detalhes e preflight:
`responsabilidade-inicial.md`. As seções seguintes conservam o protocolo completo.

Implementação em andamento. A assinatura familiar não é condição universal: uma biblioteca, jogo, ingresso ou bolsa com capacidade própria pode financiar a criação/admissão. O desenho não concede Jornada, ferramenta livre ou social por ter criado um perfil. Cada recurso continua dependendo de seu direito positivo.

## Protocolo

Auth conserva a identidade infantil e a intenção durável de criação. Members conserva a fonte confirmada, a revisão, sua capacidade e a alocação. O responsável seleciona a fonte explicitamente; Auth deriva a família/custódia e o ator atual. O navegador não comprova esses fatos. Família financeira e responsabilidade pela criança continuam distintas.

A intenção fixa perfil, fonte/revisão, allocationId e operationId antes dos efeitos remotos. Members reserva uma alocação no mesmo ledger de capacidade usado pelas licenças; não há segundo contador nem aumento do teto de outra fonte. Transações locais terminam antes de qualquer HTTP. Falha de resposta mantém a intenção e seus IDs, permitindo retomar sem criar outra criança nem ocupar outra vaga.

Reserva de capacidade não é autorização de estudo. Auth mantém pending até confirmar reserva e materialização pedagógica. Revogação, revisão da fonte, capacidade esgotada ou custódia encerrada impedem confirmar indevidamente. Em falha transitória, a mesma intenção é repetida; cancelamento confirmado libera sua alocação por operação durável, sem apagar a trilha. Não usar lease temporário sem protocolo de confirmação que possa liberar a vaga enquanto um perfil pronto a utiliza.

## Reserva no Members

O contrato interno recebe LearnerIdentity com custódia familiar, referência da fonte, operação e allocationId. Auth é o produtor dessa identidade; não há rota pública de reserva. A persistência confere família beneficiária, estado/revisão da fonte e concessão vigente ou futura. A reserva pode anteceder a data de uma oficina comprada; não antecipa o acesso à oficina.

Ordem de locks: operação, fonte. A mesma cerca é compartilhada com revisão/revogação/liberação, portanto duas disputas pela última vaga não ultrapassam a capacidade. A inserção e o recibo são atômicos. Replay conserva o recibo, mas só confirma reserva ainda atual: uma alocação encerrada ou fonte revogada não reaparece ativa. IDs de operação/alocação são terminais; outro conteúdo com a mesma chave conflita.

Extrair os helpers de ledger e alocação de `access-rights.repository.ts` para módulos de persistência compartilhados; a reserva não copia a regra de capacidade. Não alterar o significado dos leitores de direitos nem ativar P1-03. Esta dependência de alocação é estritamente necessária à P1-02. Nenhuma migração nova é necessária para essa parte: usar as tabelas181/182 já publicadas, sem reescrevê-las.

## Sequência de implementação e provas

1. Contrato Core próprio de admissão, sem ciclo family-identity/access-rights. Porta e persistência Members para reserva familiar com regras compartilhadas. PostgreSQL real: compra de biblioteca/jogo/ingresso sem assinatura, fonte de outra família, revisão vencida, fonte encerrada, disputa da última vaga, replay, colisão de IDs e rollback. Conferir regressão das alocações anteriores e revisão independente antes de publicar.
2. Intenção Auth e worker existente ampliados para reserva por fonte e identidade durável. Criação/retomada exigem responsável e autoridade atuais; cadastro privado validado antes dos efeitos. Preservar o fluxo legado anterior à custódia até o corte. Migration adicional somente pelo CLI oficial, se necessária ao estado durável. Provar falha antes/depois de cada efeito e ACK tardio sem reativar perfil arquivado ou conta encerrada.
3. Transporte interno estrito, DI, erros canônicos e consumidor Auth depois do produtor Members implantado. Nada de HTTP sob locks. BFF/tela do responsável mostram fonte escolhida, capacidade, pending, conflito e retomada. A compra avulsa não exige assinatura escondida. Montar somente com os demais escritores compatíveis; não executar backfill sobre UI financeira antiga.
4. Integrar cancelamento/arquivamento canônico e remoção adultaV2: conservar criança, outras fontes, outros guardiões e documentos monetários; liberar apenas as alocações que o procedimento pode encerrar. Troca após uso não permite rodízio livre. Remoção definitiva da criança permanece pedido verificado separado.

O fechamento exige fluxo utilizável e provas integradas; contratos, repositório ou API isolados não fecham P1-02. Aferição, convites/consentimentos, área dos responsáveis e remoção adulta permanecem no escopo integral da mesma etapa.

## Produtor Members implementado neste bloco

Core publica `/profile-admission` com comando familiar de reserva e recibo mínimo. O módulo depende de access-rights/family-identity sem criar import circular. Custódia provisória e aprendiz pronto não usam o comando de nova reserva familiar. Fonte/identidade são fatos do produtor Auth, não uma autorização apresentada pelo navegador.

`DrizzleProfileCapacityRepository` compartilha `access-source-ledger` e `profile-allocation-state` com a alocação existente. O contador usa agregação SQL sob a trava da fonte. Replay conserva o mesmo recibo e revalida a alocação ativa, a família beneficiária, a revisão e a vigência presente/futura. Alterar payload ou tentar usar o namespace da alocação comum conflita. Conferências ao final desfazem vaga e recibo se a janela/última vigência expirar; timeout de lock é indisponibilidade retomável. Não há contador paralelo, migration nova nem chamada HTTP sob lock.

O serviço e o repositório reais estão compostos no servidor Members. `POST /members/internal/profile-admission/reservations` usa o `MEMBERS_PROFILE_ADMISSION_TOKEN` já existente e obrigatório em produção. Sem configuração/token recebe401 inclusive em desenvolvimento; Bearer ou qualquer `x-auth-*` também são recusados. O contrato Core estrito na borda rejeita campos extras, inclusive aninhados, com400. Conflito de capacidade é409; janela/lock indisponível é503. Resposta privada sem cache. A rota não existe na configuração pública do Gateway.

SQL fresco29testes/118asserções passou em banco local próprio com migrações reais. Inclui29 testes de reserva e regressões, quatro atravessando servidor Members/serviço/DAO reais. Reserva a partir de fontes independentes de biblioteca/jogo/ingresso não cria grant da Jornada. Duas admissões iguais compartilham recibo; disputa com alocação comum não excede a última vaga. Timeout real de dois segundos e rollback depois do recibo foram provados. Log: `D:/sistema-zero-review-fase1-20261129-evidencias/p1-02-source-capacity-final.log`. Revisão independente da persistência, contrato, transporte e DI não encontrou novos achados; nenhum diretório de review vazio foi criado.

Esses testes qualificam a reserva a partir de fontes já confirmadas. Não qualificam pagamento, criação infantil, worker Auth ou UX da compra avulsa. Esses consumidores continuam abertos. Publicar/qualificar o produtor, confirmar seu rollout e somente então conectar o consumidor Auth. O migrador Members181/182/184 publicado permanece imutável. Tipos e suítes globais rodam no GitHub no SHA publicado; nenhuma escrita real em staging/produção foi feita neste bloco.

## Transporte Auth preparado e motivos de conflito

O transporte também implementa cancelamento com recibo exatamente correlacionado
à operação própria e à reserva original (perfil/alocação/fonte/revisão). Só409
PROFILE_RESERVATION_CONFLICT é conflito conhecido desse comando; falta de vaga,
fonte indisponível ou código estranho não concluem compensação. Sem token não há
rede; erro de transporte/JSON/status/correlação conserva indisponibilidade e IDs.
Resposta perdida pode ser conferida repetindo o comando original. Não há DI/worker
ligado a esse cliente ainda; aguardar o produtor implantado.

Recibos de reserva agora incluem checkedAt/validUntil de uma conferência de até
dois segundos, limitada ao fim da última concessão disponível. Auth rejeita ACK
futuro ou vencido e o worker deverá conservar esse prazo até o commit de ready,
além de revalidar guarda/custódia/idade atuais. **A janela não é duração da vaga:**
a alocação permanece durável, ocupa capacidade e só é encerrada por ação própria.
Repetir a reserva renova a conferência com a mesma operação/alocação/versão, sem
reescrever o recibo histórico no ledger. Cancelamento terminal não tem esse TTL.

SQL42/186 e transporte Auth+Jornada44/87 passaram. Novos casos provam ACK vencido,
limite de prazo, revalidação sem liberar vaga e cancelamento histórico após o TTL.
RED0/1 reproduziu aceitação indevida do ACK expirado; GREEN1/2 com guarda temporal.
Revisão independente encontrou recuo/invalidade do relógio no adapter: início
finito antes da rede e retorno monotônico agora são exigidos, preservando a janela
do produtor. RED0/2→GREEN44/87 (reviews-018), correção confirmada em nova leitura.
Não limitar toda chamada a2s.
Logs source-reservation-freshness*, source-cancellation-auth-transport.log.
Sem nova migration;185 publicada permanece imutável. F7cdSQL remoto46544827441
passou; tipos identidade/aprendizagem/financeiro aprovados, interfaces em execução
na última consulta. O delta de transporte/janela ainda aguarda qualificação remota.

A reserva agora distingue `PROFILE_CAPACITY_FULL`, `PROFILE_SOURCE_UNAVAILABLE` e `PROFILE_RESERVATION_CONFLICT` (409), além da indisponibilidade transitória (503). Alocação comum conserva seu `ENTITLEMENT_CONFLICT`. Isso permite orientar retomada sem classificar falha de rede como falta de vaga ou de assinatura. Os códigos pertencem ao contrato Core; não são inferidos pela frase da mensagem.

`createMembersProfileCapacityGateway` no Auth exige credencial dedicada e mantém IDs/comando ao repetir. Confere recibo estrito, perfil, operação, alocação, fonte/revisão e versão da alocação. Não aceita recibo de outra criança nem usa headers financeiros como substituto da custódia. Falha de transporte, contrato inválido,401/403/404 ou409 desconhecido retornam indisponibilidade, preservando a intenção para recuperação; não encerram a compra por inferência.

O adapter e sua porta estão preparados SEM composição no Auth ou conexão ao worker. SQL fresco29/123 e transporte novo+legado25/42 passaram; revisão independente dos códigos, helpers e adapter sem novos achados. O cliente só será ligado após confirmar o produtor Members implantado, juntamente com o estado durável de criação por fonte. Este recorte não tem ativação remota ou admissão infantil completa.
