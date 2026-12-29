# Suporte na área da criança, com autorização da família (08/12/2026)

## Decisão dela

Em 07/12 eu disse que o Auth já tinha uma autorização "permitir o suporte". Errei: o que existe é a
regra inversa (`CONSENT_SUPPORT_ALLOW_FORBIDDEN`, o suporte nunca concede uma autorização em nome
da família). Em 08/12 ela escolheu criar a autorização nova, por criança, e aprovou o texto abaixo,
com 30 minutos por entrada.

## Texto aprovado (finalidade nova, contexto da plataforma)

> **Ajuda do suporte na área da criança**
>
> Quando você pedir ajuda, a equipe de suporte do Sistema Zero pode entrar na área desta criança
> para ver o que ela vê: cursos, aulas, progresso e criações.
>
> - O suporte só olha. Não muda nada, não conclui atividades e não fala com a criança.
> - Cada entrada dura no máximo 30 minutos e fica registrada com o nome de quem entrou.
> - Você pode desligar quando quiser. A partir daí, o suporte não entra mais.
>
> Sem esta autorização, o suporte ajuda pela sua área de responsável, sem ver a tela da criança.

O texto é publicado pela equipe em **Admin → Autorizações** (nada é publicado automaticamente).
Sem texto publicado, nenhum responsável consegue ligar a autorização e o suporte não entra.

## Como funciona hoje (levantamento de 08/12)

- A grade de perfis do suporte no Kids lista só perfis antigos
  (`legacyProfileRegistrationPredicate` exige `custody_kind` nulo e nenhuma guarda): a criança
  convertida some.
- Selecionar a criança à força dá `PROFILE_NOT_FOUND` (`canUseLegacySession`); o refresh revalida
  e derruba a sessão.
- O Members recusa toda sessão de suporte na trilha nativa de aprendizagem
  (`learning-storage-request.ts`, "Esta sessão de suporte não abre aulas da criança.").
- `verifiedActor.supportCaseId` existe no contrato, mas todo produtor grava `null` e todo
  consumidor recusa outro valor.

## Plano

1. **Finalidade nova** `support_access` em `@sistemazero/core/consents` (contexto `platform`) e o
   rótulo no cartão de autorizações da Família. ⚠️ Muda o CHECK `consent_policies_purpose_ck`:
   migration Auth gerada só depois da junção da Escola (auth 0058) estar publicada.
2. **Auth, entrada do suporte**: a sessão de suporte (impersonação da conta do responsável) pode
   selecionar a criança convertida só com a autorização `support_access` vigente (estado efetivo
   `allowed`, sem negativa de outro responsável). A sessão de perfil sai sempre em modo leitura,
   dura até 30 minutos e é registrada com o operador. O refresh confere a autorização de novo:
   desligada, a sessão cai. A grade do suporte lista a criança convertida, marcando a que não tem
   autorização.
3. **Members, leitura do suporte**: a trilha nativa aceita a sessão de suporte de perfil só para
   ler (cursos, aulas, progresso, criações), com a autorização atestada pelo Auth; nenhuma escrita.
4. **Família**: o cartão da autorização aparece na página da criança como os outros.
5. **Testes**: Auth SQL (com e sem autorização, desligar no meio, negativa de outro responsável,
   prazo de 30 minutos), Members (só leitura) e Família (cartão).

## Desenho técnico (08/12, depois do levantamento)

A criança convertida não usa a sessão de perfil antiga (`pfl`), que é a porta do suporte hoje: ela
estuda pela sessão de estudo (contexto Kids `student`), e o leitor dessa sessão
(`learner-storage.repository.ts`) exclui de propósito suporte e desktop. Por isso a entrada do
suporte é uma sessão nova, não uma exceção na antiga.

1. **Grade do suporte** (Kids, sessão de suporte da conta do responsável, modo leitura): lista as
   crianças convertidas de que a conta é responsável atual, cada uma com "autorização ligada" ou
   "sem autorização" (estado efetivo de `support_access`, contexto `platform`).
2. **Entrada** (Auth, rota nova da sessão de suporte): confere a família de impersonação viva e o
   operador `admin`/`superadmin` ativo, a guarda atual da conta sobre a criança e o estado efetivo
   `allowed` de `support_access` (negativa de qualquer responsável vence; texto publicado). Emite
   uma sessão de estudo de SUPORTE da criança: `act` em modo leitura, prazo de até 30 minutos (o
   menor entre isso e o da família de suporte), registro de auditoria com operador, criança e as
   decisões de autorização usadas. Provavelmente precisa de migration no Auth (a entrada de
   suporte), depois da junção da Escola.
3. **Renovação**: não passa dos 30 minutos; cada renovação confere de novo operador, guarda e
   autorização. Desligada a autorização, a sessão cai.
4. **Escopo de aprendizagem**: o leitor da sessão devolve o `verifiedActor` de adulto com
   `supportCaseId` = a entrada de suporte (o contrato já prevê o campo e hoje recusa qualquer
   valor). O `access-identity` do Auth passa a aceitar esse `supportCaseId` só com a entrada viva,
   e só para ler.
