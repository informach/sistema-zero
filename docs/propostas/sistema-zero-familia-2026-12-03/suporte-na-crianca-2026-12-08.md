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
