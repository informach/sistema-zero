# P1-02 — família e responsáveis

Etapa ativa. A fundação já existente será integrada até cumprir os cenários do plano e do levantamento; nenhum bloco parcial encerra a etapa.

## Controle de entrega

| Bloco da P1-02 | Estado atual |
|---|---|
| Família, guardas, provas, convites e migrador | Fundação persistida/revisada; integração completa ainda aberta |
| Autoridade S2S e controles parentais | Código qualificado; produtor8ad provado, rollout dos consumidores ainda precisa confirmação |
| Aparelhos familiares e arquivo terminal | a6d01d99f publicado, tipos14/SQL7 aprovados; ativação aguarda produtor implantado |
| Sessões genéricas e diretório parental | [Leitores preparados](leitores-parentais.md),602542269 publicado, SQL7 remoto aprovado; tipos e implantação em acompanhamento |
| Comandos com SID/recência até o commit | [Preparação transacional](comandos-parentais.md), SQL154/669 e HTTP59/240, revisão independente sem novos achados; qualificação remota e implantação pendentes antes de montar as rotas públicas |
| Cadastro privado e cercas de edição/arquivo/listas | [Preparação por guarda atual](cadastro-parental.md); autoedição Kids integrada e qualificada no0228. Cadastro parental/arquivo canônico e diretório ainda sem integração completa |
| BFF e experiência de responsáveis/convidados | Rotas de família, convites, guarda, admissão, consentimentos e cadastro canônico registradas no Auth e no Gateway (`family-identity-routes.ts`); Kids com shims em `/api/parents/*`, autorizações na aba Limites e cadastro canônico na aba Perfil (A7, 02/12/2026). Arquivamento canônico, seleção para responsáveis secundários e prova em staging real ainda abertos |
| Admissão por fonte/capacidade e ingresso sem assinatura | [Produtor de reserva Members e transporte Auth preparados](admissao-por-fonte.md); intenção/worker/criação e UX ainda pendentes |
| Aferição e regularização por risco | [Políticas, ledger, leitor e gestão administrativa integrados](afericao-etaria.md); navegador46530856465/SQL7 aprovados. Declaração da criação, política real, consumidores e regularização familiar ainda pendentes |
| Remoção adulta V2 sem apagar a criança | Preparada atrás de `ADULT_REMOVAL_V2_ENABLED` (desligada); ver [casos](casos-remocao-adulta.md), [confirmação](confirmacao-remocao-adulta.md) e [agendamento](agendamento-remocao-adulta.md) e a revisão 046 com a coordenação |
| Revisão completa e aceite da P1-02 | Pendente; nenhuma das pendências acima é dispensada |

- [x] Persistência durável de família, guardiões, convites, prova de autoridade e revogação, com SQL e revisão independente.
- [x] Migrador retomável e cerca contra exclusão legada de identidades canônicas; nenhum apply produtivo realizado.
- [x] Produtor de autorização parental atual implantado no Auth de staging e provado por HTTP somente leitura com IDs sintéticos.
- [ ] Consumidor de controles/uso parental integrado, qualificado no GitHub e implantado; código/testes focados preparados, ainda aguardam qualificação do commit consumidor.
- [ ] Leitores, seleção de perfis e delegação de estudo completos para guardiões acompanhantes; eliminar verificações que ainda confundem proprietário financeiro com guarda.
- [ ] Admissão por fontes/capacidade, inclusive ingresso oficial sem assinatura, concorrência e recuperação.
- [ ] Aferição/regularização por risco e autoridade, sem alegar confirmação inconclusiva.
- [ ] Exclusão adulta V2 preservando criança com outro guardião ou fonte válida, recuperação e purga distribuída.
- [ ] Integrar rotas públicas de família/convites/consentimentos e BFFs após as dependências; interfaces Kids/pais coerentes com a baseline.
- [x] Reconciliar as correções CT01 de main relacionadas a perfil e renovação de sessão, preservando novas permissões e avisos de ranking da staging; testes focados e revisão concluídos, qualificação GitHub do commit ainda acompanha a integração.
- [ ] Cenários ponta a ponta da etapa, revisão, correções e fechamento próprio antes de P1-03.

## Corte dos controles parentais preparado

Members consulta a guarda atual no Auth para cada operação: manage_consents nos controles, read_progress no uso. Matrícula, familyTier, comprador e lista financeira não autorizam essa leitura. Actor/session/profile/permission precisam corresponder ao recibo e a janela de dois segundos é respeitada até a resposta/commit. Ausência da dependência é indisponibilidade, não permissão presumida.

Preferências são próprias do perfil; account_id antigo é histórico nullable. Atualizar uma chave conserva as demais sob transação e trava por perfil. Revogar um guardião impede operações novas mesmo com sessão aberta. A espera por lock ou durante UPSERT não prolonga a decisão: expiração faz rollback antes do commit. Leituras revalidam prazo após consultar. Preferências de IA não substituem decisões canônicas de consentimento, políticas de produto ou validação de mídia.

