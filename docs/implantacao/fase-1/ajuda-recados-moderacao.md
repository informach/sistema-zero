# P1-14 — Ajuda familiar, recados e moderação

Guia da entrega para a coordenação conferir, integrar e operar. A P1-14 segue
`in_progress`: o aceite integrado depende da P1-02, da P1-03 e da P1-11 (ver
"Dependências abertas").

## O que funciona

### "Preciso de ajuda" da criança (Members)

- A criança indica só a origem (parte da aula, atividade de biblioteca, oficina ou
  dúvida geral) e o texto. O corpo é estrito: destino, dono, instituição, perfil ou
  família no corpo respondem 400 e nada é gravado.
- O servidor confere a sessão de estudo no Auth, a origem (aula publicada com acesso
  e parte alcançável, pelo `LearningService.helpOrigin`; atividade pela decisão de
  acesso da P1-03) e os vínculos atuais. Decide pela regra pura
  `decideHelpRoute` (`@sistemazero/core/support-routing`).
- **Sem vínculo ativo:** o recado vai para a equipe do Sistema Zero, na caixa de
  sempre (Admin, Sala do Professor, Recados). Não existe terceira caixa.
- **Com vínculo e sem principal válida:** o pedido fica guardado
  (`route_pending`) só com a família. Não vira recado, a equipe não o lê e nenhuma
  instituição o recebe. A criança pode tentar enviar de novo (o servidor decide com
  os fatos do momento) ou cancelar; o responsável vê e pode cancelar.
- **Auth fora:** 503, nada gravado.
- **Oficina oficial:** responde "ainda não disponível" (P1-15/P1-16).
  **Tarefa de instituição:** recusada na F1.
- Plano, pagamento ou compra avulsa não entram na decisão.

### Recados do filho (área dos pais)

`/pais/ajuda`, seção "Conversas dos seus filhos com a equipe":

- O responsável com a permissão `communicate` (Auth, conferida a cada pedido) lê os
  recados do filho com a origem e quem atende. Só leitura: ler não marca nada como
  lido pela criança.
- Sem permissão, a resposta é 404, sem revelar o perfil; com o Auth fora, 503.
- Os pedidos guardados aparecem com a explicação e podem ser cancelados.
- Relatos protegidos nunca aparecem aqui.

### Canais próprios (Helpdesk)

- O portal do atendimento (Kids `/pais/ajuda/atendimento` e comunidade `/ajuda`)
  tem a escolha do canal: atendimento geral, cobrança e cancelamento, privacidade e
  dados, denúncia ou segurança. O destino aparece antes de enviar.
- Funciona sem perfil infantil: o sujeito é a conta.
- Cobrança vira categoria de pagamento e nunca vai para escola ou professor.
- **Privacidade e denúncia são casos protegidos:**
  - só admin e superadmin leem; a equipe comum não vê nem nas contagens por caso;
  - quem for citado pode ser afastado do caso por um admin (cartão "Caso protegido"
    no `helpdesk-app`; rota auditada). Ninguém se afasta do próprio caso, para o caso
    nunca ficar sem ninguém da equipe protegida;
  - a IA não lê o caso: fila, resumo, rascunho e assistente ficam fora, com CHECK no
    banco;
  - o aviso por e-mail usa o template `helpdesk-reply-protegido`, sem o assunto, e pede
    para não responder ao e-mail (a resposta cairia na caixa comum);
  - as contagens do painel seguem quem olha: a equipe comum não conta caso protegido;
  - o caso protegido pode sair e voltar à fila sem religar a IA.
- **"Quero contar algo que me incomodou" (criança):**
  - vai direto ao canal protegido;
  - fica sem conta dona (não aparece no portal do responsável, que pode ser a pessoa
    relatada) e sem e-mail;
  - a criança recebe só a confirmação e nada fica listado no aparelho;
  - o "sobre quem" escolhido pela criança fica no assunto do caso, para a triagem;
  - a equipe registra a triagem em notas internas; não há canal de resposta.

### Moderação e publicação (Hub)

- A moderação segue o dono do espaço. A escola do vínculo da criança não alcança um
  post do Mural dos Criadores; a equipe do Sistema Zero modera os próprios espaços.
