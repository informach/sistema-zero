# Continuidade da Escola — passagem para outra frente

> **Estado atual (06/12, depois do C5):** a frente Escola fechou os cinco itens de "Trabalho
> restante" (C1 a C5, abaixo), na staging **local**. O aceite conjunto está nas provas por pacote
> (seção C5 de `docs/implantacao/escola/README.md`, com a tabela do que é real e do que é dublê).
> O tablet e o mural da escola **não estão no ar**: falta o CI da junção, a implantação na ordem do
> C4 e a conferência na staging. O que segue contido, com o motivo, está na mesma seção C5. As
> frases de 05/12 abaixo ("não está concluída") são histórico.
>
> **Revisão final (06/12):** os achados da revisão de código e de segurança estão corrigidos na
> staging local (seção "Revisão final" do README da Escola): o crachá não lê nem escreve a conta
> pelo `/auth/me`; ligar o perfil da família só sem trabalho da escola; o mural pausado tira e não
> aprova; lotes de autores no hub; a frase do K3; as CHECKs NOT VALID do Hub com a 0038; a origem
> escolar por escola; a busca longa. Implantação: Members antes do Auth e a 0038 do Hub num deploy
> depois da 0035 a 0037.

## Escopo do encerramento

Em 05/12, Helena pediu encerrar o lote técnico em andamento, atualizar a documentação,
integrá-lo à **staging local** e parar para outra frente continuar. Este registro é a referência
atual; os relatos anteriores nos planos são histórico. Não há autorização de implantação neste
encerramento. A abertura completa do tablet e do mural **não está concluída**.

- Candidata: `feat/escola-continuity-20261205`, em `D:/sz-escola-continuity-20261205`.
- Destino local: `staging`, em `C:/Users/tocha/projects/sistema-zero-fase1-20261129`.
- Base da outra frente preservada: A4 `5700a4a6f7`, incorporada por `62dda75603`, sem conflitos.
- A worktree principal `C:/Users/tocha/projects/sistema-zero` contém alterações de outras frentes;
  não é o destino deste merge. Não descartar arquivos nem trocar sua branch.
- Merge local realizado: `ea81b0d0ae20d669249efcfe39dd67aac0bbe04e`, sem conflitos;
  candidata `23a6dc09bc5e6f292f4924b522e329e5ba3d3da7`. Ver o fechamento abaixo.
- Não houve alteração de dados de clientes, R2 ou implantação de ambiente neste lote.

## Lote técnico fechado

### Origem, armazenamento e exclusão dos escritores antigos

O perfil escolar continua sendo o mesmo `learner_profile`. A origem institucional exige escola,
matrícula e nascimento original do perfil; conta criadora nula não vira conta da professora, da
escola, do responsável ou do próprio perfil. Perfis familiares anteriores conservam sua origem.
Os contratos de conta anteriores mantêm os bytes e hashes originais.

Registro canônico, geração dos arquivos, bindings de aula, fatos de aprendizagem, currículo,
gamificação, opiniões, Minha lista, persona, casa e filas de descarte receberam o ramo de origem
institucional e as verificações/FKs correspondentes. A expansão do esquema não equivale a ligar
todos os consumidores: alguns continuam propositalmente contidos, descritos adiante.

O marcador permanente `members.creation_profile_origins` impede que os seis gravadores V1
ocupem o namespace Kids de um perfil institucional. Abrange `creations`,
`creation_inventory_floors`, `studio_sealed_heads`, `studio_sealed_objects`,
`pinta_causal_units` e `pinta_causal_objects`. O namespace adulto com o mesmo UUID permanece
separado. Um histórico V1 existente impede a admissão escolar; não há adoção automática de
arquivos nem reconstrução de identidade por conteúdo.

A cerca usa conflito na chave única, inclusive quando uma transação antiga possui snapshot
REPEATABLE READ anterior à admissão. A prova usa duas conexões PostgreSQL reais e exige erro
`40001`, rollback e ausência da escrita indevida. O marcador não pode ser editado ou apagado.

### Publicação e efeitos duráveis

O Hub grava o fato assinado de publicação junto com o tópico e a fila de entrega. O Members
confere a identidade/origem/geração e o lifecycle atual no Auth, exige perfil já admitido e grava
o marco `course_showcased` e seu recibo na mesma transação. Reenvio não duplica o marco;
reaproveitar o tópico com outro fato conflita; falha no recibo reverte o marco. A notificação não
fabrica perfil, sessão de estudo ou licença. A notificação antiga com conta concreta continua
com seu contrato; enviar apenas uma conta nula não ativa o contrato novo.

