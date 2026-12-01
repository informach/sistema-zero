# Direitos de acesso (P1-03)

## Revisão de integração pela frente principal

Entrega bb2 integrada, ainda sem aceite. Review039 resolveu isolamento tipo+UUID,
prazo Auth/licença no lote, ACK manual após vencimento e continuidade por segurança
antes/depois da seleção/emissão. Escalada manual comercial→segurança mantém ambos
os recibos; fonte independente continua válida. SQL20/93 e unitários74/246.
0200 oficial corrige dois CHECKs de0198 por avanço e resolve reviews036, sem
editar migrations anteriores. Revisão independente confirmou os deltas.
Continuam pendentes sessão administrativa atual (reviews039/issue_002) e D1–D4.
Nenhuma etapa nem implantação é declarada concluída por esses testes isolados.

Registro da execução da P1-03 · Direitos positivos, contexto e recursos nativos, feita pela
frente que concluiu a P1-04 (checkout `D:/sz-p104-20261201`), a partir de 01/12/2026.

Decisão da direção para esta etapa: **sombra + jogo novo**. A decisão positiva fica ligada, com
APIs, continuidade 30/90 e operação no Admin; os guards que já liberam acesso em produção (cursos,
ferramentas livres, ranking, Mural, avatar/quarto) passam a ser comparados em sombra; só o
Arquipélago, nunca usado em produção, troca já para fonte positiva.

## Como funciona

Um acesso só é liberado quando quatro camadas concordam, e nenhuma substitui as outras:

1. **Identidade atual (Auth):** sessão, perfil, admissão `ready` e permissão do ator para a ação.
   O Members pergunta ao Auth a cada decisão (`/auth/internal/access-identity`, janela de 2 s).
   Para a criança, o ator vem do `learner-storage` com `verifiedActor` atestado pelo Auth.
2. **Política (Members):** chaves dos pais (Clube desligado fecha a comunidade), limite diário
   da área da criança (tira iniciar/continuar/editar/executar/publicar; ler e exportar continuam;
   encontros ao vivo comprados e o Arquipélago, que tem o próprio limite de tempo livre, não
   fecham) e escopo do trabalho próprio (a criação precisa ser do perfil).
3. **Licença (fontes positivas):** concessões por fonte (compra, bolsa, concessão da equipe,
   continuidade; instituição preparada e desligada até a F2), beneficiário, recurso, ação e
   vigência. União de fontes: o fim de uma não revoga as outras. Sem fonte, nada é liberado.
4. **Auditoria:** toda decisão é gravada; sem auditoria, a resposta é indisponível.

Avatar e quarto são nativos do perfil admitido: não dependem de compra e não recebem concessão.
A Jornada não cobre ferramenta livre nem jogo; uma biblioteca não dá jogo, XP nem ferramenta
livre; uma ferramenta dentro da aula (rascunho da fase) nunca vira criação livre.

Falha de dependência nunca libera: Auth, Members ou leitura de licença fora respondem
`temporarily_unavailable`, que o jogo mostra como indisponível (424), não como "sem plano".

## Continuidade 30/90

- Quando a criança começa um trabalho coberto, o dono do conteúdo registra o início
  (`access_work_starts`), conferido no servidor contra as concessões atuais.
- O worker do Members (a cada minuto, uma réplica por vez) olha cada **trecho de cobertura** do
  trabalho: concessão da fonte para o recurso (todas as versões) × alocação do perfil na licença
  familiar. Quando um trecho termina (fim do período, fim da alocação, revogação ou revisão que
  tirou o recurso, como numa troca de plano) e não há sucessor contínuo da mesma fonte, ele emite
  concessões só para aquele trabalho: editar, testar, jogar e salvar por 30 dias; consultar e
  exportar por 90 dias, contados do **fim real** (`revoked_at` da concessão ou o fim natural; o
  atraso do worker não prolonga). As ações ficam limitadas ao que a concessão encerrada permitia.
- Renovação sem lacuna não gera continuidade; renovação que chega depois do fim, com lacuna, gera
  a continuidade da lacuna. Cada realocação do perfil tem o próprio recibo.
- Revogação por segurança não gera continuidade. Nenhum início novo depois do fim.
- O trabalho não é apagado: depois dos 90 dias ele continua guardado; só as ações param.