O BFF exige sessão parental e SID do documento atual; encaminha a decisão à autoridade do servidor. Acompanhante pode operar fora da lista financeira quando possui permissão. Suporte/impersonação, criança e sessão obsoleta não ganham autoridade por conhecer o perfil. PUT mantém CSRF/origem, limite de corpo e parser estrito.

Provas focadas atuais: aplicação/HTTP/transporte50testes/150asserções; PostgreSQL6/16; BFF9/54; Biome28arquivos e drizzle-kit check aprovados. A revisão independente anterior do corte, inclusive a corrida de expiração, está em reviews-002/issue_001.md. Tipos e rollout do commit consumidor ainda precisam rodar no GitHub.

## Dependência implantada

Auth de staging em `8ad59eadad665cc0a194ee0728ce0b36d4ace8b2`, deployment `17375882-963d-47b3-9a85-6fb475582ce0`, SUCCESS. O [smoke de leitura](evidencias/p1-02/auth-producer-smoke.json) confirmou: chamada sem token401; chamada interna com actor/session/profile aleatórios200/allowedfalse/versionnull; private,no-store. Nenhum usuário real selecionado e nenhuma escrita. Só depois dessa prova o consumidor pode ser publicado, respeitando a ordem Members antes de Auth do pipeline canônico.

O [smoke a partir de Members](evidencias/p1-02/members-to-auth-smoke.json) também passou com a origem e o token realmente configurados no consumidor. Isso comprova a rede e a configuração além da chamada local no Auth. O segredo ficou dentro do processo remoto e não foi exportado.

## Reconciliação CT01 da main

Auth já possui as mesmas alterações de apelido/perfil da main6e5a; não foram copiadas novamente. Os quatro arquivos de gateway/refresh e seus testes foram reconciliados exatamente com aquela main. PATCH do próprio apelido solicita refresh após mutação; aliases recebem o par atual, mudanças de modo alcançam ancestrais já resolvidos e não aguardam o refresh preso atrás do próprio lock. A validação do formulário aceita atualizar telefone quando o perfil antigo não tem apelido, mas recusa apagar um apelido existente.

RankingOff e seus três casos da staging foram mantidos, assim como o corte de controles parentais recém-integrado. Não aplicar um patch global da main que apagaria esses recursos. Testes isolados: refresh10/26, BFFapelido7/21, clienteKids10/22; total27testes/69asserções. Revisão independente confirmou escopo, identidade dos quatro arquivos em relação à main e preservação das guardas. A prova cobre esse bloco, sem encerrar a P1-02.

## Estudo autorizado pelo guardião acompanhante

O acompanhante com organize_activities vigente pode liberar o aparelho por código ou neste navegador, listar suas autorizações, renomear, renovar e encerrar. O perfil conserva seu ID, família, histórico e proprietário financeiro histórico. A sessão infantil identifica o adulto real que autorizou, sem criar conta artificial ou transferir compras. Entrada, JWT, refresh e consulta do próprio perfil conferem a delegação atual; revogar ou vencer a guarda não conserva acesso por ter comprado antes.

Os comandos públicos verificam sessão parental atual, autenticação recente e versão de autoridade novamente na própria transação. Mantêm a ordem ator → usuário → perfil → sessão → aparelho → autorização. Janela vencida durante espera ou INSERT faz rollback, inclusive do aparelho recém-criado. Reconhecimento não usa a lista financeira como diretório canônico e limita nomes ao escopo autorizado; o menor prazo da guarda/prova é aplicado também antes do retorno.

O primeiro bloco foi publicado em a62d79e8b: nove casos SQL públicos/28asserções, regressão de família116/525, legado28/150 e HTTP5/18. Tipos14 e SQL7 desse SHA passaram no GitHub (46390815532/46390815450). Reviews-005 registra dois achados corrigidos com RED/GREEN. Isso não comprova implantação nem encerra a P1-02.

A integração seguinte acrescenta aparelho vinculado à família, gestão compartilhada por perfil, auditoria do ator real e arquivo terminal sem substituir o índice produtivo. Esquecimento integral confere todos os filhos, a sessão e o menor prazo até o fim; recuperação suspende estudo sem impedir regularização parental. Migração e ativação seguem o [runbook dos aparelhos](dispositivos-estudo.md), com retirada dos escritores anteriores comprovada antes de abrir o novo fluxo público. O preflight apenas lê staging; nenhuma família real foi ativada por ele.

Ainda faltam qualificação remota/implantação desse novo bloco e a revisão dos demais leitores/edições/seleção, incluindo a cerca de sessões legadas após custódia explícita. Admissão por fonte, aferição, exclusão adulta V2 e experiência integrada permanecem abertos. A nova oferta não foi liberada.

## Frentes preservadas

