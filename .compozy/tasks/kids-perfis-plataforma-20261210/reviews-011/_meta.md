---
provider: manual
pr:
round: 11
created_at: 2026-12-10T19:59:56Z
---

## Summary
- Total: 3
- Resolved: 3
- Unresolved: 0

## Escopo

Diagnóstico dirigido das falhas Hub no CI6 ed793689ff, priorizando publicação adulta e segurança da migration0042. Fixtures de faixa ausente, curadoria staff e mediação Kids são adequações de testes aos requisitos finais; não são achados produtivos por si. Explorador obrigatório leu a regra de migrations, o teste de segurança e o migrador. Não houve typecheck, comando pesado, deploy ou edição de fonte de produto pelo revisor.

## Revalidação

Três defeitos produtivos registrados e corrigidos: pré-moderação aplicada indevidamente à publicação adulta, CHECK bloqueante na nova coluna e consulta de autoridade institucional que derrubava a lista mista do sino. Revisor conferiu os deltas e executou: dois casos adultos2/32; Kidscohorts+migration-safety10/554; isolamento institucional11/1285; PostgreSQL Hub3/303 com o enum gerado e migrations oficiais. Journal/snapshot publicados até0041 preservados. A regressão de disponibilidade sem learningActor é uma fixture de autoridade atual, não foi usada para abrir um bypass de produto.

As demais adequações de fixtures e o gate completo Hub/CI permanecem na frente principal; esta rodada não afirma que a suíte global esteja verde. O helper de testes mantém faixa desconhecida por padrão e aprova publicações por uma etapa real explícita nos cenários que começam com conteúdo aprovado. Não houve alteração de fonte pelo revisor.

## Rechecagem final das fixtures da rodada011

Diff de helpers, protocolo sintético e cenários de integração conferido sem novos achados. Helpers Approved conservam a Response original, inclusive pending, e executam aprovação pela rota HTTP real como etapa separada. O fato etário continua null por omissão; apenas cenários conhecidos selecionam faixa. learnerHeaders identifica sessão de perfil sem fornecer a faixa. Erro de transporte do fake é projetado como HubActorIdentityUnavailableError, como no gateway real; listas não abrem coorte sem a fonte. A revogação mantém assert de bloqueio e exige nova consulta, sem fixar uma quantidade incidental de RPCs. Contadores de ações preservam o baseline da aprovação inicial.

Verificação independente dos seis arquivos centrais (showcase, reservas, threads, Clube, Mostra adulta e retorno da moderação):87pass/417expectativas. Isso inclui a consulta adulta com ator qualificado e recusa sem ele. Biome dos sete arquivos centrais/source/native-harness e gitdiffcheck passaram.

Explorador obrigatório e revisor conferiram a alteração isolada em Pensa/e2e/native-server: grants de repertório anterior são congelados pelo repositório real somente no banco descartável deste harness. Não há mudança na fixture compartilhada, papel, catálogo global, crédito, cota ou autoridade de produção. O contexto continua usando o leitor normal do Members. Não se executaram tipos ou navegador nesta rechecagem; o E2E nativo continua no gate remoto da frente principal. Nenhuma nova pasta/issue criada e nenhuma fonte de produto alterada pelo revisor.
