# Bibliotecas de atividades — execução da fase 1

As bibliotecas formam um catálogo aberto: a equipe cria qualquer biblioteca pelo Admin (Escolar e Autonomia e Convivência eram exemplos; pode haver Matemática, Bíblia e outras). A biblioteca é identificada por um slug livre e imutável, compartilhado com os benefícios comerciais. A licença cobre o acervo aplicável e as novas publicações durante a vigência; este modelo não cria uma coleção limitada a seis atividades.

## Estado em 02/12/2026 (P1-10 em andamento, sem aceite)

| Bloco | Commit | Entrega |
|---|---|---|
| Slug livre | `7d579dd29` | `ActivityLibrarySlugSchema` (`^[a-z0-9]+(?:[-_][a-z0-9]+)*$`, 2..60) nos benefícios, na cotação (teto `FAMILY_QUOTE_MAX_LIBRARIES = 20`, sem repetição), nas concessões do Members e no diretório do funil. Os slugs antigos continuam válidos |
| B1 Core | `26ea8b8c5` | Biblioteca (`library.ts`), revisão editorial (`reviews.ts`), revisão publicada e retirada (`revisions.ts`), registro de material com licença (`materials.ts`), diagnóstico e qualificação (`publication-readiness.ts`) |
| B2 Members | `3cb0e8f1e` | Migration `0206_milky_microbe` (dez tabelas), `DrizzleActivityLibraryRepository`, serviços de autoria, bibliotecas, diretório e leitura infantil; prova `tests/proposta/p1-10.test.ts` |
| B3 HTTP | `c3f706bd0`, `531d91d45` | Rotas da equipe e internas no Members, factory do Gateway, diretório do funil por HMAC e entrega comercial que recusa biblioteca não publicada |
| Probe P1-05 | `410d7e068` | O Members de teste da P1-05 publica uma biblioteca pelo fluxo real de autoria (fixture compartilhada) |
| B4 Admin | `9d83180d7` | `/admin/bibliotecas`: BFF com 15 rotas, editor do rascunho, prévia, revisão por critério, publicação, retirada e envio de material |

### Decisões da usuária

1. Bibliotecas livres, sem enum fixo de tipos.
2. Publicar uma biblioteca exige ao menos uma atividade publicada e vigente; só então a venda recebe o id.
3. Revisão editorial por alguém diferente de quem salvou o rascunho, por critério, presa à prévia daquele hash exato.
4. Ponta a ponta, em blocos com commit próprio.
5. O adaptador do funil é desta frente (B3).

### Fluxo de autoria (servidor)

- **Biblioteca:** criar (`slug`, título 3..120, descrição ≤ 2000, `curriculumFramework` opcional), editar com `expectedVersion`, publicar ou arquivar. Publicar sem atividade vigente responde `LIBRARY_NOT_PUBLISHABLE`. A regra "escolar exige BNCC" virou política da biblioteca: com `curriculumFramework`, toda atividade precisa de referência curricular desse quadro (`CURRICULAR_REFERENCE_REQUIRED`).
- **Idempotência:** todo comando de escrita leva `requestId`. O ledger `activity_library_operations` guarda ator, tipo, impressão do comando e resultado; o mesmo comando do mesmo ator devolve o mesmo resultado, e outro comando com o mesmo id conflita.
- **Rascunho:** salvar com `expectedVersion` (`VERSION_CONFLICT` em corrida). Cada salvamento registra o autor em `activity_draft_authors`.
- **Prévia:** grava o hash canônico do conteúdo, a versão do rascunho e da biblioteca, o diagnóstico e o retrato dos materiais. O diagnóstico puro (`diagnoseActivityDraft`) aponta `LEARNER_DOCUMENT_REQUIRED`, `SOLUTION_REQUIRED`, `GUIDE_REQUIRED`, `CURRICULAR_REFERENCE_REQUIRED` e `SCHEMA_INVALID` por caminho; o servidor acrescenta `MATERIAL_UNVERIFIED` (material citado sem confirmação ou de outro público). A prévia vence (`PREVIEW_STALE`) quando o rascunho muda.
- **Revisão editorial:** `{previewId, contentSha256, decision, summary, criteria}`, com uma observação por variante × critério (ponto de partida e solução em `met|not_met|inconclusive`). `qualifyEditorialReview` recusa `REVIEW_CRITERIA_MISMATCH`, `BASELINE_ALREADY_SATISFIES` (o ponto de partida já cumpre tudo), `AUTHORIAL_GAP_MISSING` (critério de mudança autoral já cumprido no ponto de partida), `SOLUTION_NOT_MEETING` e `QUALIFICATION_INCONCLUSIVE`. Quem aparece em `activity_draft_authors` recebe `SELF_REVIEW`.
- **Publicação:** `{draftId, expectedVersion, expectedCurrentRevisionId, previewId, contentSha256, reviewId}`. Trava atividade e rascunho, confere a versão, o ponteiro vigente, a prévia atual pelo hash e uma aprovação válida da mesma prévia (`EDITORIAL_APPROVAL_MISSING`). Duas publicações concorrentes geram uma revisão e um `VERSION_CONFLICT`. Receber `reviewed: true` ou um UUID não prova nada: o publicar só aceita o `reviewId` resolvido no banco.
- **Revisões:** imutáveis, `UNIQUE (activity_id, number)`. A retirada é uma linha própria (`correction|pedagogical_error|safety|retired`, impacto 20..2000, substituta opcional); o CHECK só deixa `blocks_execution` em `safety`.
- **Materiais:** reserva por SHA-256 com público (`learner|guardian|professional|reviewer`), MIME, tamanho e licença (`licenseRef` sem espaços **e** `licenseNote`, as duas obrigatórias; sem elas a reserva responde `ASSET_LICENSE_REQUIRED` e nada é gravado). O arquivo sobe direto para o R2 privado em `activity-materials/<sha256>`, por uma URL que prende o SHA-256 do corpo (o R2 recusa outros bytes, inclusive depois da confirmação). A confirmação só chega pelo consumidor HMAC `admin-bff`: o BFF, com a sessão estrita da administração, relê o objeto e manda os fatos medidos, que o Members confere contra a reserva. O navegador nunca confirma arquivo.