5. **Members**: a trilha nativa aceita a sessão de suporte de estudo só em leitura (o Gateway já
   barra escrita em modo leitura com `IMPERSONATION_READONLY`; o Members recusa de novo).
6. **Kids**: o seletor de suporte mostra as crianças convertidas e abre a sessão nova.

## Feito (08/12, worktree, sem push)

| Commit | O quê |
|---|---|
| 36ac3e845e | Finalidade `support_access` no Core; rótulos no Admin e no cartão da Família |
| 2d703a31ae | Core: contexto Kids `support` (`{ kind, sessionId }`), cabeçalho `x-auth-kids-context: support` |
| fe089d7560 | Gateway: `kids.support` exige `pfl` + `act` em leitura; só GET nas rotas da criança |
| 8374d0a3fe | Gateway: rotas `/auth/support/children` e `/auth/support/children/:id/view` (a entrada é controle permitido em leitura) |
| c03d8bb66d | Auth: entrada, emissão, conferência a cada pedido e na renovação; log `auth.support.child_view.entered` |
| 9beafd6787 | Auth: escopo de aprendizagem e controle de acesso (só `read`) pela sessão de suporte |
| c9425113d9 | Members: a requisição de aprendizagem aceita `kids.support` em leitura |
| 0ec46a5393 | member-shell e Kids: sessão, portão das páginas, mídia só leitura, BFF e seletor |

Sair da área da criança é o logout de sempre (revoga a família); para voltar, o suporte entra de
novo pelo Admin.

## Falta

- Migration do Auth para a finalidade nova (CHECK de `consent_policies` e `assurance_policies`),
  gerada só depois da junção da Escola (auth 0058) publicada.
- Teste SQL do repositório (`validateSession`, `allowed`, `guardedChildren`) com guarda e
  autorização reais.
- Publicar o texto aprovado na staging (Admin → Autorizações), depois do deploy da migration.
- Conferir na staging com uma família de teste: ligar a autorização, entrar pelo Admin, ver a área,
  desligar e ver a sessão cair.

## Revisão de segurança (08/12) e lacunas conhecidas

Corrigido em 5a2dd76c08: a troca de modo da impersonação ignorava o contexto `kids.support` e
emitia uma sessão de perfil fora do teto e da autorização, em escrita; o logout de "todas as
sessões" pela sessão de suporte derrubava a família; a lista de irmãos aparecia ao suporte.

Lacunas de funcionamento (recusam, não liberam): na área da criança vista pelo suporte, os
downloads de material, o Pensa, o player de atividades, o perfil da criança e o Arquipélago ainda
respondem recusa ou erro, porque só aceitam a sessão do aluno. Ficam para a conferência na staging.

## Conferência na staging (08/12, família de QA)

- O texto do `support_access` está publicado na staging (política `825f80ea`, hash `687a5d90…`,
  conferido igual ao texto aprovado).
- Ligar a autorização no Família, entrar pelo Admin ("Entrar como" no Kids) e abrir a área da
  criança funcionou: a lista mostra a criança com `supportAllowed: true`, a entrada responde 200, a
  faixa diz "Sessão de suporte somente leitura" e o token leva `kids.support` com o operador.
- Escrita recusada: `IMPERSONATION_READONLY`.
- Desligar a autorização derruba a sessão na hora (401 "Acesso encerrado ou vencido" e o Kids
  manda ao login).
- **Defeito achado e corrigido:** a lista de cursos (Início, Trilhas) caía em erro, porque a origem
  das aulas no Auth (`readLearnerLegacyOriginContext`, V1 e V2) só aceitava a sessão de estudo. A
  conferência do suporte virou uma função comum (`readSupportStudyScope`), usada pelo armazenamento
  e pela origem. Prova: o caso novo de `packages/auth/tests/db/support-child-view.test.ts`.
- **Ainda recusam o suporte** (só leitura, nada é liberado a mais): a gamificação, as missões, o
  avatar, o quarto e as trilhas da faixa (`ownPersonaActor` do Members recusa toda sessão de
  suporte) e os murais da criança no Hub (`/hub/my-walls`, `KIDS_ONLY`). Abrir essas leituras ao
  suporte é decisão à parte.
- **09/12, decisão da Helena (abrir só para olhar):** o Members passou a aceitar o suporte nas
  leituras de pontos, missões, avatar, casa, quarto e trilhas (`ownPersonaReadActor`); a visita do
  suporte não gasta a comemoração da faixa nova. O Hub também lê como a criança (murais, Clube e
  Mural), com a trava `assertSupportReadOnly` no começo de todo pedido (só GET e HEAD).
- **09/12, na staging:** as Trilhas abrem para o suporte. Pontos, missões, avatar, quarto e casa da
  criança de QA respondem 409 para qualquer sessão, inclusive a dela: ela só tem o registro da
  admissão, sem âncora (a ancoragem do lote V3 não pegou quem não tinha criação V1). A frente da
  Escola corrige a ancoragem.
