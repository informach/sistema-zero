# P1-02 — admissão por fonte e capacidade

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

A reserva agora distingue `PROFILE_CAPACITY_FULL`, `PROFILE_SOURCE_UNAVAILABLE` e `PROFILE_RESERVATION_CONFLICT` (409), além da indisponibilidade transitória (503). Alocação comum conserva seu `ENTITLEMENT_CONFLICT`. Isso permite orientar retomada sem classificar falha de rede como falta de vaga ou de assinatura. Os códigos pertencem ao contrato Core; não são inferidos pela frase da mensagem.

`createMembersProfileCapacityGateway` no Auth exige credencial dedicada e mantém IDs/comando ao repetir. Confere recibo estrito, perfil, operação, alocação, fonte/revisão e versão da alocação. Não aceita recibo de outra criança nem usa headers financeiros como substituto da custódia. Falha de transporte, contrato inválido,401/403/404 ou409 desconhecido retornam indisponibilidade, preservando a intenção para recuperação; não encerram a compra por inferência.

O adapter e sua porta estão preparados SEM composição no Auth ou conexão ao worker. SQL fresco29/123 e transporte novo+legado25/42 passaram; revisão independente dos códigos, helpers e adapter sem novos achados. O cliente só será ligado após confirmar o produtor Members implantado, juntamente com o estado durável de criação por fonte. Este recorte não tem ativação remota ou admissão infantil completa.