- O Mural dos Criadores exige autorização vigente da família no Auth
  (`social_publication`, contexto `platform`). Pendência, retirada, texto alterado sem
  novo aceite ou recusa impedem o envio. Se o Auth estiver indisponível, o Hub
  responde 503. A autorização nunca substitui a moderação.
- Até os 12 anos, o Kids também confere o pedido aprovado para cada projeto.
  No Estúdio livre, a criança usa **Mostrar uma criação** no Mural. Na aula ou oficina,
  ela confere os três combinados em **Compartilhar** e pede a um adulto. A família decide
  em **Semana → Pedidos do Mural**. O pedido por si só não publica o jogo.
- Dos 13 aos 17 anos, basta a autorização vigente para enviar à moderação. O Kids
  usa o aniversário em São Paulo, independentemente da faixa pedagógica. Data ausente
  ou inválida mantém a aprovação por projeto. Uma falha de leitura não libera o envio.
- O Hub registra o projeto em revisão. O Estúdio só oferece o link público depois
  da aprovação da equipe. O mural da instituição mantém suas regras.
- Operação de staging em 24/12/2026. Antes de promover para produção, confirmar o
  texto vigente no Admin e validar a integração do Hub com o Auth. Sem
  `AUTH_BASE_URL` e `AUTH_INTERNAL_TOKEN`, o Hub registra
  `hub.publication_consent_disabled` e não recebe novos projetos infantis.
- A ajuda privada não tem nenhuma ligação com o Hub: não vira publicação.

### Equipe (Admin)

- O recado aberto mostra "Origem e destino", com o histórico do roteamento. Recado
  anterior ao roteamento aparece como tal, sem destino inventado.
- Recados mostra o resumo da fila, só com contagens:
  - ajuda aguardando a equipe;
  - guardados com a família;
  - entregando (falha de entrega em recuperação).

## Estados

**Pedido de ajuda (`help_requests`):**

| Estado | Significado | Texto |
|---|---|---|
| `route_pending` | Guardado com a família, sem destino | guardado |
| `delivering` | Destino decidido, gravando o recado (ponto de retomada) | guardado |
| `delivered` | Recado entregue; rota criada | apagado do pedido (vive no recado) |
| `canceled` | Cancelado pela criança ou pelo responsável (guardado, ou parado em "entregando" depois de uma falha) | apagado |

- Rota (`help_routes`): uma por conversa, ligada pelo id da conversa (que a migração
  das conversas da P1-02 preserva). Dono `platform` ou `institution` (CHECK).
- Histórico (`help_route_events`): só acréscimos, com sequência, sem texto.

## Responsável e prazos de operação

Os prazos são **só** os da proposta comercial (revisão 7), de primeira resposta ou
triagem, não de solução. A direção nomeia a pessoa responsável por cada fila; este
guia não inventa nomes.

| Fila | Quem atende | Prazo | Alerta |
|---|---|---|---|
| Ajuda geral sem vínculo (Recados) | Equipe Sistema Zero (Sala do Professor) | Primeira resposta em até 1 dia útil, dias úteis 9h–18h de Brasília, exceto feriados nacionais | "Ajuda aguardando a equipe" com o mais antigo acima de 1 dia útil |
| Cobrança e cancelamento | Atendimento Sistema Zero (`helpdesk-app`) | Primeira resposta em até 1 dia útil | SLA do Helpdesk |
| Privacidade e dados | Admin/superadmin (caso protegido) | Acolhimento e orientação de prazo em até 1 dia útil | Filtro "Casos protegidos" |
| Denúncia ou segurança | Admin/superadmin sem conflito (afastar quem for citado) | Triagem em até 1 dia útil; risco identificado recebe restrição preventiva | Filtro "Casos protegidos", prioridade alta |
| Pedidos guardados com a família | Ninguém da equipe (não há destino) | Sem prazo de resposta: aguardam a escolha da família (dependência P1-02/F2) | Contagem "Guardados com a família" (informativa) |
| Entregando parado | Engenharia | O ciclo de recuperação tenta a cada 5 min, com espera crescente até 6 h | "Entregando" maior que zero por mais de 15 min |

## Recuperação

