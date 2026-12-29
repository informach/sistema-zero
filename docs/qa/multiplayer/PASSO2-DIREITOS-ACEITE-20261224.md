# Passo 2 do Multiplayer: direitos (MP-09 a MP-15), aceite de 24/12/2026

Levantamento item a item de
[`02-dados-direitos-e-identidade.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/02-dados-direitos-e-identidade.md)
e dos critérios da [adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md)
(seções 3, 4, 7 e 10), que reabriu as MP-09 a 13. A MP-16 foi retirada em 11/12 (sem app de
desktop). Cada prova foi conferida na árvore da origin/staging `0465a29083`.

**O que muda a leitura das MP-09 a 13.** O financeiro V2 dessas tarefas (projeção, inbox/outbox,
refresh S2S, snapshots `studioHosting`, `publication-binding.service.ts`) ficou na branch antiga: a
[Etapa 5 de direitos](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md) (decisões
1 e 2) trocou essa autoridade pela regra do editor (`MultiplayerHostingService` no Members) e pela
regra do jogo hospedado (MP-26). Os contratos do Core do V2 (`hosting-benefits`,
`native-hosting-policy`, `publication-binding-v2`, `hosting-source-change`, `publication-provenance`)
existem sem consumidor. Os itens do V2 ficam **sd**, e o critério da adequação é provado pela
autoridade que está no ar.

Onde roda: `ci-multiplayer` (`packages/multiplayer/tests`, Postgres real), `ci-banco`
(`members/tests/db`, `auth/tests/db` e os pedidos familiares do funil, com `*_REQUIRED=1`: não
pulam) e `ci-pacotes` (unidades de Core, Members, Auth, borda e Família). Runs conferidas, todas
verdes: `51594568676` (MP-56), `51497345951` (MP-26/28), `50958230484` (5.5c/d), `50970047297`
(5.5e), `48757638106` (5.1/5.2).

Classes: **a** provado; **b** feito, faltava a prova; **c** faltava implementar; **d** depende da
dona; **sd** superado por decisão.

## MP-09 · Esquema, migrations e rig

| Item | Prova | Situação |
| --- | --- | --- |
| O banco recusa o slot 4 | `multiplayer/tests/db/schema.test.ts::o banco limita o autor a três slots, inclusive com SQL direto` | a |
| Checks, índices e locks; runner `test-env.ts` | `schema.test.ts::salas ativas também têm a cota final no banco…` | a |
| Banco vazio, reaplicação, interrupção | `multiplayer/tests/db/migration-lifecycle.test.ts::banco vazio admite migradores concorrentes, cancelamento e reaplicação sem perder dados`; `schema.test.ts::reaplicar migrações preserva dados…` | a |
| Rig com serviços reais | `multiplayer/tests/rig-nodes.test.ts`; composição entre serviços em `members/tests/integration/multiplayer-s2s-contract.test.ts` (MP-56) | a |
| Contexto e proveniência persistidos | `rooms.origin_kind`, `space_kind`, colunas da escola, `ownership_receipt_hash`; `multiplayer/tests/db/room-origin.test.ts` | a |
| Concorrência | `room-interleavings.test.ts` (10 000), `room-concurrency.test.ts` | a |
| Autor tipado sem colisão de identidades | `author_room_slots` tem chave `(profile_id, slot)`: o adulto (`profileId` = `accountId`) e um perfil infantil com o mesmo UUID dividiriam as três salas | c |
| Inventário dos journals das duas frentes | o V2 não está na staging; journals lineares (Members 0348, Multiplayer 0029, Auth 0065) | sd |

## MP-10 · Autoria e inventário

| Item | Prova | Situação |
| --- | --- | --- |
| Identificador legado ambíguo não vira direito | `members/tests/unit/studio-hosted-play.test.ts::conta do post diferente do registro: dono não comprovado…`, `::perfil fora do registro: ambíguo` | a |
| Sem `authorAccountId ?? authorId` como prova | `hosted-play.service.ts` (`authorOf`): no adulto, post antigo sem conta guardada usa o `authorId`; nenhum teste recusava um id de perfil infantil num post adulto | b |
| Inventário read-only | `scripts/multiplayer/preview-hosting-rule.ts`; `members/tests/unit/hosting-rule-preview.test.ts`; recibo [MP-28](MP-28-regra-de-hospedagem-20261224.md) | a |
| Reenvio idempotente e publicação alheia | `multiplayer/tests/unit/members-hosting-policy.test.ts::recusa sem perguntar: projeto ou publicação de outro perfil…`; `room-concurrency::o reenvio do mesmo pedido…` | a |
| Criança que muda de família conserva autoria e slots (caso 3 da seção 10) | pelo código, conta do post diferente da conta do registro vira "dono não comprovado" | c |

## MP-11 · Política temporal

| Item | Prova | Situação |
| --- | --- | --- |
| T exato, buraco, vitalício, meses de calendário, 29/02 | `core/src/multiplayer/hosting-policy.test.ts::intervalo futuro não cobre um buraco atual…`, `::o limite é exclusivo…`, `::calendário usa UTC e clamp, incluindo 29/02…` | a |
| União por capacidade, segmento contínuo | `hosting-policy.test.ts::fontes sobrepostas ou contíguas…`; `multiplayer/tests/model/rights-intervals.test.ts` | a |
| Individual até T+12 meses, Multiplayer em T, renovar reativa o mesmo endereço | `core/src/multiplayer/hosted-play.test.ts::fim da fonte abre a cauda até T + 12 meses…`, `::renovar depois de adormecer acorda o mesmo jogo`; `studio-hosted-play.test.ts::renovar acorda o mesmo jogo, no mesmo endereço`; `multiplayer/tests/unit/rights-watch.test.ts::no fim exato…` | a |
| Projeção transacional com rightsEpoch | substituída pela regra do editor com `accessEnd`/`recheckAt` (`room-rights.test.ts`, `rights-watch.test.ts`) | sd |
| Recusar autoridade expirada | `members-hosting-policy.test.ts::negado ou 'permitido' já vencido encerram`; `members/tests/unit/multiplayer-hosting.test.ts::falha que não é recusa … nunca vira liberado` | a |
| Adulto coberto só pelo pacote da Família: fim da sala | `adultPackageUntil` devolvia o menor entre o fim do pacote e a janela de 2 s da prova (achado lido no código) | c (a confirmar com teste) |
| Pacote familiar entra no T do jogo hospedado | `HostedPlayService.intervalsOf` lê só matrículas da conta e licenças do perfil | c |
| Edição até T+30 e consulta/exportação até T+90 no projeto do Estúdio | `members/tests/work-continuity.test.ts::editar termina na borda de 30 dias…` existe, mas o `WorkAccessResolver` não está ligado ao editor do Estúdio | c |
| Unir só fontes de escopo compatível | a MP-26 une todas as fontes da conta (decisão 2 dela, por recomendação); o 11 §4 pede o T por escopo | c (conflito) |

## MP-12 · Benefícios e snapshots

| Item | Prova | Situação |
| --- | --- | --- |
| Compra usa o seu snapshot; leitores antes dos escritores; mapa legado | o Multiplayer não é complemento (11 §2) e a regra do editor é a fonte (Etapa 5, decisão 1): `multiplayer-s2s-contract.test.ts::sem o Estúdio Completo, a sala não abre…`; `multiplayer-hosting.test.ts::sem direito no editor, a sala não abre…` | sd |
| Plano read-only das ofertas, sem reescrever snapshots | a prévia que vale é a da MP-28; o mapa das 17 ofertas é proibido pelo 11 §2 | sd |
| Compra em sandbox financeiro | `MP-12-efi-sandbox-20261203.json` (contrato do provedor); uma compra sandbox do pacote familiar pede credenciais da dona | d |
| Sem compra redundante | `funnel/tests/integration/family-order-postgres.test.ts::proposta Família: base paga e ainda não entregue segura um segundo plano…` | a |

## MP-13 · Ciclo financeiro

| Item | Prova | Situação |
| --- | --- | --- |
| Cancelamento antigo não tira o período novo (fora de ordem) | `members/tests/db/hosting-lifecycle-order.test.ts::…todas as ordens e repetições convergem`; `members/tests/unit/purchase-delivery-stopped.test.ts` | a |
| Checkpoints V2 (inbox, projeção, refresh S2S, reserva, Admin…) | código fora da staging (Etapa 5, decisão 2) | sd |
| Crédito na primeira base, base zero | `family-order-postgres.test.ts::proposta Família: crédito do curso só na primeira base…`, `::5: 100% crédito entrega sem cobrança externa…` | a |
| Queda antes/depois do commit, reentrega | `members/tests/db/commerce-fulfillment.test.ts::falha ao persistir recibo final reverte toda a entrega e retry conclui uma única vez` | a |
| Cancelar mantém o período pago | `family-order-postgres.test.ts::proposta Família: cancelar o mensal a pedido tira a carência; acesso até o fim pago` | a |
| Autorização entre os dois adultos | `funnel/.../family-account-authorization-postgres.test.ts`; `family-order-postgres::gestor familiar atual seleciona licença paga por outro adulto…` | a |
| Anual por novo aceite; extras sem cobrança órfã | `family-order-postgres::FAM-11…`, `::lote 6: criança extra…`, `::saída: extra coterminal…` | a |
| Ciclo da criança extra depois do encerramento a pedido | achado da [MP-56](MP-56-INTEGRACAO-20261224.md), sem correção | c |
| Estorno revoga acesso no instante certo | o funil não trata `payment.refunded`; o que o estorno revoga (integral, parcial, garantia de 7 dias) é regra comercial | d, depois c |
| Transição de assinantes antigos | sem clientes pagantes | sd |

## MP-14 · Família e Escola separadas

| Item | Prova | Situação |
| --- | --- | --- |
| Desligar "participar" não tira "hospedar" | `multiplayer-hosting.service.ts` lê só a chave do propósito; nenhum teste com participar desligado e hospedar ligado | b |
| Duas chaves desligadas por padrão, leitura sem linha | `core/tests/parent-controls.test.ts::o padrão reproduz a plataforma de antes…`; `multiplayer-hosting.test.ts` (sem linha guardada) | a |
| Aviso de revogação | `members/tests/unit/parent-controls-multiplayer-notice.test.ts`; `multiplayer/tests/integration/revocation-contract.test.ts`; `rights-watch::5.5c…`; `invitations.test.ts::5.5c…` | a |
| Hospedar desligado fecha as salas das criações | cadeia acima + `members-hosting-policy::negado ou 'permitido' já vencido encerram…` | a |
| Limite diário no servidor sem congelar os colegas | `multiplayer-hosting.test.ts::o tempo que resta hoje…`; `members-hosting-policy::a chave dos pais desligada tira a pessoa com o código…`; a saída só daquela pessoa na sala viva não tinha teste | b |
| Os dois responsáveis gerem as chaves | `members/tests/unit/parent-controls.service.test.ts::responsável autorizado lê e grava por perfil; outro autorizado pode editar a mesma linha` | a |
| Segundo adulto no Multiplayer; terceiro responsável sem vaga não hospeda obra própria | o código usa `readGuardianAuthority(..., 'organize_activities')`; os testes cobrem só a responsável principal | b |
| Escola com contexto próprio, sem guarda nem hospedagem por vínculo escolar | `multiplayer/tests/unit/school-hosting-policy.test.ts`; `multiplayer/tests/db/school-rooms.test.ts`; recibo [ESCOLA](ESCOLA-MULTIPLAYER-20261223.md) | a |
| Retirar o vínculo invalida só a admissão dependente | `invitations-other-family.test.ts::o vínculo de confiança pula a espera; desfeito… o lugar sai` | a |
| Adulto sem vínculo, convite cruzando espaço, saída de responsável | `members/tests/integration/parent-controls.test.ts::perfil de outra família responde 404…`; `guardian-rooms.test.ts::responsável de outra família não vê…`; `multiplayer-hosting.test.ts::5.5: conta suspensa ou excluída, perfil arquivado ou guarda retirada fecham a sala` | a |
| Cobertura independente | `members/tests/unit/multiplayer-hosting-coverage.test.ts`; `rights-intervals.test.ts` | a (ver o pacote na MP-11) |
| Aceite escolar: mesma criança, sem histórico doméstico | `school-lesson-draft-origin.test.ts::o projeto de casa… nunca é lido por esta origem`; "licença sobreposta" não existe com a sala só da turma | a / sd |

## MP-15 · Convidados gratuitos

| Item | Prova | Situação |
| --- | --- | --- |
| Convidado pede convite e é recusado em publicação, curso, edição | `api-gateway/tests/unit/guest-access.test.ts::nenhuma família de rota proibida passa pela política`, `::rota proibida é recusada com 403 ANTES da ida ao Auth`; e2e `studio/e2e/multiplayer-editor-online-kids.spec.ts::a criança e o convidado entram pelo app Kids…` | a |
| Zero direitos concedidos ao convidado | por construção (tabela `auth.sponsored_play_guests`), sem teste | b |
| Até três convidados por responsável, apelido controlado | `auth/tests/db/sponsored-play.test.ts::o 4º convidado é recusado; apagar um devolve a vaga`; `auth/tests/unit/sponsored-play.test.ts::apelido fora da forma não chega ao banco` | a |
| Aprovação do responsável e de quem hospeda | `invitations-other-family::5.4: o convidado pede como criança de outra família…`; `members/tests/unit/multiplayer-play-people.test.ts::5.4…` | a |
| Não basta formulário ou código encaminhado | `auth/tests/unit/sponsored-play.test.ts::sem a sessão do responsável vinda da borda, nada de convidados` | a |
| Lista fechada do token do convidado | `guest-access.test.ts` | a |
| Convidado cria sala como anfitrião | "só o autor abre sala" e "convidado nunca hospeda" (5.4): `members-hosting-policy::o convidado não abre sala…`; `invitations.test.ts::5.4: o convidado gratuito nunca recebe a vez…` | sd |
| Responsável que joga com perfil separado | o sujeito tipado `adult_account` (11 §3) faz do adulto a própria conta | sd |
| Passar a `learning` preservando o ID | não existe; o convidado é criado pelo responsável numa tabela própria | sd (decisão 5) |
| Negativas, replay do código, apagar o convidado | `auth/tests/db/sponsored-play.test.ts::código vencido, usado ou cancelado não entra…`, `::apagar revoga a sessão na hora, avisa o Multiplayer…` | a |
| Convite girado derruba o pedido do convidado | provado em geral (`invitations::gerar outro convite derruba os pedidos…`), não para o convidado | b |
| Não enumerar crianças | `invitations::código inválido… responde igual`; `auth/tests/unit/sponsored-play.test.ts::código fora do formato… a mesma recusa` | a |
| Exclusão dos dados do convidado apagado | o repositório só marca `deleted_at`; sem prazo de retenção nem purga no Multiplayer | c |

## Decisões tomadas pela recomendação

1. **V2 financeiro fora da staging (MP-09 a 13).** Segue a Etapa 5: a autoridade é a regra do editor e a regra do jogo hospedado. Os itens do V2 ficam superados; os contratos do Core do V2 continuam sem consumidor.
2. **Benefícios por oferta (MP-12).** Sem snapshot `studioHosting`: o Multiplayer acompanha o direito ao Estúdio (11 §2, "não vira complemento").
3. **Sem clientes pagantes.** Caem a transição de assinantes, o mapa legado e a migração de publicações.
4. **Convidado (MP-15).** Nunca hospeda; o adulto que joga é a própria conta (`adult_account`).
5. **Convidado virar aluno preservando o ID.** Fica fora: o convidado é criado pelo responsável numa tabela própria e não vira perfil de aprendizagem. Se um dia virar aluno, ganha um perfil novo.
6. **Escola.** "Licença sobreposta" não se aplica: a sala da escola é só da turma.

## O que esta rodada fechou

| MP | Item | O que foi feito | Prova |
| --- | --- | --- | --- |
| MP-11/MP-14 | Adulto coberto só pelo pacote da Família | **corrigido**: o fim da cobertura era o menor entre o fim do pacote e a janela da prova (~2 s), e a sala do adulto fecharia em segundos. A janela continua sendo o próximo ponto de reconferência (`nextChangeAt`); a cobertura passa a ser o fim do pacote, como a revisão da 5.1 fez para a criança | `members/src/application/access-check/access-check.service.ts`; `members/tests/unit/multiplayer-hosting-coverage.test.ts::adulto só com o pacote da Família…` (8/8 aqui); `members/tests/db/profile-hub-access.test.ts` ajustado (cobertura = fim do pacote) |
| MP-14 | Participar e hospedar independentes | teste | `members/tests/unit/multiplayer-hosting.test.ts::MP-14: desligar "participar" não tira a hospedagem…` (25/25 aqui) |

## O que falta (passo 2)

**Atualização de 24/12/2026:** o que esta tabela listava foi feito e provado no
[resto do Passo 2](PASSO2-RESTO-20261224.md) (MP-09, MP-10, MP-11, MP-13 da criança extra, MP-14 e
MP-15), com o T por escopo do 11 §4 no lugar da união de fontes da MP-26. Continuam: a compra
sandbox do pacote familiar (MP-12, depende da dona) e o chargeback (MP-13, sem produtor no Payments).


| MP | Item | Classe | Estimativa |
| --- | --- | --- | --- |
| MP-09 | Autor tipado nas cotas (`author_room_slots` por sujeito, sem colisão adulto/perfil), migration gerada | c | 4–6 h |
| MP-10 | Criança que muda de família conserva a autoria da publicação | c | 3–4 h |
| MP-10 | Post adulto com id de perfil infantil não vira dono | b | 1 h |
| MP-11 | Fontes do pacote familiar no T do jogo hospedado (`HostedPlayService.intervalsOf`) | c | 4–6 h |
| MP-11 | T por escopo, não a união de todas as fontes da conta (11 §4 contra a decisão 2 da MP-26) | c | 4 h depois da escolha |
| MP-11 | Edição até T+30 e consulta/exportação até T+90 no projeto do Estúdio | c | 8–12 h |
| MP-12 | Compra sandbox do pacote familiar | d | credenciais de sandbox |
| MP-13 | Ciclo da criança extra depois do encerramento a pedido | c | 4–6 h |
| MP-13 | O que o estorno revoga (integral, parcial, garantia de 7 dias) e o produtor | d, depois c | regra + 4–8 h |
| MP-14 | Limite do dia tira só aquela pessoa na sala viva | b | 3–4 h |
| MP-14 | Segundo adulto no Multiplayer; terceiro responsável sem vaga | b | 2–3 h |
| MP-15 | Zero direitos do convidado; convite girado derruba o pedido do convidado | b | 2–3 h |
| MP-15 | Retenção e purga dos convidados apagados (Auth e Multiplayer) | c | 3–4 h |
