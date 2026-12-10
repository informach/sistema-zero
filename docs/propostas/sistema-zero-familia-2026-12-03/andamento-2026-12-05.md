# Andamento da implantação do Sistema Zero Família (a partir de 05/12/2026)

Continua o [repasse de 05/12](repasse-2026-12-05.md). Esta frente registra aqui. O documento de
coordenação (`docs/implantacao/fase-1/coordenacao-frentes.md`) é escrito pela coordenação.

## Decisões da direção nesta etapa (05/12)

- **Oficinas da escola entram nesta frente.**
  - A Escola em si é de outra sessão.
  - Vão sobre a `staging` local, que tem o serviço das escolas: merge ff-only, sem push.
  - Entram como **módulo do contrato** da escola, com o preço do contrato.
- **CI vermelho causado por commit de outra frente:** esta frente corrige e avisa aqui.
- **Ramo de responsável do Kids (#32):** construir no Família o que falta e cortar já.
- **Hub:** corrigir os defeitos levantados. Busca por tema e "seguir" ficam como ideia futura.

Plano completo: Fase 0 (CI), Fase 1 (Etapa 4, oficinas oficiais), Fase 2 (resto da Etapa 3),
Fase 3 (Hub) e Fase 4 (oficinas da escola).

## Avisos para a coordenação

- **Colisão de migrations entre a `origin/staging` e a `staging` local (Escola).**
  - Members 0254–0259 e Hub 0033 existem nas duas, com conteúdos diferentes.
  - Pela regra da frente da Escola, quem publicou primeiro fica com o número.
  - Toda migration Members que esta frente publicar a partir da 0260 também colide com as
    0260–0275 da Escola local. Esta frente evita migration quando o `document` jsonb basta e
    registra aqui cada número.
- **Mural de instituição no Hub** (achado 4 do repasse): fica com a frente da Escola, no lote S03
  "mural com aprovação", que reabre o mural escolar.

## Fase 0: CI da staging (`ad9c8d4e`, depois `4589159f`)

- **`member-shell` typecheck** (`tests/lesson-pro-runtime-course-scope.test.ts:49`, a fixture
  Pro404 que devolve `body: null`): a outra frente já publicou a correção em `77545c2d`, com a
  mesma porta. Nada a fazer aqui.
- **14 testes de `members/tests/integration/python-gallery-delivery.test.ts`**, quebrados pelo
  `1f0585101c`.
  - O serviço passou a ler o trabalho no espaço de quem entrega
    (`lessonFactAudience(actor.subjectKind)`): a conta adulta guarda no espaço adulto mesmo em curso
    infantil. A regra é a certa.
  - O dublê `tests/fakes/python-gallery.ts` ainda gravava no espaço infantil. Agora grava pelo
    repositório adulto, nas mesmas linhas, como o `parent-gallery-lesson.ts`. O serviço não mudou.
  - Teste do arquivo: 14/14.
- **e2e Phaser de toque** (`studio-e2e-chromium-1`, `phaser-scenes.flow.ts:299`): a conferir no
  próximo CI.

## Fase 1, item 1: gravação apagada depois do prazo (pendência do 4C)

- **Onde:** Core `live/recording-purge.ts`, members `OwnRecordingProvider.runPurgeCycle` +
  `LiveService.recordRecordingPurge`, gravador `DELETE /occurrences/:id/recordings`, porta do Vimeo.
- **Banco:** sem migration. O estado fica em `recording.purge` do `document` da ocorrência.
- **Regras:**
  - a remoção nunca desiste, só espaça as tentativas;
  - evento atrasado do gravador não ressuscita a gravação;
  - sem `VIMEO_ACCESS_TOKEN` no members, o Vimeo fica pendente, com o motivo para a equipe.
- **Testes:**
  - Core 5;
  - gravador 5;
  - members: unidade 5 + 4 e Postgres 16 real 3;
  - regressões de gravação: banco 9 e integração 6;
  - Admin 5.
- **Operação pendente:**
  - criar `VIMEO_ACCESS_TOKEN` no serviço members (referência à do Admin) e incluí-la em
    `.railway/variables.ts`;
  - conferir que a credencial R2 do gravador pode apagar no bucket dele.

## Fase 1, item 2: plano de conteúdo por encontro (decisão preservada 3)

- **Banco:** sem migration. O plano mora no `document` da sessão.
- **O plano fixa:**
  - a aula;
  - a `structureRevision` da estrutura publicada;
  - as partes, na ordem da publicação, cada uma obrigatória ou de enriquecimento.
- **Na sala:**
  - a sala segue o plano;
  - a aula republicada só marca o plano como desatualizado para a equipe;
  - a troca é uma revisão explícita da administração, auditada e recusada com o encontro no ar;
  - a reposição mantém o plano.
- **Telas:**
  - Admin › Oficinas › Plano do encontro;
  - aviso na sala da professora;
  - partes no cartão do encontro para a família.
- **Limite registrado:** igual à Jornada, a fixação é da estrutura (partes e revisão), e não uma
  cópia dos blocos. Bloco editado sem republicar a estrutura aparece como está.
- **Testes:**
  - Core 4;
  - members: unidade 8 + 15 e Postgres real 5 (adaptador) + 15 (oficinas);
  - Admin 21;
  - member-shell 7;
  - Kids 5;
  - gateway 1 + 64.

## Fase 1, item 7: estado único de salvamento (decisão preservada 12)

- **Estados:** salvando, salvo, pendente, sem conexão e conflito. Ficam no Core e chegam ao cartão
  da professora sem passar pela transmissão.
- **Sala:** deixa de deduzir o estado pelo texto do aviso e reenvia o rascunho do aparelho ao
  voltar do segundo plano ou da falta de conexão.
- **Banco:** sem migration.
- **Testes:**
  - Core 2;
  - members 15;
  - member-shell 17;
  - Kids 14.
- **Ordem:** os itens 3 a 5 (vaga, compra e ingresso) estão em levantamento do comércio. Por isso
  este item veio antes.

## Fase 1, item 13: ajuda pela origem (decisão preservada 20)

- **O que muda:** a dúvida pedida dentro da sala da oficina vai à equipe daquele encontro. O
  servidor confere a vaga e o acesso atuais da criança.
- **Banco:** ⚠️ migration **Members 0260** (`0260_windy_steve_rogers`), que acrescenta um valor ao
  enum `teacher_thread_context`.
  - É o mesmo número da 0260 da Escola na `staging` local (`0260_e5_tentativa_da_escola`).
  - Pela regra da Escola, a publicada fica com o número, e a frente da Escola gera as dela de novo
    na junção.
- **Testes:**
  - members: unidade 1 e Postgres real 3;
  - Kids: 62 + 1;
  - Admin 1;
  - Família 2.

## Fase 1, itens 3 e 5 (etapa A): vaga reservada e confirmada; ingresso como acesso local

- **Reserva e confirmação:** a cotação reserva a vaga com prazo (`held`), que ocupa a lotação sem
  dar acesso. O pagamento entregue confirma sob a trava da turma.
- **Acesso do ingresso:** só os encontros comprados, até o fim da continuidade da compra, sem
  assinatura.
- **Pago sem lugar:** reserva vencida com a turma cheia, compra duplicada, perfil ou encontro errado
  voltam ao funil como `needs_review`, com o motivo. Nunca passam da lotação.
- **Banco:** ⚠️ migration **Members 0261** (`0261_watery_lightspeed`): status `held`/`released` e o
  índice único da operação de reserva. Colide em número com a 0261 da Escola local.
- **Gateway:** `workshop-holds` e `workshop-holds/:id/release`, só para o funil.
- **Testes:**
  - members: unidade 6, Postgres real 15 e comércio no banco 25;
  - regressões de oficinas e comércio 75;
  - gateway 187.
- **Próxima etapa (B):**
  - oferta de oficina no Catalog;
  - cotação real no funil (`WorkshopQuotes`, hoje o stub P1-16);
  - tela de compra no Família.

## Fase 1, item 6: educadora com escopo por oficina (decisões preservadas 11 e 13)

- **Ações por pessoa e turma:** conduzir, ajudar no projeto e revisar a gravação, com vigência.
- **A professora sem papel de equipe interna** (papel `professor`) conduz só as turmas em que
  está.
- **Revogação:** mudar o escopo corta as permissões da sala na hora.
- **Banco:** sem migration.
- **Testes:**
  - members 37 + 4;
  - Core 3;
  - Admin 22 + 9;
  - gateway 64.
- **Etapa B do item 3 (cotação e compra do ingresso) em levantamento:**
  - todo pedido familiar hoje exige uma cotação do Catalog, e o Catalog não cota ingresso;
  - os preços de oficina no Catalog são hipóteses `prepared_unpublished`;
  - a venda precisa de um preço definido por turma, sem tabela inventada.

## Fase 1, item 8: ajuda com autoria registrada (decisão preservada 13)

- **O registro:** cada ajuda aceita fica no projeto, com quem operou, entre quais versões e como
  terminou.
- **Autoria:** as versões da professora não contam como da criança.
- **Banco:** ⚠️ migration **Members 0262** (`0262_hot_king_cobra`): a coluna `assistance_log`.
  Colide em número com a 0262 da Escola local.
- **Testes:**
  - members 35;
  - Postgres real 7 + 8.

## Fase 1, item 9: conclusão por instrução mediada (decisão preservada 4)

- **A regra:** a parte aberta pela professora com a criança admitida na sala dispensa o vídeo
  daquela parte, sem inventar segundos assistidos. Quiz, construção e objetivos seguem exigidos.
- **Banco:** sem migration.
- **Pendente:** curso gravado como fonte da turma. Precisa de uma marcação editorial "adequado para
  oficina", que ainda não existe.
- **Testes:**
  - Core 10;
  - members 129;
  - Postgres real 1 + 300.

## Correções de tipo em commits de outras frentes (aviso)

O job "Tipos dos contratos" reprovava a staging também por commits de outras frentes. Pela decisão
da direção, esta frente corrigiu só os tipos, sem mudar o comportamento:
- `member-shell/src/server/current-owned-lesson-creations-client.ts` (FAM115, `ec004feb`/`6fda2533`).
  - O resultado confirmado passa pelo `CurrentOwnedLessonCommittedSchema` do Core, que foi
    exportado (é o mesmo schema da resposta).
  - Sem cast e sem afrouxar a conferência.
- `members/tests/db/live-recording-boundary.test.ts` e `members/tests/unit/live.service.test.ts`
  (`d7f8fd73`): o `kind` do bloco Estúdio na fixture e a comparação da sessão.

Os testes afetados passaram aqui, inclusive o de banco (Postgres real).

## Fase 1, item 12: controles dos pais no servidor da oficina (decisão preservada 19)

- **Voz:** desligada pelo responsável, o microfone da criança fica trancado e a professora não
  libera nem dá a vez.
- **Chat:** desligado, vale a cada mensagem.
- **Tela:** Família › limites › "Oficinas ao vivo".
- **Já valiam:** a publicação, pela autorização social, e o tempo por dia, pela sessão de estudo.
- **Banco:** ⚠️ migration **Members 0263** (`0263_salty_magik`): duas colunas em `parent_controls`.
  Colide com a 0263 da Escola local.
- **Testes:**
  - members 3 + 82;
  - Core 5;
  - Família 15;
  - Postgres real 6.

## Fase 1, item 14: matriz de qualificação (decisões preservadas 5 e 6)

- **Conferências do curso:** Estúdio, Pinta e Molda testados no tablet, fora da lista da
  publicação e marcáveis depois de publicado.
- **Turma presencial:** só nasce com as ferramentas usadas qualificadas no tablet.
- **Banco:** sem migration.
- **Testes:**
  - Core 2;
  - members 6 + 12;
  - Admin 7;
  - Postgres real 7.

## Fase 1, item 11: evidência por vaga (decisões preservadas 10 e 18)

- A família vê, por vaga, os encontros em que a criança esteve e as partes conduzidas com ela.
- Conclusão e XP continuam únicos por aula, curso e encontro.
- **Banco:** sem migration.

## Fase 1, itens 3 e 5 (etapa B): a família compra o ingresso

- **Oferta:** o preço por encontro mora na turma, definido pela equipe no Admin (decisão: sem
  tabela inventada; a proposta técnica 08 põe a oferta oficial na turma). O Catalog não entra.
- **Vitrine:** Minha família › Oficinas mostra as turmas abertas à venda.
- **Compra:** `/conta/oficina`. A criança é escolhida antes; a cotação reserva a vaga por 60 min; o
  pedido relê a mesma reserva e confere o texto aceito; o pagamento confirma a vaga (etapa A).
- **Banco:** sem migration (o funil grava no pedido de sempre).
- **Testes:** Core, members (vitrine), funil (unit e Postgres real), Gateway e Família (BFF e tela).
- **Pendente:**
  - ~~Desfazer a reserva quando a cobrança fecha sem pagamento~~: feito em 07/12/2026. O funil
    libera a vaga ou a turma assim que o pedido fecha (`releaseWorkshopHolds`).
  - ~~Formação mínima e cancelamento da ocorrência~~: feito em 07/12/2026 (mínimo na venda da
    turma, decisão 72 h antes, cancelamento com devolução pelo funil; o texto do ingresso cita o
    mínimo e o prazo; a vaga paga avisa a turma formando ou cancelada; o Admin mostra o
    estado). Fica de fora a transferência por escolha expressa.
  - A venda segue fechada pelo `FAMILY_COMMERCE_ENABLED`, como a assinatura e a biblioteca.

## Fase 1, item 4: turma exclusiva com convidados (decisão preservada 9)

- **Compra:** a turma inteira, pelo preço do grupo por encontro definido pela equipe. Só turma sem
  nenhum lugar tomado e antes do primeiro encontro; enquanto reservada ou paga, sai da venda avulsa.
- **Convites:** link de uso único por lugar, até o primeiro encontro. Cada família entra com a própria
  conta e escolhe só a própria criança; o comprador vê só "vazio / convidado / aceito".
- **Antes do início:** o comprador libera o lugar e convida outra família (sem devolução). Depois,
  o lugar não troca de criança.
- **Banco:** sem migration (documento da turma; vaga com origem `group`).
- **Telas (Família):** a compra da turma inteira, os lugares em Minha família › Oficinas (convite de
  uso único, liberar antes do início) e a página do convite (`/convite/oficina`, o convite vai no
  fragmento do link).
- ~~Recuperação excepcional auditada de um lugar depois do início~~: feito em 07/12/2026 (só a
  administração, com o motivo registrado; o comprador convida outra família até o encontro
  seguinte; o texto da turma exclusiva cita a exceção).

## Fase 1, item 10: cópia de projeto de casa (FEITO em 06/12/2026, ver `packages/members/CLAUDE.md`)

- **Decisão dela:** dar ao Members a leitura do R2. As variáveis foram copiadas do `community` para
  o `members` na staging, sem deploy.
- **Feito:**
  - a família escolhe e aceita no catálogo das oficinas;
  - o Members lê e remonta a criação, confere o ambiente e guarda a cópia no bucket privado;
  - a sala semeia o primeiro projeto do Estúdio da oficina a partir da cópia e mostra a origem.
- **Pendente:**
  - retirar as cópias quando a vaga sai ou a conta é apagada;
  - aceitar o armazenamento selado (cenário regional);
  - levar as variáveis para produção.

### Registro anterior

- **O que a proposta pede** (técnica 08): a família escolhe a criação e aceita; o Members confere
  cobertura, compatibilidade e ativos e cria a cópia privada; a construção anterior fica marcada.
- **Por que parou:** o Members não lê o R2. Os arquivos das criações (Estúdio selado) só passam
  por URLs assinadas pelo BFF, então o Members não tem como abrir o projeto de casa para copiar.
- **Caminhos possíveis** (precisam de decisão):
  1. dar ao Members leitura do R2 de criações (credencial e variável novas no Railway);
  2. a importação pela sala do Estúdio: o aparelho da criança envia o projeto; o Members confere
     posse no índice das criações, compatibilidade com a aula e o aceite da família registrado na
     vaga, e grava a proveniência.
- Nada foi alterado para este item.

## Fase 2, 2.1: o que faltava no Família antes do corte (#32)

- **Curso para pais vendido no Família:** "Só este curso" no cadeado, pela oferta de venda do curso
  (produto do Kids, comprado com a conta adulta).
- **Convite de outro responsável:** entrada `/convite/responsavel` e aceite
  `/minha-familia/responsaveis/convite` no Família; o link do painel aponta para o Família.
- **Bolsas da família:** em Conta › Compras.
- **Dúvidas dos pais:** filtro por contexto em Recados; a conversa abre em `/recados/<id>`.
- **Mapa dos endereços antigos:** `/pais/cursos`, as aulas, `/pais/certificados`, `/pais/conta`,
  `/pais/conta/planos`, `/pais/ajuda`, as dúvidas e o aceite do convite já têm destino no Família.
- **Planos antigos do Kids:** não portados (a proposta tem um pacote só). A assinatura antiga é vista
  e cancelada em Conta › Compras.
- ~~A compra pendente do curso para pais não aparece em "pendentes" do Família~~: feito em
  07/12/2026 (a rota de pendentes do Família busca também as do público Kids que vêm da oferta de um
  curso para pais).

## Fase 2, 2.3: trilhas no Kids

- A página de Cursos do Kids ganhou a prateleira "Trilhas" e a página `/cursos/trilhas/<id>`, com a
  mesma régua do Aprender do Família (cursos casados pelo id, trilha vazia some).

## Fase 2, 2.4: P1-11 F2 (F2a feita em 06/12/2026; F2b na exclusão da criança; F2c em 07/12/2026)

- **F2a:** licença por arquivo no pedido da chave, commit só com a licença, varredura dos envios
  abandonados e fila de retirada com lápide pelo cron. Ver `packages/members/CLAUDE.md`. Usa a
  migration nova `activity_attempt_objects`.
- **F2b (pendente):** a remoção de conta ou perfil não apaga as tentativas da criança, nem no SQL nem
  no R2. Hoje NENHUM fluxo apaga `activity_attempts`. Precisa de desenho junto com a remoção
  canônica do perfil.
- **F2c (feita em 07/12/2026, members 0294):** os objetos v1 (`activity-attempts/<dono>/<etapa>/<sha>.json`)
  das revisões da criança excluída entram na fila de retirada. Ver `packages/members/CLAUDE.md`.

### Registro anterior

- Conferido: a F2 não foi feita. O pedido da chave (`projectKey`) não registra intenção, e o commit
  não confere uma licença emitida.
- O que falta é um subsistema no padrão da demonstração privada (`activity-demo-private`):
  - licença por arquivo, ligada a tentativa, sujeito, geração e revisão;
  - conferência no commit;
  - retirada com lease e lápide no R2 pelo cron;
  - purga na exclusão de conta;
  - limpeza dos objetos v1 que sobraram.
- **Banco:** migration nova no members, que colide em número com a Escola local.
- **Por que parou:** ficou para depois do corte do ramo dos pais (decisão da direção).

## Fase 3: Hub

- **Achado 5 (feito):** saíram o cache de acesso a cursos, o `invalidate` e o webhook de concessão,
  com as chamadas do members. O cache do mural de instituição ficou (é da Escola, S03).
- **Achados 1 e 2 (não feitos):** gravar o vínculo do autor nos jogos do Estúdio livre e da
  oficina pede o escopo de identidade qualificado (`withGeneralHubOperation`) DENTRO da transação
  de publicação da Mostra (`createShowcaseInTransaction`/`finalizeStudioPublication`). Ela usa outro
  modelo de transação, sem o contexto do ator, e mexe nas regras da P1-14. Precisa de desenho
  próprio e do backfill pelos `studio_publication_reservations`.
- **Achado 3 (não feito):** a consulta S2S `adult-community-access` não tem sessão. O members
  precisaria repassar o ator qualificado do adulto na leitura das missões.
- **Achado 4:** fica com a Escola (S03). **Achado 6:** ideia futura (busca por tema e "seguir").

## Fase 2, 2.2: corte do ramo dos pais do Kids, fase 1 (decisões da direção em 05/12)

- **Decisões:** levar o OpenRouter do Estúdio ao Família antes do corte (feito); aceitar a perda dos
  planos antigos do Kids (o "Incluir um perfil extra" leva a `/conta/assinar`); cortar em duas fases.
- **Fase 1 (feita, `4a2ec1fa`):**
  - saíram do Kids as telas e o BFF da área dos pais: 111 arquivos, com 17 testes;
  - os endereços antigos levam ao Família: `/pais/*`, `/login/responsavel`, `/esqueci-senha`,
    `/redefinir-senha` (com a consulta) e `/convite/responsavel` (com o fragmento);
  - no Família, os links da área dos pais apontam para o próprio app e a ponte `/kids/pais/...`
    só leva links antigos ao lugar novo;
  - o login do Família volta aos destinos da área dos pais.
- **Fase 2 (depois que as sessões antigas vencerem, 12 h):**
  - retirar o tipo de sessão `parent` (Core `kids-session`, carrier `kids_parent`, Gateway
    `kids-access-policy`/headers, Auth `newParentKidsSession`, `validateSession`, member-shell
    `proxy`/`kids-bff-policy`/`parent-session`, rotas do shell presas ao Kids: `family-plans`,
    `guardian-signup`, ramos `family-plan`/`extra-profile` da compra);
  - apontar os e-mails direto para o Família. Hoje eles passam pelos redirecionamentos do Kids:
    members (desafio, fim do acesso, lembretes de curso, renovação, relatório dos pais, bolsas),
    referrals (presente), institutions (cortesia), funnel (boas-vindas, troca de plano) e helpdesk
    (resposta do portal).
- **Variável no Railway:** `STUDIO_AI_CALLBACK_ORIGINS` do members na staging passou a incluir a
  origem do Família (`COMMUNITY_URL`), além da do Kids (06/12/2026, sem deploy: vale no próximo).
  Falta a de produção.
- **Revisão independente da venda das oficinas:** grave e médios corrigidos em `767cf701`.
  Pendentes:
  - devolução da turma exclusiva dentro dos 7 dias;
  - ~~a reserva da vaga avulsa pelo segundo responsável que não é titular do perfil~~: feito em
    07/12/2026 (o Auth aceita o adulto da família com `manage_family` na posse do perfil).


## Fase 2 do corte da área dos pais (06/12/2026)

- **CI da remota:** os 12 testes do members que reprovavam desde `1f0585101c` (Jornada única: a
  audiência segue o sujeito) foram corrigidos nos testes, sem mudar o código (`4c0be1f177`).
- **Camada 1 (`1865fec6a7`):** o Auth não emite mais a sessão adulta do Kids (login, código e
  cadastro abrem a regular; `platform: 'kids'` aceito e ignorado). O Gateway recusa token com
  `kids.parent` e claim `kids` ilegível; aluno e escola (`kids.kind 'school'`, da staging local)
  seguem.
- **E-mails direto para o Família (camada 2):**
  - members: Desafio, relatório semanal, fim do acesso, lembretes do curso, renovação, bolsas;
  - referrals: o presente Kids;
  - funnel: boas-vindas Kids e troca de plano;
  - helpdesk: a resposta do portal;
  - Auth: senha e convite com `platform: 'kids'`.

  Sem a URL do Família, o e-mail mantém o endereço antigo, que redireciona.
  - **Mapa:**

    | Antigo | Novo |
    |---|---|
    | `/login/responsavel` | `/login` ou `/minha-familia` |
    | `/pais` | `/minha-familia` |
    | `/pais/familia` | `/minha-familia/criancas` |
    | `/pais/conta` | `/conta` |
    | `/pais/conta/planos` | `/conta/compras` |
    | `/pais/cursos/<slug>` | `/cursos/<slug>` |
    | `/pais/ajuda/atendimento` | `/ajuda` |
  - **Fora:**
    - o aviso de fim da cortesia do institutions (o serviço sai na staging local da Escola);
    - o link da página de resgate do presente no funil (página, não e-mail);
    - a copy dos e-mails, que ainda fala em "Área dos pais".
- **Camada 3 (06/12/2026, depois da publicação da Escola):** o tipo `parent` saiu do Core
  (`KidsSessionClaim` = `student | school`; portador só `regular`), do Gateway (ramo `parent` da
  política, `kidsAuthTime`; a claim antiga dá 401), do Auth (`newParentKidsSession`,
  `PARENT_SESSION_MAX_AGE_MS`, o ramo `parent` do `validateSession` e do predicado do portador; o
  suporte nos consentimentos recusa qualquer `x-auth-kids-*`), do member-shell (BFF, sessão do
  responsável, preparo do aparelho, download para pais; apagados `routes/family-plans.ts`,
  `server/family-plans.ts` e `routes/guardian-signup.ts`) e do app Kids.
- **Camada 3b (07/12/2026), o código que o Gateway não alcançava mais:**
  - **Core:** sem o ator `parent_account` (`LearningCourseDeliveryActor` = perfil ou conta regular)
    e sem o `sessionKind 'parent'` da leitura própria. As origens `own_parent_*` ficam só para ler
    as linhas antigas de `subject_domain_origins`.
  - **members:** sem `parentSessionId`, o ator `own_parent` das criações de aula,
    `OwnParentLessonCreationOrigin`, `OwnParentLearningContext` e o `sessionKind 'parent'`. O header
    `x-auth-kids-context: parent` é recusado como contexto desconhecido. A porta
    `OwnParentSessionAuthority` fica: o Auth a responde com a sessão regular do responsável.
  - **arquipelago-api:** o responsável só pela sessão regular. Efeito: o suporte não lê mais as
    permissões e o tempo da família (o portador regular recusa suporte).
  - **member-shell:**
    - o BFF de comércio recusa `family-plan`/`extra-profile` (404, como `institution-enrollment`);
    - os lugares `pais-*`, os endereços `/pais/*` e a copy do Kids saíram;
    - `lib/family-plans.ts` ficou só com o que o checkout ainda lê;
    - o OpenRouter, sem caminho, usa os do Família.

    As rotas de aparelho (`studyGrants`/`studyForget`) já eram só do Família, e o Kids não as monta.
  - **Kids:** a telemetria do onboarding aceita só as ações e os passos da criança. O
    `parent-guide.tsx` virou `guide-ui.tsx`, sem `onSkip` nem `GuideTargetItem`.
  - **Fica (contrato e histórico):** as origens `family-plan`/`extra-profile` no core e no funil, e
    os lugares `pais-*` na leitura da Origem das vendas do Admin. Ficam também os testes de hub,
    institutions, helpdesk e Auth que mandam `parent` para conferir a recusa.