O rascunho local da biblioteca foi retirado do caminho de integração de P1-02 e guardado em `.tmp/p1-10-184-parked`. A migração inédita184 foi arquivada e removida pelo comando oficial drizzle-kit drop; a183 não foi reescrita. Fontes, SQL, snapshot e journal anterior estão preservados para referência. Na P1-10, restaurar as fontes e gerar migration nova sobre o histórico então atual; não restaurar o journal ou snapshot antigo por cópia. Isso não executou DDL em staging/produção.

## Atualização da A7 (02/12/2026)

- Consentimentos: `parentConsentsRoutes` registrada no Auth; Gateway expõe
  `GET /auth/profiles/:profileId/consents/review` e `POST /auth/profiles/:profileId/consents`;
  o Kids monta `createParentConsentRoutes` em `/api/parents/children/:id/consents` e a seção
  Autorizações da aba Limites. Suporte recebe `PARENT_SESSION_REQUIRED` e não vê botões.
- Cadastro: `GET|PATCH /auth/parents/profiles/:id/details` no Gateway; o member-shell ganhou
  `createParentProfileDetailsRoutes` e o Kids o shim `/api/parents/children/:id/cadastro`. O editor
  da aba Perfil lê o cadastro canônico: com custódia familiar salva só o que mudou, com versões e
  `requestId` estável. O editor antigo exige200 com prova positiva do Auth para perfil próprio
  ativo, custódia nula e ausência de histórico de guarda.404 ou falha nunca abrem o PATCH antigo.
- Corte: [roteiro do backfill em staging](roteiro-backfill-familias-staging.md) para a coordenação e
  preflight somente leitura do journal Members ([gate](reconciliacao-journal-members.md)).
- Provas locais: Gateway config 3/150, member-shell 8/62, Kids consentimentos+editor 11/43,
  preflight 5/14 e banco local descartável. Tipos globais e navegador continuam no GitHub.

## Prova de aceite da A8 (02/12/2026, aceite da coordenação pendente)

`packages/auth/tests/proposta/p1-02.test.ts` exporta `ProbeP102`/`assertP102` com conector real:
Auth composto no processo do teste (repositórios Drizzle e as rotas de produção
guardian-authorization, access-identity, propósito da remoção e consentimentos), Members e Hub
completos (`createApplication`) em processos próprios
(`packages/members/tests/support/serve-members-for-p102.ts` e
`packages/hub/tests/support/serve-hub-for-p102.ts`), três bancos PostgreSQL descartáveis com as
migrations oficiais e HTTP real entre os serviços. Cada cenário confere linhas persistidas.

| Cenário | Prova |
|---|---|
| 1. Revogação com sessão aberta | Convite real aceito por B; antes, guardian-authorization e access-identity liberam B; `revokeCompanion` com a versão da guarda; a família de refresh de B continua sem `revoked_at` e as duas leituras negam; perfil `active`/`ready` e A segue autorizado |
| 2. Remoção do comprador | Preflight → caso → confirmação → `AdultRemovalOrchestratorService.advance` com os pares Members e Hub reais até `finalized`; usuário A ausente, família `recovery_pending` com principal `NULL`, criança `active`, guarda de B `active` e `canonical_learner_profiles` intacto |
| 3. Última vaga | Fonte familiar com capacidade 1, duas admissões em `processNext` paralelo: uma `ready`, outra recusada com `PROFILE_CAPACITY_FULL`, e uma única alocação ativa no Members |
| 4. Ingresso oficial sem plano | Fonte só com `official_workshop_participation`; a admissão chega a `ready` e a única alocação ativa é dessa fonte |
| 5. Suporte e a fala | Impersonação real em escrita: `allow` → 403 `CONSENT_SUPPORT_ALLOW_FORBIDDEN` sem linha nova; `deny` → 201 com `support_actor_user_id` do operador; revisão efetiva `denied` |

- Execução: `P102_TEST_DATABASE_URL` (servidor local, caminho `/fase1_auth` ou
  `/marketing_review_tests`) e `P102_TEST_REQUIRED=1`, que reprova se a variável faltar. No CI, os
  passos SQL do Auth em `ci.yml` e `familias-escolas-sql.yml` rodam o arquivo com as duas variáveis.
- Local (PostgreSQL 16 descartável, Bun 1.4.4): 1 teste, 18 asserções, cerca de 7 s, nenhum banco
  remanescente. Controles negativos: sem a revogação o cenário 1 reprova (`readAllowed` true) e com
  capacidade 2 o cenário 3 reprova (2 prontos). Sem a variável o arquivo é pulado; com
  `REQUIRED=1` e sem a variável, reprova.
- Não prova: staging real, interface (V01–V12), tablet físico, `ADULT_REMOVAL_V2_ENABLED` em
  ambiente real nem os achados 001–003 da revisão 046 (com a coordenação). A P1-02 continua aberta.