- **Entrega:**
  - reserva por lease curto, gravação do recado sem transação aberta e conclusão
    condicionada ao lease. Nenhuma conexão do pool fica presa esperando outra; o teste
    de rajada (8 pedidos com pool de 5) garante isso.
- **Entrega interrompida:**
  - o pedido fica `delivering`;
  - o ciclo (`support-routing.composition.ts`, de 5 em 5 min, uma réplica por vez por
    advisory lock) conclui com a mesma chave;
  - a mensagem tem id determinístico, então uma queda depois de gravar reaproveita a
    mesma conversa;
  - se a entrega falhar sempre, a criança ou o responsável podem cancelar o pedido.
- **Fonte antiga de recados pausada (P1-02, PZ001):** a entrega responde 503 e o
  pedido fica para o ciclo.
- **Repetição pela criança:** o mesmo `operationId` devolve o mesmo resultado;
  outro texto com a mesma chave é 409.
- **Atendimento:** cada criação e mensagem usa `idempotencyKey`; o relato da criança
  é idempotente por (perfil, chave).

## Arquivos e ganchos

**Arquivos novos:**
- Core `support-routing`.
- Members:
  - `domain/support-routing`, `application/support-routing`;
  - `infrastructure/support-routing`, `support-routing.repository.ts`,
    `profile-affiliation-http.gateway.ts`;
  - `support-routing.routes.ts`, `support-routing.composition.ts`.
- Gateway `support-routing-routes.ts`.
- Helpdesk `learner-reports.routes.ts`.
- Hub `publication-consent*`.
- Kids:
  - `server/support-routing*`, `recados/help-center.tsx`,
    `pais/ajuda/children-help.tsx`;
  - BFFs `/api/members/help-requests`, `/api/ajuda/relato` e
    `/api/parents/children/[id]/{recados,pedidos-de-ajuda}`.
- Admin `server/help-routing.ts`, painéis de Recados.
- `helpdesk-app` `protected-case-card.tsx`.

**Ganchos mínimos em compartilhados:**
- Members:
  - `schema.ts`: três tabelas e o agregado;
  - `composition-root.ts` e `server.ts`: criação, `httpDeps`, start/stop e `use`;
  - `error-handler.ts`: `HELP_*`;
  - `learning.service.ts`: `helpOrigin` extraído sem mudar a regra; a criança é
    recusada no caminho antigo `section-help`.
- Gateway: `gateway.config.ts` e `kids-access-policy.ts` (só o POST do relato para
  a criança).
- `core/package.json`.
- Helpdesk: `schema.ts`, os serviços e repositórios do ticket e as rotas da equipe
  (checagem por id).
- Hub: `showcase.service.ts` e `composition-root.ts`.
- member-shell:
  - `lesson-sections.tsx` (`helpRouting`), `lesson-player-context.tsx`;
  - portal e BFF do atendimento (`purpose`).
- Kids: `lesson-player-client.tsx`.
- Messaging: `seed-templates.ts` (template novo, seed não rodado).
- Admin: painel de atendimento (e-mail nulo).
- Workflows: CI, SQL e interfaces.

**Migrations (geradas pelo CLI oficial):**
- Members **0208** `0208_kind_angel`: só tabelas novas.
- Helpdesk **0021** `0021_abnormal_veda`: expande `tickets` com defaults
  compatíveis, CHECKs válidos para as linhas existentes e cria
  `ticket_access_exclusions`.

## Provas

- **Core `support-routing-contracts`:** tabela de decisão, corpo estrito, texto em
  caracteres.
- **Members `tests/db/support-routing.test.ts`** (PostgreSQL real):
  - sem vínculo → Sistema Zero;
  - vínculo sem principal → guardado;
  - vínculo encerrado no Auth → Sistema Zero;
  - irmãos com destinos diferentes;
  - Auth fora sem efeito;
  - adulteração recusada;
  - replay e conflito;
  - concorrência;
  - falha antes e depois de gravar com recuperação sem duplicar;
  - nova tentativa com versão;
  - leitura do responsável, terceiro e queda;
  - texto fora de logs e histórico;
  - CHECKs.