### Leitura infantil e venda

- `ActivityLearnerService` decide o acesso por pedido (`LearnerAccessService.decide`, recurso `activity_library`, ação `read`), lê a revisão fixada por `revisionId`, entrega só variantes `home` pela projeção `toLearnerActivityContent` e só materiais `learner`. Guia profissional, variante profissional e solução nunca saem. Retirada `safety` bloqueia; os outros motivos mantêm a leitura fixada. **Está composto, mas sem rota pública no Gateway** até o player (P1-11).
- O funil pergunta o id pelo slug (`POST /members/internal/activity-libraries/published`, consumidor `funnel`). Resposta fora do schema é tratada como indisponível, nunca como ausente. A entrega comercial recusa concessão `activity_library` cujo id não seja de biblioteca publicada com atividade vigente (travas `FOR SHARE` depois das do ledger); um replay mantém o recibo já entregue.

### Exposição

- Members: `/members/admin/activity-libraries…`, `/activity-materials…`, `/activity-drafts…`, `/activity-previews/:id/reviews`, `/library-activities/:id/revisions`, `/activity-revisions/:id/withdraw`. A equipe lê; escrever, revisar, publicar e retirar são de `TEAM_ADMIN_ROLES`, só com sessão própria regular (sem suporte, perfil ou desktop) e `private, no-store`.
- Gateway: factory `activity-library-routes.ts` (`members-admin-activity-libraries-*` e `members-activity-libraries-internal-*`). A política do Kids bloqueia `/admin/` e `/internal/`.
- Admin: `/admin/bibliotecas` (ver o `CLAUDE.md` do Admin).

### Pendências para ligar na staging (coordenação)

- Criar `ADMIN_HMAC_SECRET` (24+ caracteres, o mesmo valor) no Railway do **Admin** e do **Gateway** e só então registrá-lo em `.railway/variables.ts`. Sem ele o Gateway não liga o consumidor `admin-bff` e o BFF responde 503 `ADMIN_HMAC_NOT_CONFIGURED` na confirmação de material; o resto da autoria funciona.
- Acrescentar `x-amz-checksum-sha256` aos cabeçalhos da regra CORS `admin-direct-upload` dos buckets privados (`bun scripts/r2-cors-private.ts` em `packages/admin` mostra o proposto; `--apply` grava e relê). O PUT do material assina o SHA-256 do corpo; sem o cabeçalho liberado, o navegador barra o envio.
- O funil usa o consumidor `funnel` que já existe.
- A publicação real de bibliotecas e atividades é da coordenação e da P1-19 (conteúdo).

### Fora desta rodada (registrado)

- **Qualificação nativa:** a prova desta rodada é a aprovação editorial por critério ligada ao hash. Rodar `native_check` pelo `ProjectExecutionChecker` exigiria ler projetos do R2 no Members; fica para a P1-11, sem fingir verificação.
- **Edições de coleção** (`collection_editions`), associações curriculares e políticas de acesso por biblioteca: adiadas.
- **Player e rota infantil:** P1-11. **Conteúdo vendável:** P1-19. "Variante aparelho" do plano é o campo `devices` da variante.

## Contratos preparados no Core

`activity-library` contém referências de materiais por identidade e hash, ficha de conteúdo, variantes, etapas, critérios, rascunhos, comandos e projeção infantil. Não contém ORM, outro motor de jogos ou decisão de acesso. Os projetos e documentos referenciados precisam ser resolvidos e verificados pelo dono do material com os formatos nativos existentes.