Bindings e operações de autoria, reação, leitura e moderação do Hub com origem institucional
comparam a proveniência completa. Dois valores NULL não significam a mesma origem. Isso também
**não reabre** o mural escolar.

### Fronteiras nativas da aula

`createSchoolLearningExecutionRequest` captura a fonte privada atual do Auth para o crachá.
O dispatcher `nativeLearningExecutionRequest` escolhe esse ramo antes de consultar qualquer
leitor de conta. Falta de produtor, cabeçalho de conta/suporte ou alteração da revisão da fonte
fecha a requisição. As janelas curtas e seus budgets não são renovados depois de espera ou erro.

`SchoolLessonAuthorization` atende autorização de curso e aula sobre catálogo atual, vaga
atual e o mesmo contexto de armazenamento. Aceita apenas curso publicado da Jornada
compartilhada, Kids, gravado e para a criança. A projeção `LearnerCourseService.schoolDetail`
reutiliza o leitor SQL e a projeção de curso existentes, com fonte `institution_contract`, sem
matrícula fictícia ou consulta de direito da conta. A prova SQL cobre projeção e revogação da vaga.

O dispatcher está composto nos consumidores nativos de aula/progresso/quiz/runtime Python.
O Gateway ainda não abre esses caminhos para o crachá. A admissão explícita
`SchoolLearningAdmissionService` e o escritor `NativeLessonCreationsService` permanecem
preparados, sem nova rota pública/BFF. O transporte privado de entrega de galeria/Pinta continua
restrito ao ator de conta até receber seu corte completo.

As três rotas E6 já existentes (`/members/school-student/lessons/:id`, posição e conclusão)
**conservam sua implementação anterior**. Não foram trocadas pelo escritor nativo antes de
existir entrada, admissão e arquivos completos. Isso evita quebrar o percurso atualmente exposto.
Na retomada, substituir esse percurso de uma vez depois dos testes, retirando o gravador antigo.

## Migrations e cuidados para a próxima frente

- Members `0263` a `0274` e Hub `0033`/`0034`: expansões oficiais já incluídas, com origem da
  geração registrada nos planos. Não regenerar o histórico ou editar snapshots/journal.
- Revisão final (06/12): as CHECKs da Hub `0035`/`0036` (não publicadas, renumeradas na junção e na publicação)
  passaram a `NOT VALID` no próprio SQL, e a nova `0038_school_hub_origin_validate` (custom do gerador)
  valida cada uma com `lock_timeout`. Subir a 0038 num deploy depois da 0035 a 0037.