## O que foi entregue

| Parte | Onde |
|---|---|
| Porta `AccessDecisionPort` e contratos S2S | `packages/core/src/access-rights/index.ts` |
| Política separada da licença | `members/src/domain/access-rights/access-policy.ts`, `application/access-rights/access-policy.authority.ts` |
| Cobertura de licença (sem identidade) | `licenseCoverage` em `domain/access-rights/access-decision.ts` |
| Decisão pela sessão de estudo | `application/access-rights/learner-access.service.ts` |
| Leitura do responsável e casas visitáveis | `application/access-rights/guardian-coverage.service.ts` |
| Continuidade (recibos e worker) | `application/access-rights/work-continuity.service.ts`, `work-access.resolver.ts` |
| Operação da equipe, sombra e inventário | `application/access-rights/access-operations.service.ts`, `access-shadow.service.ts` |
| Benefícios da compra → concessões (para a P1-05) | `domain/access-rights/family-benefit-grants.ts` |
| DI própria | `members/src/access-rights.composition.ts` |
| Tabelas novas (migrations Members 0198 e 0199) | `access_source_endings`, `access_work_starts`, `access_work_continuity` (com `allocation_id`), `access_manual_sources`, `access_shadow_observations`; `access_grants.revoked_at` |
| Porta positiva do jogo | `arquipelago-api/src/application/direito-ao-jogo.ts`, `interfaces/http/direito.ts` |
| Borda | `api-gateway/src/infrastructure/config/access-rights-routes.ts` |
| Tela da equipe | Admin → Alunos → Direitos (`/admin/membros/direitos`) |

### APIs

- Privadas (S2S, token `MEMBERS_ACCESS_RIGHTS_TOKEN`, sem Gateway; ausente = recusam):
  `POST /members/internal/access/decisions`, `/guardian-coverage`, `/sources`, `/allocations`,
  `/allocations/release`, `/work-starts`. Produtores previstos: P1-05 (compra), P1-09 (bolsa),
  P1-16 (ingresso); donos de conteúdo nas trocas das ferramentas (P1-12/P1-13).
- Jogo (token `ARQUIPELAGO_MEMBERS_TOKEN`, já existente): `POST /members/internal/arquipelago/direito`,
  `/cobertura` (responsável, `read_progress` atual) e `/cobertura-das-casas` (só o fato de licença).
  A rota antiga `/degrau` saiu.
- Equipe (Gateway, JWT): `GET /members/admin/access-rights/profiles/:profileId`, `POST /coverage`,
  `GET /shadow`, `GET /legacy-inventory`; administração: `POST /manual-grants` (com prazo de até um
  ano e motivo) e `POST /manual-grants/:sourceId/revoke` (causa comercial ou de segurança).
- Responsável (Gateway, sessão de responsável): `GET /members/parents/family-access?profileId=`.
  A tela é da P1-18.

### Sombra e inventário

- As telas das ferramentas livres no Kids (`GET /members/access?refs=`) continuam respondendo
  pela regra antiga; na sessão da própria criança, a licença nova é comparada em segundo plano
  (amostra de 10%, `ACCESS_SHADOW_SAMPLE_RATE`; retenção de 30 dias). "Só a regra antiga libera"
  é o esperado até a migração; "só a licença nova libera" precisa de explicação.
- O inventário classifica as matrículas ativas (Jornada, curso, ferramenta livre, adulto,
  origem institucional, visita neutra, espaço de comunidade, precisa de revisão). Não concede
  nada e não relê preço atual.

## Revisões

- `code-review` (nível high): 10 achados; revisão independente sem contexto: 9 achados, com
  sobreposição. Todos corrigidos, cada um com teste:
  - retry da concessão manual depois de resposta perdida (o início gravado vale, não o relógio);
    as operações do Admin sobrevivem ao fechar o diálogo;
  - revogação repetida com outra causa recusada;
  - limite diário da área não fecha mais o jogo;
  - criação livre só tem início e continuidade por licença de ferramenta livre;
  - worker por trecho de cobertura (troca de plano, renovação tardia com lacuna, realocação),
    ações limitadas à concessão encerrada, lotes repetidos e lock de réplica;
  - retenção da auditoria em lotes até esvaziar;
  - casas de amigos em uma leitura em lote; sessão do Kids ausente = indisponível;
  - ator divergente também auditado; sombra nunca muda a resposta antiga;
  - prazo da concessão manual até o mesmo dia do ano seguinte;
  - Admin mostra só o perfil do último pedido e não reaproveita conferência de outro perfil.