- **Members `tests/proposta/p1-14.test.ts`:** probe pela borda HTTP real, com o
  adaptador real de vínculos contra um servidor local rotulado.
- **Helpdesk `tests/integration/drizzle-protected-tickets.test.ts`** (PostgreSQL
  real, migrations oficiais):
  - cobrança sem perfil;
  - protegido só para admin;
  - IA recusada;
  - afastamento;
  - relato da criança fora do portal do responsável e sem resposta;
  - aviso sem assunto, só para o solicitante;
  - CHECKs.
- **Helpdesk `tests/proposta/p1-14.test.ts`:** `assertP114` (protegido antes do
  perfil, não enviado ao acusado). O caminho do plano
  (`packages/members/tests/proposta/p1-14.test.ts`) ficou com o roteamento, porque
  o caso protegido nasce no Helpdesk.
- **Hub:** recusa, pendente, permitido e indisponível na publicação; cliente do
  `consent-state`; moderação pelo dono do espaço.
- **Gateway:** configuração e política Kids das rotas novas.
- **Kids:** componentes e BFFs (`support-routing.test.tsx`), ajuda roteada na aula
  (`lesson-sections.test.tsx`) e navegador `help-routing-browser.mjs` em cinco
  larguras sem rolagem lateral (no GitHub).
- **Messaging:** copy do template protegido.

## Dependências abertas (não simuladas)

| Falta | Contrato | Consumidor | Enquanto não existe |
|---|---|---|---|
| Preferência de instituição principal (Auth, P1-02/F2) | `ProfileAffiliation.principalPreference` | `ProfileAffiliationDirectory` | Principal `unknown`: perfil com vínculo ativo fica guardado |
| Lista S2S dos vínculos atuais (Auth) | `POST /auth/internal/profile-help-affiliations` | `ProfileAffiliationDirectory.read` | Fonte completa atual implementada; consumidor nativo em qualificação. Não depende da lista do login. Conserva prazo até aceitar o pedido; falha nunca vira ausência de vínculo. Ver `fontes-atuais-ajuda-eventos.md`. |
| Destino institucional (Institutions, F2) | `HelpRoute` com dono `institution` | entrega do pedido | Entregue desde 10/12/2026 só na oficina da turma da escola, com a educadora conferida (ela atende no app Escola; a Caixa da equipe do Sistema Zero não vê, decisão da dona). A fila de coordenação da escola (ajuda geral com principal) segue guardada com a família |
| Contexto de execução e tentativa (P1-11) | origem `activity`/`journey_execution` | `HelpRequestService` | Atividade conferida pela P1-03, sem tela do player |
| Ocorrência e educador da oficina oficial (P1-15/P1-16) | origem `workshop_occurrence` | `HelpRequestService` | 503 "ainda não disponível" |
| Lista S2S dos responsáveis de um perfil (Auth) | aviso por e-mail ao responsável | — | Sem aviso externo de recado (indicador de não lidas e leitura em `/pais`) |
| Conversas canônicas (P1-02) | escrita e leitura | `help-conversation-writer.ts` e leitura do responsável | Usa o núcleo de recados atual; as tabelas da P1-14 sobrevivem ao corte (IDs preservados) |
| Hub com Auth em produção | `AUTH_BASE_URL`/`AUTH_INTERNAL_TOKEN` | checagem de publicação | Sem configuração, novos envios infantis ficam indisponíveis |
| Seed do template `helpdesk-reply-protegido` | Messaging | aviso do caso protegido | Sem seed, o envio do aviso fica pendente na outbox |
| Expurgo de dados na exclusão de conta e perfil (P1-02, `user-data-purge`) | apagar `help_route_events` (pelos pedidos do perfil), `help_routes` (`subject_id`) e `help_requests` (`profile_id`; `account_id` na conta) | expurgo de conta e remoção de perfil | Hoje essas tabelas não são apagadas; registrado para a coordenação, porque o módulo de remoção é reservado |
| Criação e mensagem do recado na mesma transação (núcleo de recados, P1-02) | `ensureThread` + `appendMessage` atômicos | `help-conversation-writer.ts` | Uma queda entre os dois pode deixar uma conversa geral vazia (rara; a nova tentativa abre outra) |