A atividade distingue construir, completar e adaptar. Cada variante descreve a contribuição autoral, mudanças necessárias, ponto de partida, solução, duração estimada, pré-requisitos, apoios, alternativas e dispositivos. Cada etapa possui seu documento do aprendiz. A construção usa o baseline declarado; continuações e importações apontam somente para projetos anteriores. A experimentação usa a etapa mais recente do projeto principal e ocorre depois da última edição.

Critérios de artefato são distintos das ações do aprendiz. É obrigatório indicar ao menos uma mudança autoral no artefato e vinculá-la à construção do projeto principal em cada variante. Ainda faltar jogar ou responder à reflexão não demonstra que o baseline tem espaço de construção. `requiresAuthorialChange` registra a intenção editorial; não comprova que houve uma avaliação. O qualificador real precisará demonstrar a lacuna no baseline e o atendimento na solução, com avaliação nativa ou revisão editorial documentada, ligadas à versão e aos hashes. Resultado inconclusivo bloqueia publicação. Não se infere aquisição de habilidade, diagnóstico, autoria por percentual de código ou por contagem de cliques.

O guia doméstico é exigido quando há variante doméstica; o profissional, quando há variante profissional. Não são criadas referências fictícias para uma audiência inexistente. A referência curricular escolar precisa identificar BNCC, código e documento de origem, mas o parser não verifica a correção desse vínculo. A validação curricular, pedagógica, de aparelhos e de licenças pertence ao fluxo de qualificação antes da publicação.

Materiais infantis não podem usar a solução de nenhuma variante da revisão, por ID ou hash. Uma identidade de material não muda de conteúdo ou finalidade dentro da ficha. Referências imutáveis não são URLs abertas de armazenamento. O registro dono deverá confirmar hash, tipo, versão nativa e disponibilidade antes de permitir publicação ou entrega.

## Rascunho e leitura infantil

O rascunho representa explicitamente campos ainda vazios, documentos/projetos não definidos e etapas em elaboração. Ele pode ser salvo sem simular conteúdo publicável. Publicação usa outro contrato, com versão esperada, versão publicada anterior, preview e hash revisado. O servidor deverá resolver esse preview e seus resultados reais; receber um UUID ou `reviewed: true` não é prova de qualificação.

A projeção infantil usa uma lista própria de campos. Exclui solução, guias de adultos e regras privadas de verificação. Antes de produzi-la, o serviço precisa resolver publicação, licença, audiência, variante e política atual do perfil. A função pura do Core não autoriza acesso nem transforma um rascunho em publicação.

## Provas e trabalho aberto

A revisão independente encontrou três problemas estruturais: solução privada de outra variante podia aparecer no baseline, a escolha interna do ponto de partida ainda era mutável e os guias eram exigidos para audiências inexistentes. Os três casos foram reproduzidos com testes falhando e corrigidos. Contratos e projeção têm 18 testes e 77 asserções aprovados. A distinção artefato/ação também foi conferida na revisão.

Depois do B1–B4, as provas são: Core 30 testes (`activity-library.test.ts` 18, `activity-library-authoring.test.ts` 12); Members `tests/proposta/p1-10.test.ts` 9 em PostgreSQL real (os cinco cenários do plano mais material sem licença, material sem confirmação, `SELF_REVIEW` e prévia vencida, publicação sem aprovação, replay do `requestId`, biblioteca sem atividade, entrega comercial e retirada), `tests/db/activity-library-delivery-lock.test.ts` 2 e `tests/activity-library-routes.test.ts` 5; Gateway 2; funil 3; Admin BFF 8, tela 5 e o teste de navegador `tests/activity-library-browser.mjs` em cinco larguras. Nenhuma atividade real foi publicada; a P1-10 permanece `in_progress` até a revisão da coordenação, o aceite da P1-03 e os aceites humanos.

## Configuração conferida pela coordenação em 02/12/2026

O par `ADMIN_HMAC_SECRET` foi criado com o mesmo valor no Admin e no Gateway da
staging, sem disparar deploy. O segredo não está neste repositório. O inventário
`.railway/variables.ts` preserva o par somente na staging; os processos recebem a
configuração no próximo deploy aprovado pelos gates. Produção não foi alterada.

O CORS do bucket `testes-privado` foi atualizado e relido com sucesso para liberar
`x-amz-checksum-sha256` na regra `admin-direct-upload`. A prévia revelou que o script
anterior retiraria uma origem de download já usada pelo Admin; o merge foi corrigido
antes de aplicar. Agora preserva origens, métodos, cabeçalhos e regras existentes;
a confirmação compara a configuração inteira, tolerando a ordem da API S3.
O teste de regressão falhou com o merge antigo e passou com a correção; oito testes
CORS privados/públicos passaram. A atualização não enviou arquivos nem substitui o
aceite do fluxo de materiais no navegador e a revisão integrada da P1-10.