## Provas

- Unidade: política, benefícios, cobertura, sombra, inventário, decisão da sessão (15 testes).
- Rotas HTTP do Members: tokens, papéis, suporte, responsável, jogo (6 testes).
- PostgreSQL real, migrations oficiais: os cinco cenários do plano e a operação (9 testes), mais
  a bateria anterior dos direitos.
  1. fonte desconhecida recusada e recurso sem fonte negado;
  2. duas fontes do jogo, uma termina e a outra continua;
  3. a expiração não apaga quarto nem criação;
  4. ferramenta da aula não abre o editor livre;
  5. bordas exatas de 30/90 dias com relógio controlado (e worker atrasado).
- Probe `packages/members/tests/proposta/p1-03.test.ts` pelas rotas HTTP reais:
  `{gameAllowed:true, nativeRoomAllowed:true, newLibraryStartAllowed:false}`. Entra no passo SQL
  do Members no CI e no workflow "Famílias e Escolas — SQL".
- Jogo: porta positiva, indisponível sem liberar, equipe/adulto, cartão e semana (145 unidade e
  195 integração do pacote).
- Admin: prova de navegador (`packages/admin/tests/access-rights-browser.mjs`) com concessão,
  resposta perdida e retomada pela mesma operação, revogação e cinco larguras.

A identidade do probe e dos cenários SQL vem de um dublê do contrato do Auth
(`AccessIdentityScope` e `LearnerStorageScope`, validados pelos schemas do Core), rotulado assim
nos testes. Ele não substitui o aceite integrado (abaixo).

## Dependências da P1-02 para o aceite integrado

Nada aqui fabrica identidade, família ou permissão. O aceite integrado da P1-03 depende de:

- **D1 · Ator adulto atestado pelo Auth**, como o `learner-storage` já faz para a criança. Hoje a
  decisão atende a sessão da criança; as leituras do responsável usam `guardian-authorization`.
- **D2 · Autoridade familiar (`manage_family`)** para o responsável escolher os perfis cobertos
  (`PUT /members/licenses/:id/profile-allocations` da proposta). Sem ela, a escolha de perfis não
  tem rota pública.
- **D3 · Leitura perfil → família durável → conta dona antiga**, para migrar os direitos antigos
  em fontes `legacy` explícitas (com a P1-05 como escritora única).
- **D4 · Admissão `ready` dos perfis novos.** Perfis criados depois da migration Auth 0024
  nascem `pending`; a decisão nega `admission_pending` até a admissão por fonte da P1-02.

Prova integrada esperada quando a P1-02 fechar: a mesma bateria do probe contra o Auth real com
família durável e responsáveis, e o smoke Members → Auth na staging.

## Ordem da troca dos guards antigos

1. P1-05 passa a ser a única escritora dos direitos (fulfillment V2 → fontes `purchase`), usando
   `familyBenefitGrants`.
2. Migração explícita dos direitos antigos em fontes `legacy` (inventário + D3), com relatório de
   sombra limpo.
3. Ferramentas livres e criações (P1-12/P1-13) passam a pedir a decisão e a registrar o início
   (`/work-starts`); cursos e Jornada na P1-11; bibliotecas na P1-10.
4. Produção na P1-20/P1-21, com o gate de reconciliação do journal do Members.

Até lá, `familyTier` continua no ranking, no Mural e no Hub (regra negativa antiga), registrado
como limite desta etapa.

## Operação na staging

- O Arquipélago passa a exigir fonte positiva para a criança. Testadores fora da equipe recebem o
  jogo por concessão manual em Admin → Alunos → Direitos. Perfis de contas da equipe entram como
  equipe. O público adulto do jogo segue só pela política do jogo.
- `MEMBERS_ACCESS_RIGHTS_TOKEN` não existe no Railway ainda: as rotas privadas recusam tudo até a
  P1-05 configurar o produtor. Nenhuma variável foi criada ou alterada.
- Produção não muda sem a direção.