- Members `0274_school_storage_origin`: marcador dos gravadores, gerado oficialmente no run
  [47538007035](https://github.com/informach/sistema-zero/actions/runs/47538007035), base
  `1694b3d0c1e5eb8d3130c25a2d5433e52c15ee66`.
- Members `0275_school_legacy_creation_fence`: scaffold **custom** criado pelo mesmo gerador;
  apenas seu SQL customizado foi preenchido. Journal e ambos os snapshots foram copiados
  literalmente do artefato. Prefixo do journal, ordem de timestamps e `prevId` foram conferidos.
- `0275` usa `LOCK ... NOWAIT`: se houver gravador ativo, a futura migração deve falhar e ser
  refeita quando as escritas drenarem. Não retirar essa proteção para um deploy passar.
  Também recusa origem institucional com histórico V1 misturado; investigar a origem dos dados,
  sem apagar arquivos nem classificá-los como escolares por conveniência.
- A cópia de autoria do SQL em `docs/plans/sql/2026-12-05-school-legacy-creation-fence.sql` é
  referência de revisão, **não um comando para executar à parte**.
- Nenhuma migration foi aplicada a staging remota ou produção por esta sessão. As provas usam
  bancos descartáveis nos workflows.

## Trabalho restante, em ordem de retomada

1. **Completar arquivos e admissão do S02.** Compor `LessonCreationAccessService` e
   `NativeLessonCreationsService` com transporte privado de propósito específico. Conferir bytes,
   gzip, formato, fingerprint, partes e intenção imutável no BFF; assinar apenas endereços
   derivados da fonte e confirmar com uma fonte atual nova após o trabalho de arquivos.
   Não reutilizar recibo de ferramenta livre, ator de pai ou permissão de outra operação.
   Ligar leitura e escrita nos três clientes de rascunho de aula e na entrega de galeria/Pinta.
   - **C1 (frente Escola, 05/12):** fechado o caminho dos rascunhos da aula do crachá. Serviço
     `SchoolLessonCreationsService` com admissão explícita antes da reserva e leituras sem
     materializar; transporte privado `POST /members/internal/school-student/lesson-creations/`
     (HMAC do member-shell, 18 rotas exatas na borda); BFF do Kids
     `/api/escola/aulas/:lessonId/rascunhos/...` com tíquete, assinatura derivada da fonte, byte
     proof e confirmação com fonte nova; cliente `createSchoolLessonDraftCloud` dos três blocos.
     Corrigidos dois defeitos do escritor preparado (FOR UPDATE OF qualificado e `Date` cru).
     Prova SQL real em `members/tests/db/school-lesson-creations.test.ts`. Detalhes e limites na
     seção C1 de `docs/implantacao/escola/README.md`.
   - **Ainda em aberto deste item:** a entrega de galeria/Pinta do crachá (vai com as entregas do
     C2) e o player do tablet montar o cliente (C2). As partes do Estúdio já guardadas dependem do
     gzip declarado pelo aparelho (limite registrado no C1).
   - **C2 (05/12):** o player do tablet monta o cliente dos rascunhos. A entrega do desenho do Pinta
     e a entrega pela galeria do crachá **continuam em aberto** (a entrega privada só aceita ator de
     conta; a fonte escolar tem de ser o objeto canônico do C1). Ver o limite na seção C2.
   - **C2b (05/12):** a entrega do desenho do Pinta do crachá fechou, do objeto canônico do C1 (ver
     o item 2). A entrega pela galeria **continua fechada** ao crachá, com recusa explícita.
2. **Completar a entrada e o player do crachá.** Auth já dispõe de tablet/crachá/entrada/
   renovação/saída. Faltam cookies HttpOnly, renovação específica da sessão escolar, BFF,
   isolamento da navegação e uso do player comum com sua autoridade real. Sessão escolar não
   possui refresh token de conta nem pai fictício. Ligar a admissão explicitamente antes da
   primeira escrita; não materializar o perfil por um GET. Abrir apenas os caminhos exatos no
   Gateway depois que todas as dependências funcionarem.
   - **K (frente Escola):** a entrada, os cookies HttpOnly, a renovação da sessão escolar, o BFF do
     tablet e o isolamento da navegação já estavam prontos.
   - **C2 (frente Escola, 05/12):** fechado o player comum com a autoridade real. A admissão
     explícita (`SchoolLearningAdmissionService`) vem antes de toda escrita do crachá no
     `LearningExecutionService`; leituras nunca admitem. `GET /members/courses/:slug` despacha o
     crachá para `schoolDetail` (slug ou id da atividade). A borda abre ao crachá só os caminhos
     nativos provados, caminho por caminho; o BFF `/api/escola/membros/*` (member-shell
     `routes/school-learning.ts`) leva só esses caminhos, com a sessão e a prova da página; o
     documento do tablet declara o BFF (`sz-lesson-api`) e o player comum fala com ele, com os
     rascunhos do C1. Saíram as três rotas da aula do E6, o gravador antigo
     (`DrizzleSchoolStudentLessonFacts`), `SCHOOL_LESSON_GATED` e a vista de leitura do K3. Prova
     SQL real em `members/tests/db/school-lesson-player.test.ts`. Detalhes e limites na seção C2
     de `docs/implantacao/escola/README.md`.
   - **Ainda em aberto deste item (limites do C2):** entrega do desenho do Pinta e pela galeria;
     ambiente Python, aquecimento e análise da linguagem (necessários para a prova Python do C5);
     certificado, mural, ajuda da aula, ação na plataforma e downloads continuam fechados ao crachá.
     Os gravadores canônicos dão XP, moedas e conquistas ao perfil da escola (origem
     institucional); alinhar as telas do Família que dizem o contrário (C3).
   - **C2b (frente Escola, 05/12):** fechados o Python e a entrega do desenho do Pinta do crachá.
     O ambiente Python (`studio-runtime`), o aquecimento (`project-check/warm`) e a análise da
     linguagem abriram na borda e no BFF, caminho por caminho; a decisão sai do Members presa ao
     perfil e à sessão, e a página recebe só a sessão (`school_tablet_session_v1`). O projeto da aula
     no tablet é guardado pela sessão do crachá (`lessonProjectViewerId`). A entrega do Pinta vai
     pelo transporte privado `POST /members/internal/school-student/lesson-deliveries/pinta/...`,
     só do objeto canônico confirmado do C1, com a admissão antes da cópia e o gravador canônico.
     A régua `schoolTabletCompletion` não fecha mais por Python nem pelo Pinta da aula. Prova SQL
     real em `members/tests/db/school-lesson-c2b.test.ts`. Detalhes e limites na seção C2b de
     `docs/implantacao/escola/README.md`.
   - **Ainda em aberto deste item (limites do C2b):** a entrega pela galeria (o formato da galeria
     não tem o corte para o objeto canônico da aula); certificado, mural e qualquer publicação,
     ajuda da aula, ação na plataforma e downloads seguem fechados ao crachá, com recusa explícita
     na publicação e na galeria. O C5 faz a prova JS e Python ponta a ponta; a prova de navegador
     do clique "Enviar" do Pinta no tablet não entrou no C2b.
3. **Concluir admissão após o resgate e consumidores do S01.** O resgate deve manter perfil,
   nascimento, origem, geração dos arquivos e progresso, sem herdar assinatura de conta cheia.
   A origem comercial por perfil, a escolha idempotente de vaga e provas de capacidade já
   existem. Ainda conferir o corte de todos os consumidores e a admissão familiar da origem
   institucional. Preservar avulsos, bolsas e contrato escolar em seus próprios recursos/ações.
   Não marcar admissão como pronta sem a materialização correspondente.
   - **C3 (frente Escola, 05/12):** fechada a admissão do perfil assumido da escola. O claim da fila
     de admissão do Auth lê a origem da matrícula original e o nascimento; o worker chama a rota
     privada `POST /members/internal/kids-journey/admission/institutional`, que faz a mesma admissão
     do crachá (registro com conta criadora nula, âncora, cinco recibos e Jornada Kids), repetível,
     sem adotar histórico V1 nem a Jornada gravada na conta. O Auth só marca pronto com o recibo do
     mesmo pedido. Antes, o perfil ficava pendente para sempre ou com a Jornada na conta da família.
     O crachá do perfil criado pela família (`link_existing`) segue sem rascunhos no tablet (sem
     ativar a fonte canônica por perfil, pelo desenho): o tablet, o cartão da professora e o Família
     agora dizem a verdade. As Maestrias saíram da chave-mestra da conta para o perfil de alocação.
     Prova SQL real em `members/tests/db/institutional-family-admission.test.ts` e no caso C3 de
     `auth/tests/db/school-access.test.ts`. Detalhes e limites na seção C3 de
     `docs/implantacao/escola/README.md`.
   - **Revisão do C3 (05/12):** a fila de admissão do Auth lê a origem por job, fora da transação do
     claim (um job torto espera sozinho com `ORIGIN_UNAVAILABLE`); a rota da conta do Members recusa
     o perfil da escola com 409 `PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN` antes de gravar e o Auth
     nunca trata isso como pronto; as Maestrias do perfil de alocação decidem pela Jornada coberta
     para o próprio perfil e, sem o Auth, respondem indisponível (sem cair na conta); o tablet e o
     cartão da professora leem o modo da fonte global das criações. O Progresso do Família já lia o
     perfil assumido pela guarda do Auth (prova SQL nova); o defeito real era o resumo semanal por
     e-mail, corrigido. Os gravadores V1 recusam o perfil assumido com
     `CREATION_PROFILE_SCHOOL_ORIGIN` (409) antes de gravar, com o texto no editor. Detalhes na
     "Revisão" da seção C3 de `docs/implantacao/escola/README.md`.
   - **Ainda em aberto deste item (limites do C3 e da revisão):** não há gravador canônico montado
     para a família em casa, nem das ferramentas livres (`NativeFreeCreationsService`, preparado e
     sem rota) nem dos rascunhos da aula (`NativeLessonCreationsService`, só o transporte do
     crachá). O perfil assumido não guarda em casa o Estúdio, o Pinta e o Molda (livres e da aula) e
     não vê em casa os rascunhos guardados no tablet: é pré-requisito do aceite do C5 ("continuar nos
     mesmos ids e arquivos"). Catálogo, missões e Zappy, liga e ranking, oficina ao vivo, equipe do
     Pensa, publicação do Estúdio livre no Hub e o público dos recados ainda leem a conta. O rascunho
     no tablet do perfil da família espera o corte global da fonte das criações.
   - **C3b (frente Escola, 06/12):** fechados os rascunhos da aula em casa do perfil assumido da
     escola. O mesmo escritor canônico do tablet (`NativeLessonCreationsService`), com a fonte atual
     do Auth da sessão do perfil, só para a origem institucional já admitida (sem admitir nem
     materializar; o perfil da família segue no V1, um gravador por perfil). Transporte privado
     `POST /members/internal/school-origin/lesson-creations/:tool/:blockId/{read,download,reserve,
     intent,confirm,remove}` (HMAC do member-shell, 18 rotas exatas na borda); BFF do Kids
     `/api/aulas/:lessonId/rascunhos/...` com as mesmas conferências de bytes do C1; a leitura da
     aula diz `lessonDraftSource: 'canonical'` e o player de casa troca de nuvem. O rascunho do
     tablet abre em casa nos mesmos ids e arquivos. Prova SQL real em
     `members/tests/db/school-origin-lesson-creations.test.ts`. Detalhes e limites na seção C3b de
     `docs/implantacao/escola/README.md`.
   - **Ainda em aberto deste item (limites do C3b), para a coordenação:**
     - **Ferramentas livres do perfil assumido (Estúdio, Pinta e Molda livres):** seguem no V1, que
       recusa esse perfil com `CREATION_PROFILE_SCHOOL_ORIGIN` e o texto honesto. Ligar é o corte
       global da fonte das criações para esses perfis: portar seis pontos de chamada
       (`studio-full-client`, `studio-pro-client`, `pinta-client`, `molda-client`,
       `cenarios-client` e `arquipelago-aparencia`) aos protocolos canônicos selado, da paleta, do
       grafo causal e das intenções numeradas, hoje só preparados (`NativeFreeCreationsService`,
       `/members/internal/free-creations/*`, `native-free-creations-routes.ts`, o cliente nativo
       do member-shell). Nenhum transporte foi montado.
     - **Galeria em casa desse perfil:** segue fechada, com recusa explícita
       (`SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED`) e o texto no bloco, pelo mesmo motivo do C2b (a
       galeria escolhe criações das ferramentas livres). A aula com galeria obrigatória não conclui
       em casa para esse perfil.
   - **Revisão do C3b (frente Escola, 06/12):** o perfil ainda sem admissão recebe
     `lessonDraftSource: 'school_origin_preparing'` (o editor não abre, o recado do preparo) e o
     cliente trata `CREATION_PROFILE_NOT_ADMITTED`; dentro da transação do gravador de casa a
     admissão é conferida de novo e a âncora nunca é criada (`requirePriorAdmission`); o BFF de casa
     diz `VIEWER_CHANGED`, a sessão vencida tem o recado próprio e a falha ao ler a sessão vira 503
     `SESSION_UNAVAILABLE`. **O envio do desenho do Pinta em casa desse perfil fechou:**
     `SchoolOriginLessonDeliveryService` (o padrão do C2b na sessão do perfil, do objeto canônico do
     rascunho da aula, nunca admite), rotas privadas
     `POST /members/internal/school-origin/lesson-deliveries/pinta/:lessonId/:blockId/{prepare,commit}`,
     duas rotas exatas na borda, o BFF `POST /api/aulas/:lessonId/entregas/pinta/:blockId` no Kids e
     o player de casa trocando o envio pela leitura da aula. Prova SQL real em
     `members/tests/db/school-origin-lesson-delivery.test.ts`. Detalhes na "Revisão" da seção C3b de
     `docs/implantacao/escola/README.md`.
4. **Implementar o S03.** Fonte privada atual Auth + Institutions para escola/turma/aluno/equipe;
   professor limitado às turmas atribuídas, coordenação/gestão conforme sua função. Claims e
   projeção velha não substituem essa fonte. Aprovação prende revisão/hash específicos do jogo;
   edição invalida a aprovação. Filtrar lista, detalhe, busca, contagens, comentários, reações,
   notificações, anexos, links de execução e moderação. Revogação deve valer também nos arquivos.
   Clínicas/parceiros permanecem fechados. A autorização de reabertura já foi dada por Helena;
   falta implementação e prova, não uma nova decisão de produto.
   - **C4 (frente Escola, 06/12):** fechado o S03, o mural da escola. O serviço das escolas é a
     autoridade de agora (matrícula ativa, turma, segmento e vínculo de equipe; o professor só nas
     turmas dele; decidir confere o vínculo no Auth) e o único caminho até o hub e o Members. O hub
     guarda o envio e a decisão (migration `0037_school_wall_posts`, gerada), presa à revisão e à
     impressão do objeto canônico do rascunho da aula; o Members atesta a fonte (aula publicada,
     vitrine ligada, endereço derivado da geração). Toda leitura confere a fonte de agora: editar
     tira o jogo do mural. Jogar lê os bytes no servidor, sem endereço assinado (revogar vale nos
     arquivos). Borda caminho por caminho (cinco rotas do crachá, quatro da equipe, seis internas só
     do `institutions`). Tablet: K5 e "Mandar para o mural da escola" no bloco do Estúdio; Escola: a
     aba "Mural da turma · N" do P2 e a linha do P1. Clínica e parceira fechadas. Comentários,
     reações, anexos e notificações não existem no mural da escola. A publicação do Estúdio livre no
     hub confere o perfil na sessão de perfil Kids. Provas SQL reais em
     `hub/tests/db/school-wall.test.ts`, `members/tests/db/school-wall-source.test.ts` e no caso C4
     de `institutions/tests/db/isolation.test.ts`. Detalhes e limites na seção C4 de
     `docs/implantacao/escola/README.md`.
   - **Ainda em aberto deste item (limites do C4):** só jogos de blocos e JavaScript (Python e Pro
     recusam com o texto); as vagas de arte da aula não são resolvidas no mural; a entrega pela
     galeria segue fechada ao crachá e não vai ao mural (decisão do C4: a galeria escolhe criações
     das ferramentas livres, sem o objeto canônico da aula); o perfil da família no tablet não manda
     jogo ao mural; o início do tablet não conta os jogos novos.
5. **Aceite conjunto.** Criar → salvar → reabrir em outra sessão → quiz → concluir → resgatar
   na família → continuar nos mesmos ids e arquivos, em JS e Python. Incluir troca de aluno no
   tablet, licença/sessão vencida, origem divergente, concorrência e regressões Família/adulto.
   Só então retirar as contenções e o gravador E6 antigo. Não anunciar a preparação como
   funcionalidade já disponível às crianças.
   - **C2:** o gravador E6 antigo já saiu (não há mais o que retirar dele no C5). As contenções que
     ficam estão nos limites do C2.
   - **C5 (frente Escola, 06/12):** fechado o aceite conjunto. Members
     `tests/db/school-acceptance.test.ts` (PostgreSQL real, um banco, os mesmos ids): criar, salvar,
     reabrir noutra sessão, quiz, concluir, resgatar e continuar em casa, em JavaScript e em Python,
     com a vaga real do E6, a troca de aluno no tablet, a licença e a sessão vencidas, a origem
     divergente, a concorrência, as regressões Família/adulto e a fonte do mural mudando com a
     edição de casa. O caminho do mural (mandar, aprovar, jogar, editar, mandar de novo, tirar e
     retirar) no caso C5 do serviço das escolas, com o hub e o Members dublês. Retirada a contenção
     do texto do K3; o resto que fica contido está listado com o motivo na seção C5 do README.
     Achados: a prova `escola-casa-browser.mjs` usava um bloco do Pinta não publicável
     (`f467f84474`), e o parser dos blocos da aula sumia com o bloco do Pinta com o modelo da
     professora (`6942a6db25`, defeito real em casa e no tablet).
   - **Ainda em aberto (limites do C5), para a coordenação:** nenhuma prova junta Auth, borda,
     Members, Hub e serviço das escolas por HTTP (a estrutura P1-02 não tem as rotas da escola);
     o executor e o contêiner Python ficam para o CI e a staging; o corte global da fonte das
     criações (ferramentas livres do perfil assumido e o rascunho do perfil da família no tablet);
     Python e Pro no mural; a galeria; e a implantação.
6. **Junção qualificada do perfil da escola no perfil da família (decidida pela Helena em 06/12,
   depois do corte global da fonte das criações).** Desde a revisão final, ligar o perfil da família
   no bilhete só vale enquanto o perfil da escola não tem trabalho; com trabalho, a família usa o
   perfil da escola (`SCHOOL_PROVISIONAL_HAS_WORK`) e pode ficar com dois perfis. A escola evita o
   caso entregando o bilhete antes da primeira aula no tablet (G2, G10 e o papel). O próximo passo é
   uma junção no modelo da conversão do histórico da Jornada (J5): prévia, recibos, idempotente e
   reversível, sem apagar nada; leva o progresso, os rascunhos, as entregas e os jogos do mural com
   a aprovação mantida (a mesma revisão); resolve também as famílias que ficaram com dois perfis.
   Não implementada. Detalhes: "Revisão final" em `docs/implantacao/escola/README.md`.

7. **Decisões da Helena de 06/12 (lotes D).** Abrir mais coisas da Escola, uma por lote, com as
   seções D1 a D3 de `docs/implantacao/escola/README.md`.
   - **D1 (frente Escola, 06/12):** fechada a fonte Escola por perfil no Família. "De onde vem o
     acesso de cada filho" e "Se algo mudar" com a escola estão em Conta › Compras (`/conta/compras`),
     com a vaga de cada filho lida no Members pelo servidor da página (as chaves dos pais, campo
     `school`); o que não deu para ler nunca vira "sem escola". Saiu o código morto do F6 no Kids (a
     página dos pais do Kids não existe mais). Prova de navegador
     `familia/tests/conta-escola-browser.mjs` no passo "Família com escola" do CI. Detalhes e limites
     na seção D1. Revisão do D1: os acompanhados entram (como em Minha família), as frases da
     assinatura só com o plano pago pela família, a página não espera as vagas (Suspense) e a leitura
     testável mora em `lib/children-school-access-reader.ts`.
   - **Ainda em aberto do D1:** o nome da escola no cartão (a vaga do Members não diz a escola), o
     "Bilhete pendente" (limite do F) e a fonte da família de cada filho no cartão (o cartão leva às
     vagas da família). Pelo mesmo motivo, "As duas fontes somam" saiu: voltar exige ler, no
     servidor, as vagas da família de cada perfil.
   - **D2 (frente Escola, 06/12):** Python (versão 3, Clássico e árvore do Pro) e Pro no mural da
     escola, com a régua do Clássico (a fonte do C1, a aprovação presa à versão, editar invalida, o
     recorte do C4, os bytes no BFF). Jogar o Python: o contexto `school-wall` do core, a decisão do
     Members em `POST /members/internal/school-wall/runtime/{student,staff}` (só HMAC do
     `member-shell`, a fonte de agora conferida, o limite da borda por quem joga desde a revisão) e, no tablet, a vista `school_tablet_session_v1`; no Escola, a conta da equipe.
     Jogar o Pro: o compilador do Pro sobre o projeto lido no servidor. O projeto com a extensão em
     construção (o Multiplayer escondido) não vai ao mural (`SCHOOL_WALL_UNRELEASED_EXTENSION`, o
     predicado do core trazido por cherry-pick de `a093d4cf8e`). Hub e serviço das escolas sem
     mudança. Perfil de validação do studio-runtime regenerado. Detalhes e limites na seção D2.
   - **Revisão do D2:** o limite da borda por quem joga (duas rotas no Members), a extensão em
     construção do bloco com a recusa dela, um prazo só para a cadeia do BFF (504
     `SCHOOL_WALL_TIMEOUT`, "Demorou demais"), o reinício do Python só pelo Members (leitura guardada
     por 5 minutos) e o artefato do Pro guardado por envio e impressão. Seção D2, "Revisão".
   - **Ainda em aberto do D2:** o executor Python não roda nas provas de navegador (fica para a
     staging); o Pro da aula no tablet ainda não compila no player da aula (a rota pede a sessão do
     Kids); as vagas de arte no mural; tirar do mural vale no reinício do Python em até 5 minutos;
     a implantação (Members e borda antes do Kids e do Escola; o Worker do studio-runtime com o
     perfil novo).
   - **D3 (frente Escola, 06/12):** a galeria da aula no tablet e em casa do perfil que veio da
     escola escolhe entre os trabalhos DA MESMA AULA (os rascunhos canônicos do C1/C3b dos editores
     da mesma ferramenta, a régua `schoolLessonGalleryWorks` do core), nunca as criações livres. No
     Members, `CanonicalGalleryLessonDelivery` (o crachá admite antes da cópia; a casa nunca admite),
     o gravador canônico e `assertLearningSubmissionSource` pelo contexto de quem entrega; rotas
     privadas `POST /members/internal/{school-student,school-origin}/lesson-deliveries/gallery/...`
     e quatro rotas exatas na borda. O BFF confere o plano, copia, lê os bytes de cada cópia e
     confirma só com o que conferiu. `schoolTabletCompletion`: a galeria obrigatória só fecha sem
     trabalhos da aula para escolher. A professora vê pela conclusão no P7/P8 e a família pelo
     Progresso. Sem migration. Detalhes e limites na seção D3.
   - **Revisão do D3:** o visualizador da equipe no Admin (e a revisão de Maestria e o Python pelo
     `StudioGallerySourceService`) abre a cópia de um trabalho da aula (o manifesto selado v2 pelo
     materializador do core; o documento da aula do Pinta por `readGalleryPintaCopy`); a lista só deixa
     escolher o que o Members aceita e diz quantos faltam; a impressão conferida fica em cada item e o
     SQL compara com a linha canônica; a galeria de experimento recusa antes da admissão; as leituras
     dos trabalhos vão de 4 em 4; a escolha guarda a revisão. Detalhes na "Revisão" da seção D3.
   - **Ainda em aberto do D3:** o Molda não entra na galeria (ela só recebe Estúdio ou Pinta); o
     Python da revisão de Maestria segue sem os materiais regionais do Pinta; o perfil da família no
     tablet segue sem a galeria até o corte global; a implantação (Members e borda antes do Kids).

## Onde continuar

| Assunto | Entrada no código |
|---|---|
| Plano e desenho | `docs/superpowers/plans/2026-12-05-escola-continuity.md`, `docs/plans/2026-12-05-escola-continuity-design.md` |
| Matriz de armazenamento | `docs/plans/2026-12-05-escola-storage-expansion.md` |
| Fonte do crachá | Members `interfaces/http/school-learning-execution-request.ts`, `domain/learning/school-learning-context.ts` |
| Curso/aula nativos | Members `application/school-access/school-lesson-authorization.ts`, `application/learning/learner-course.service.ts`, `learning-execution.composition.ts` |
| Admissão | Members `application/school-access/school-learning-admission.service.ts`, `infrastructure/persistence/drizzle/school-learning-admission.repository.ts` |
| Arquivos | Members `application/creations/lesson-creation-access.service.ts`, `native-lesson-creations.service.ts`, `learning-lesson-creations.repository.ts`; Core `creations/lesson-creation-intent.ts` |
| Clientes/BFF | member-shell `server/session.ts`, `routes/creations.ts`, `routes/learning.ts`, `lib/lesson-draft-transport.ts`; Kids `src/proxy.ts` e player em `cursos/[slug]/aulas/[lessonId]` |
| Resgate | Auth `school-access.repository.ts`, admissão/learner-storage; Members fontes/alocações e seus consumidores |
| Aceite conjunto (C5) | Members `tests/db/school-acceptance.test.ts`; Institutions o caso C5 de `tests/application/institution-school-wall.service.test.ts` |
| Mural | Hub `application/access/access-resolution.service.ts`, `application/institution-walls/institution-wall.service.ts`; Institutions serviço de mural e matrícula/turma/equipe. Mural da escola (C4): Institutions `application/institution-school-wall.service.ts`, Hub `application/institution-walls/school-wall.service.ts` e `school-wall.repository.ts`, Members `application/school-access/school-wall-source.service.ts`, member-shell `routes/school-wall.ts` e `server/school-wall-files.ts` |

## Verificação e fechamento

Processos pesados são exclusivamente remotos: `.github/workflows/school-continuity-review.yml`
executa tipos em dez pacotes, contratos, regressões legadas, navegador de vagas, quinze suítes
Members/PostgreSQL, duas Hub/PostgreSQL e regressão Institutions/RLS. Os workflows de geração
Members e Hub produzem artefatos oficiais e não implantam ambientes. Não executar testes,
builds, Postgres, instalação ou navegador pesado nesta máquina.

O witness vermelho intencional do contrato de herança é seguido pela prova corrigida; ele não
é falha da versão final. Uma rodada anterior verde não prova o commit seguinte. Registrar o SHA
e o resultado final abaixo, conferir staging limpa antes do merge e preservar qualquer avanço
da outra frente. Não fazer push da staging nem deploy no encerramento desta sessão.

**CI aprovado:** [47540763550](https://github.com/informach/sistema-zero/actions/runs/47540763550),
**31/31 jobs com sucesso**, código `da635fcd7d899f0d8bd25201e7c0fcbc2e2fbfd0`.
[Registro dos jobs](../qa/2026-12-05-escola-continuity-ci.json). O complemento local posterior
contém documentação/evidência e reparo de UTF-8 em nove linhas de comentários; todas as linhas
executáveis foram comparadas e permanecem idênticas ao SHA qualificado. Biome restrito e
`git diff --check` passaram.

**Integração local concluída:** merge `ea81b0d0ae20d669249efcfe39dd67aac0bbe04e`,
sem conflitos, sobre `5700a4a6f764493073d6d8306812f9d2c5868709`. Ambos os pais foram conferidos;
a árvore do merge é idêntica à candidata `23a6dc09bc5e6f292f4924b522e329e5ba3d3da7`
(`d4cfd0f1085d1397f43855f9d847f970c48d461b`). A A4 e os demais lotes da base foram preservados.
Esta atualização de documentação é posterior ao merge e não altera código executável.

**Parada solicitada:** lote técnico encerrado e transferido para a próxima frente pelos passos
acima. Sem push da staging, implantação remota, execução de migration em ambiente ou abertura
pública dos recursos ainda pendentes. A staging local é a referência para retomar; não há WIP
necessário para completar este lote.
