# Continuidade da Escola — Implementation Plan

> Execução nesta sessão com a skill executing-plans, em lotes verificáveis; não delegar nem
> interromper para nova aprovação do desenho já aprovado pela direção.

**Goal:** fechar os limites de herança de assinatura, aprendizagem sem conta e mural contido.
**Architecture:** custódia no Auth, fontes/alocações no Members, autoridade escolar atual no
Institutions e conteúdo/aprovação no Hub; o perfil é estável entre escola e família.
**Tech Stack:** Bun 1.3.11, TypeScript, Elysia, Drizzle/Postgres, Next.js/member-shell; GitHub CI.
**Spec:** `docs/plans/2026-12-05-escola-continuity-design.md`.

## Restrições globais

- Sem produção, cobranças, mensagens ou leitura de dados de clientes.
- Preservar worktrees e lotes locais não aceitos. Candidata remota de teste não concede aceite.
- Tudo que for teste, build, Postgres, geração pesada ou navegador roda no GitHub.
- Reutilizar as portas existentes e a borda única, com concessões do perfil e autoridade atual.
- Não retirar recusa de segurança antes de existir o produtor e a prova correspondente.
- Migrations somente pelos geradores oficiais, com ordem e compatibilidade conferidas.

## Lote S01 — vaga por perfil e transição comercial

Arquivos a inspecionar/alterar: Auth `schema.ts`, `school-access.repository.ts`,
`learner-storage.repository.ts`, produtores de origem comercial e admissão; Core contratos de
identidade/aprendizagem; Members `access-rights`, `CheckAccessService`,
`LearnerLegacyRecordedAccessService`, leitores das ferramentas e acesso em lote; Família
gestão de vagas existente. Não tocar na A2 da Escola.

- [x] Localizar o limite, seus produtores e os consumidores V1+sombra.
- [x] Isolar a implementação da frente Escola em andamento.
- [ ] Fixar a proveniência persistida do modelo comercial e a projeção atual pelo Auth.
- [ ] Escrever e executar no GitHub a regressão: resgatar perfil com plano cheio não concede o
  master da conta; licença da escola continua somente nos recursos/contextos concedidos.
- [ ] Integrar a mesma política nos leitores de curso, ferramenta, mural e capacidades; preservar
  avulsos e fontes históricas sem assumir que legado foi migrado.
- [ ] Completar escolha de vaga para perfil já existente, usando reserva/autoridade nativas;
  conferir corrida pela última vaga e repetição do mesmo pedido.
- [ ] Qualificar SQL/HTTP reais, tipos, regressões e registrar o SHA antes de integrar o lote.

Casos mínimos no teste de regressão:

```ts
// Fonte familiar de capacidade 1: A está alocado; B veio da escola e foi assumido.
expect(await access(B, { kind: 'free_tool', tool: 'studio' })).toEqual('denied')
expect(await access(A, { kind: 'free_tool', tool: 'studio' })).toEqual('allowed')
// Encerrar a escola não revoga uma fonte familiar independente nem apaga trabalho.
```

## Lote S02 — fatos e trabalhos do aluno no tablet

Arquivos: Core `learning-identity`; Auth produtor da sessão escolar; Members
`school-student.service.ts`, `school-student-lessons.repository.ts`, contratos/gravadores
canônicos de aprendizagem, criações e migrações; Gateway política escolar e rotas; member-shell
e Kids player escolar.

- [ ] Contrato discriminado de identidade e proveniência institucional sem conta fictícia.
- [ ] Gerar expansão dos fatos, preservando chaves por sujeito e exigência de conta no adulto.
- [ ] Reutilizar tentativas/partes/rascunhos/entregas e critérios reais no contexto escolar.
- [ ] Ligar os consumidores/BFF e manter isolamento por sessão, perfil, escola e revisão.
- [ ] Provar criar → salvar → reabrir → responder → concluir → assumir → continuar no MESMO id.
- [ ] Provar revogação, troca de aluno no tablet, repetição e regressões de família/adulto.

## Lote S03 — mural escolar e aprovação por revisão

Arquivos: Core contrato privado de autoridade; Auth sessão escolar/equipe; Institutions fonte
atual de matrícula/turma/função; Hub `access-resolution.service.ts`, `institution-wall.service.ts`,
publicação, leitura/anexos e esquema de revisão/aprovação; Gateway e BFFs correspondentes.

- [ ] Implementar fonte privada atual com lease curto e recusa em indisponibilidade.
- [ ] Usar a mesma autoridade nas leituras e escritas, respeitando segmento/alcance docente.
- [ ] Submeter versão do jogo para aprovação; conferir revisão/hash na decisão e na publicação.
- [ ] Nova versão não herda aprovação; remoção de vínculo vale também em links/anexos.
- [ ] Provar HTTP/SQL com escolas A/B, professor removido, revisão concorrente e fontes fora.

## Entrega

- [ ] Atualizar README, guias dos pacotes e relatório de QA por lote, sem declarar só o esqueleto
  como funcionalidade pronta.
- [ ] Rever composição atual com outras frentes, integrar somente o que está qualificado.
- [ ] Registrar CI, SQL, navegador, migrations e diferença entre código enviado e deploy observado.
