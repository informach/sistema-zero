# Trilhas por faixa etária, gamificação nova e Cena Viva

Frente aberta em 07/12/2026 para implementar as três propostas aprovadas em 06/12/2026:

- Trilhas por faixa etária: https://claude.ai/artifact/W9MS1R5pfmTvbqZgJLYy5u
- Gamificação com trilhas e faixas: https://claude.ai/artifact/EQoRkxw6RANNEJMYXgmuz6
- Cena Viva (blocos com imagem para a faixa Faísca): https://claude.ai/artifact/NAe8P2buBVDCuRRmHsgyMs

Plano aprovado: `~/.claude/plans/mellow-foraging-leaf.md` (lotes T1-T9, G1-G2, U1-U4, C1-C7 e F).
Trabalho na worktree `D:/sz-trilhas-faixas-20261207`, destacada da staging local. Cada lote passa por
uma revisão independente antes do seguinte; no fim, revisão completa e integração na staging local por
fast-forward, sem push.

## Decisões

- A edição arquivada da Jornada do Criador fica em **Família → Conta → Minhas compras** durante a vigência da compra. As primeiras etapas abaixo descrevem a transição. A regra atual fica em [Cursos por aplicativo](../../../packages/members/CLAUDE.md#cursos-por-aplicativo-e-acervo-de-2026).
- Sem chave de liga e desliga: o sistema novo substitui a Jornada no código. A virada para as famílias
  é a promoção à produção, decisão da direção.
- As tabelas da Jornada ficam como histórico (expandir e contrair); só o código que as lia sai.
- **Pensa e Zappy chegam juntos no Construtor.** A tabela da proposta punha o Pensa no Explorador, mas
  o Pensa é o planejador que conversa com o Zappy (dependência `pensa → ai`, já registrada no core).
  A política de recursos é editável na autoria.
- **O que uma faixa libera fica guardado** (tabela de capacidades guardadas no members, T8): se a
  criança entra numa turma de faixa menor que a da idade, continua com o que já tinha.
- **Proteção do menor (decisão da Helena, 07/12):** a escola marca a turma até UMA faixa acima da
  sugerida pelo ano escolar (`allowedSchoolClassAgeBands`, no serviço das escolas e no Escola); só a
  faixa da IDADE fica guardada (o que só a turma liberou vale enquanto a turma vale); em casa, o Zappy
  e o padrão do ranking seguem a faixa da idade (`learner_band_snapshots.age_band`, migration members
  `0304_learner_age_band`; sem idade conhecida, sem Zappy pela faixa e fora do ranking). O que fica
  guardado também passa pela idade na leitura. Consequência mantida de propósito: o ranking da turma
  (tablet e Escola) também usa o padrão pela idade, e a criança da Faísca pela idade numa turma
  Explorador, sem a escolha dos pais, não aparece nele. A aba Limites do Família recebe pronto se o
  Zappy está nas ferramentas (`zappyInTools`).
- **A Jornada antiga também passa pela idade no Zappy e no Pensa (revisão de segurança, 07/12;
  consequência da decisão "em casa, a IA segue a faixa da idade" e do guia: Faísca e Explorador não
  conversam com IA).** As capacidades congeladas da Jornada (`learner_legacy_journey_capabilities`,
  migration 0300) não passam mais por cima da trava da idade: `ai` e o que depende dele (`pensa`)
  vindos do legado só valem se a política da faixa da IDADE os libera (`ageBlockedCapabilities`);
  sem idade conhecida, não valem. O resto do legado continua (nada mais é retirado), e quem é
  Realizador pela idade (o adulto, com a Jornada adulta) fica fora dessa régua. Vale nos dois
  caminhos que usam o core (`ToolAccessService` e `learnerToolCapabilitiesOn`). Consequência: a
  criança de 5 a 8 anos que ganhou o Zappy na Jornada antiga perde o Zappy e o Pensa até chegar à
  faixa Construtor pela idade.
- Quem ganhou o Pinta pela Jornada continua com o Pinta completo
  (`LEGACY_JOURNEY_CAPABILITY_IMPLIES`); o Pinta liberado por faixa é o essencial.

## Selos das etapas e acesso livre (23/12/2026)

Nas sete faixas do Kids, a sequência é uma sugestão. O primeiro item por concluir recebe destaque.
O aluno pode abrir outra etapa disponível, inclusive a última, e alternar entre Caminho e Lista.
O seletor preserva a preferência do perfil. O suporte em modo de leitura pode alternar sem gravar.
A posição não dá nem retira acesso. Permanecem os critérios das aulas, os direitos de acesso,
as regras dos simulados, o progresso por perfil e as condições de abertura dos baús.

No Admin, use **Selo da trilha** nos dados do curso, nos dados da biblioteca ou em Geral no
rascunho de uma atividade. Escolha uma das 18 ilustrações ou envie PNG, JPEG ou WebP de até
5 MB. Prefira uma arte quadrada, com o motivo central e sem texto. A prévia mostra o recorte
redondo. O Admin otimiza o arquivo para WebP de até 320 × 320 no próprio armazenamento de mídia.
**Automático** remove a escolha manual. A imagem sugerida usa o título e o tipo da etapa.
A capa do curso continua independente. O botão **Entrar no curso** abre o endereço do curso na
mesma aba e conserva a origem para o retorno. O Família mantém os controles de acesso do adulto.

- A migração aditiva de Members `0347_trail_badges` cria `trail_badge` em `courses` e
  `activity_libraries`. O campo da API é `trailBadge`. Ausente preserva a escolha ao editar os
  dados desses cadastros. O valor nulo restaura o modo automático.
- Atividades guardam a escolha no conteúdo da revisão. Publicar uma revisão aprovada troca o selo
  quando a atividade é a etapa. Para simulados agrupados, escolha o selo da biblioteca usada
  na trilha. A mesma referência é usada em todas as trilhas que apontam para aquele item.
- A leitura usa a consulta das etapas, sem novas requisições ao Members por imagem. O cliente
  valida o identificador ou URL de mídia e volta à ilustração automática se a imagem não carregar.
  O título continua visível e o apoio de leitura usa o texto editorial.
- Ao validar, conferir no celular e no computador o controle de visualização, títulos longos,
  etapas concluídas, entrada pelo teclado, retorno com Esc e os destinos do modal. Em uma
  instalação gradual, atualizar os leitores antes de começar a salvar imagens personalizadas.

## Lotes

| Lote | O que entra | Estado |
|---|---|---|
| T1 | Core: `age-bands`, `creator-tools`, `socioemotional`, `bncc` (catálogo gerado de `docs/referencias/bncc-habilidades.json`) | feito |
| T2 | Auth: leitura S2S da faixa pela data de nascimento | feito |
| T3 | Institutions: faixa e ranking na turma, leitura S2S da faixa da turma, uma matrícula ativa | feito |
| T4 | Members: faixa efetiva e retrato da faixa | feito |
| T5 | Members: áreas, configurações das faixas e marcações de cursos e atividades | feito |
| T6 | Members: trilhas (itens, desafio, visibilidade, trilha livre da Jornada) | feito |
| T7 | Members: fim da Jornada no acesso e na premiação | feito |
| T8 | Ferramentas por faixa (política, contrato `tools`, consumidores, Pinta essencial) | feito |
| T9 | Arquipélago sem a Jornada | feito |
| G1 | Ranking do mês e liga por faixa, chave dos pais, ranking da turma | feito |
| G2 | Recompensas, missões, medalhas, troféus, Tema do mês | feito |
| U1-U4 | Telas do Kids, do Família, da Escola e do Admin | |
| C1-C7 | Cena Viva | repassada a outra frente (07/12); aqui fica a chave "falas gravadas" (U2) e o C7 de plataforma depois da integração |
| F | Limpeza, revisão completa, CI e integração | |

## Andamento

### T1 · Core (07/12)
- `@sistemazero/core/creator-tools`: vocabulário das capacidades com `pinta-complete`, dependências,
  `unionWithEarned` e `CreatorCapabilitySetSchema`.
- `@sistemazero/core/age-bands`: as sete faixas, idade em anos completos (29/02 vira 01/03),
  `effectiveAgeBand` (turma vigente, piso depois da turma, idade), próxima mudança, faixa sugerida
  por ano escolar, recursos padrão e o padrão do ranking.
- `@sistemazero/core/socioemotional`: seis competências em cinco domínios do guia.
- `@sistemazero/core/bncc`: 1.660 habilidades (BNCC 2018 e Computação 2022) e os anos de referência de
  cada faixa. `bun run --cwd packages/core gen:bncc` regenera; o CI confere com `--check`.
- O módulo da Jornada (`core/src/journey`) não muda neste lote.
- Revisão: JSON da BNCC formatado pelo Biome; `effectiveCapabilities` separa faixa, guardado e Jornada;
  `EffectiveAgeBandSchema` fechado por origem; gerador com ordem binária, fonte e página validadas;
  só o EI03 entra na Faísca; testes com a tabela exata.

### T2 · Auth (07/12)
- `POST /auth/internal/profiles/age-bands`: devolve `{ today, bands: [{ profileId, band }] }` e nunca
  a data. Contrato `ProfileAgeBandsRequestSchema/ResponseSchema` em `@sistemazero/core/age-bands`.
- **Decisão:** o members chama o Auth S2S DIRETO (como já faz nas outras leituras de fato), sem rota
  no gateway. A guarda é a das leituras de fato (`requireInternalFactSource`) mais o consumidor
  `members` obrigatório.
- Revisão: saiu o `nextChangeOn` (o dia da próxima mudança, junto com a faixa, revelava a data de
  nascimento; o members recalcula a faixa todo dia); guarda mais rígida; um contrato de entrada só
  (zod do core no serviço); o caminho HTTP inteiro testado (401, 400, 200, arquivado); documentado que
  o perfil com admissão pendente e o provisório da escola voltam sem faixa.
- Os CLAUDE.md do auth, do core e do institutions deixaram de descrever a rota de idades apagada no E1b.

### T3 · Institutions (07/12)
- `classes.age_band` (obrigatória, CHECK sem `realizador`) e `classes.ranking_enabled` (padrão falso),
  migration `0036`: as turmas que já existem recebem a faixa pelo ano escolar (a régua do core, provada
  por teste que lê o SQL). Índice parcial `class_enrollments_profile_idx` para a leitura por perfil.
- Criar turma: sem dizer, vale `suggestedSchoolClassAgeBand(grade)`; a gestão escolhe outra faixa e
  liga o ranking da turma. Editar (`PATCH`) muda os dois. O app Escola repassa `ageBand` e
  `rankingEnabled` (o PATCH do app só mexe nesses dois).
- `POST /institutions/internal/profile-class-bands` (HMAC só do members, rota no gateway): a turma
  vigente (matrícula ativa, turma ativa, ano letivo ativo e no prazo, escola não encerrada) e a faixa
  da última turma terminada (o piso). Contrato `ProfileClassBands*Schema` em
  `@sistemazero/core/institutions`. Porta do sistema (`withStaff`), só `select`.
- **Decisão (uma turma por aluno):** dentro da escola, o banco já garante uma matrícula aberta por
  cadastro (`class_enrollments_open_uq`). Entre escolas, sem trava no banco: uma recusa revelaria a
  outra escola. Na leitura, vale a matrícula ativada por último (a transferência ainda sem fim na
  escola antiga não confunde a faixa).
- Revisão: o piso deixou de ser "não vigente" (a turma do ano seguinte, ainda planejado, subia a
  faixa antes da hora) e passou a ser o que terminou de verdade num ano que começou; a escola
  encerrada termina na data em que encerrou; o fim do ano conta em São Paulo; a faixa de turma de ano
  terminado não muda; o contrato só aceita as seis faixas de turma e o dia validado. **Decisão:** o
  piso que vale para sempre é guardado pelo members no retrato da faixa (a matrícula encerrada some em
  90 dias). Baterias SQL rodadas num Postgres 16 descartável (3 + 71 verdes).
- Testes: o serviço e a rota (`tests/application/profile-class-bands.service.test.ts`), as turmas
  (faixa sugerida, escolhida, recusada e o ranking), o app Escola e a bateria SQL opt-in
  (`tests/db/profile-class-bands.test.ts`: vigente, piso, duas escolas, solicitada, prazo vencido,
  turma encerrada e escola encerrada).

### T4 · Members: a faixa efetiva (07/12)
- `LearnerBandService`: Auth (idade, S2S direto) + serviço das escolas (turma vigente e piso, pela
  borda), compostos por `effectiveAgeBand` e guardados em `members.learner_band_snapshots`
  (migration 0291). Adultos são Realizador, sem linha.
- **Decisão:** se qualquer fonte falha, vale o último retrato (`stale`) e nada é gravado. Sem
  retrato, a criança fica sem faixa (vê só os itens livres) até as fontes voltarem.
- **Decisão:** o piso é guardado no retrato e nunca se perde (a escola esquece a matrícula encerrada
  em 90 dias). Sem o dia da próxima mudança (o Auth não o entrega mais), a varredura relê os retratos
  de antes de hoje a cada 30 minutos.
- `/gamification/me` devolve `ageBand`. As leituras das trilhas usam o mesmo serviço no T6.
- Revisão: o `/gamification/me` não cai mais com as fontes lentas (prazo da janela da sessão; vale o
  retrato) nem com o banco fora; sem a borda configurada, a fonte da escola é indisponível (não "sem
  escola"); o piso vem só do que a escola diz que terminou; a leitura mais velha não desfaz a mais
  nova; o retrato não volta depois do apagamento (cerca no insert, varredura só atualiza, purga antiga
  apaga a tabela); a varredura cria os retratos que faltam e roda 1 min depois do boot; o retrato
  fresco (15 min) não pergunta às fontes de novo.

### T5 · Members: áreas, faixas e marcações (07/12)
- Core `@sistemazero/core/band-authoring`: as oito áreas da proposta (Criação de Jogos em todas as
  faixas; Computação, Matemática, Língua Portuguesa, Arte e Emoções e convivência da Faísca ao
  Visionário; Ciências do Explorador ao Visionário; Para pais só no Realizador), as configurações
  das faixas e as marcações do curso. A ficha da atividade ganhou faixa, área e competências.
- Members (migration 0292): `learning_areas`, `age_band_settings`, `course_curriculum_refs`,
  `course_socio_skills` e as colunas de faixa no curso; rotas de admin e a leitura das faixas.
- **Decisão:** a frase padrão de cada faixa entrou no core (a proposta só mostrava a do Explorador);
  a equipe edita no admin. A faixa da atividade é lida da revisão vigente, sem coluna copiada.
- Revisão: a sincronização de cursos (cópia para o adulto e promoção entre ambientes) não leva as
  marcações e não reprova mais por elas; área em uso não estreita nem arquiva; faixa do curso não
  quebra quem o usa como apoio; apoio só gravado, do mesmo app e para a criança; curso para pais não é
  "todas as idades"; aulas arquivadas e rascunhos fora da posição e da BNCC; faixa campo por campo,
  com volta ao padrão. Provas SQL: 3 da autoria e 22 da sincronização num Postgres descartável.

### T6a · Members: trilhas por faixa, modelo e autoria (07/12)
- Core `@sistemazero/core/band-tracks`; members: colunas novas da trilha, `editorial_track_items`,
  migration 0293 com a cópia dos itens e a trilha livre "Cursos da Jornada do Criador" nos dois
  públicos; autoria (matriz, criar, mudar, publicar) com as regras de área, faixa, público, desafio e
  trilha seguinte.
- **Decisão (expandir e contrair):** a tela antiga de trilhas e a vitrine antiga continuam sobre os
  itens até os lotes U; `editorial_track_courses` fica parada e sai no lote final.
- **Decisão:** a trilha livre da Jornada existe nos dois públicos, porque o curso da Jornada
  compartilhada serve a criança e o adulto. A faixa da atividade vem da revisão no ar.

### T6b · Members: o que quem aprende vê (07/12)
- `GET /members/band-tracks` (e uma trilha por id): oficiais da faixa, a trilha desafio (itens
  marcados nas trilhas seguintes), as livres, "para todas as idades" e "para relembrar", com o
  concluído de cada item. A leitura atualiza o retrato da faixa (T4).
- **Decisão:** o desafio do Visionário vem da trilha seguinte do Realizador, mas a criança só vê os
  itens que pode abrir no Kids (atividades e cursos Kids); curso de adulto não aparece para ela.

### T6c · Members: cobertura da BNCC por faixa (07/12)
- `GET /members/admin/band-coverage/:band`: por componente da BNCC (os anos de referência da faixa) e
  pelas seis competências socioemocionais, os itens das trilhas publicadas da faixa que trabalham
  cada uma. Os códigos de fora dos anos da faixa não contam.
- Revisão do T6a: a Família vê a trilha livre da Jornada na vitrine antiga; a vitrine antiga não
  mostra trilhas das faixas das crianças; o patch confere só o que mudou; trilha seguinte arquivada
  é recusada; atividade só em trilha do Kids e "no ar" pela régua do catálogo; a faixa do curso não
  muda se ele está numa trilha do Kids de outra faixa; mensagens sempre em português.

### T7a · Members: a Jornada não trava mais o acesso (07/12)
- Nenhum curso fica travado pela posição na Jornada (catálogo, meus cursos, abrir o curso, cursos
  gravados pela licença do perfil, missões e busca do Zappy). O 423 da trava saiu.
- **Decisão (expandir e contrair):** `careerLock` segue nas respostas, sempre destravado, até as telas
  pararem de lê-lo (U1/U2); sai no lote final.
- Revisão do T6b/T6c: a leitura usa a sessão própria conferida (como o `/gamification/me`) e a regra
  de distribuição do curso; o progresso é do público certo (adulto e perfil de mesmo id não se
  misturam) e o curso para pais conta pelas aulas; desafio só da faixa seguinte; a cobertura separa
  Educação Infantil de Ensino Fundamental.

### T7b · Members: a premiação não mexe mais na Jornada (07/12)
- Concluir ou mostrar um curso dá o XP de sempre, mas não muda mais o posto, as capacidades nem os
  cursos liberados pela Jornada; a posição na Jornada deixa de ser gravada no evento.
- **Decisão (ordem):** as Maestrias saem com as telas delas (U1), as rotas de admin da Jornada com o
  admin novo (U4) e o posto do `/gamification/me` com o contrato das ferramentas (T8).
- Revisão do T7a: a Jornada também deixou de travar o baú da unidade e o comunicado do professor;
  sobras de código e comentários limpos. A trava sequencial das aulas continua.

### T8a · Members: ferramentas por faixa no servidor (07/12)
- Uma fonte só das ferramentas: o que a faixa libera (editável pela equipe, com o padrão da proposta)
  somado ao que a criança já ganhou. Nada ganho é retirado: ao ler, o members guarda as ferramentas
  da faixa atual. O que a Jornada antiga já tinha liberado continua valendo.
- Usam a regra nova: `/gamification/me` (campo `tools`, com o que a próxima faixa soma), o Estúdio
  livre, as missões, o Molda dos Cenários, o Pensa e as ferramentas do adulto (faixa Realizador).
- Rotas de admin para ler e mudar as ferramentas de cada faixa (a tela vem no U4).
- Teste de banco (migration 0294, política, guardadas, cerca de exclusão e leitura nas missões) num
  Postgres descartável: verde. Remoção e purga do perfil também.
- Revisão do T7b/T8a:
  - o que a Jornada antiga tinha dado ficou congelado numa tabela própria (migration 0295); a Jornada
    ainda recalculada por caminhos antigos não libera mais ferramenta;
  - a equipe vê todas as ferramentas mesmo se a faixa Realizador for editada;
  - o `/gamification/me` lê a faixa uma vez só;
  - o Pensa em equipe recebe as ferramentas de cada participante;
  - os testes provam a Jornada intacta no marco do curso e o perfil apagado.

### T8b · Telas e apps: ferramentas pela faixa (07/12)
- O contrato `tools` ganhou `upcoming` (cada faixa à frente e o que ela traz) e `catalog`
  (`all` só para a equipe, decidido pelo Members). O core tem a regra "a ferramenta chega na faixa
  X" (`creativeToolState`, `capabilityOpensAt`) e o Pinta essencial (`pintaEdition`).
- Kids, Família e o member-shell decidem Estúdio, Pro, Zappy, Pensa, Pinta, Molda, Cenários, remix,
  menu e Arquipélago pelas ferramentas da faixa. As telas dizem "O Pensa chega na faixa Construtor";
  as telas antigas de "próximo posto da Jornada" saíram.
- **Pinta essencial:** sem o Pinta completo (Faísca e Explorador), a caixa mostra lápis, pincel,
  caneta, borracha, balde, conta-gotas e enquadrar (o preset `essencial` que o Pinta já tinha para
  as aulas). Quem ganhou o Pinta pela Jornada continua com o completo. A curadoria agora vale também
  no cenário grande e no mapa projetado, onde antes não valia.
- O members lê o currículo dos cursos sem calcular travas (`courseCurriculum`); a conta do
  responsável continua recusada (403) no curso da criança.
- **Fica para depois:** o relatório das ferramentas do filho na área dos pais
  (`get-children-stats`) ainda usa a Jornada e é refeito no U2 (faixa e trilhas do filho); os nomes
  de faixa nas frases são os padrões até as telas lerem os nomes editados (U1/U2).

- Revisão do T8b:
  - o Pinta essencial da faixa ganhou um conjunto próprio (`essencialDaFaixa`): o essencial das aulas
    mais o começo do mapa, para o mapa e o cenário grande não ficarem sem caixa;
  - o Pinta do Arquipélago também segue a faixa;
  - a equipe tem a paleta inteira também no Pensa adulto;
  - o shell só aceita o catálogo da equipe numa sessão de equipe ativa, fora do suporte (Pensa,
    Estúdio, Zappy, construtor, publicação e Arquipélago);
  - a chave dos pais e a regra da escola chegam ao Zappy do Estúdio do jogo;
  - textos: "não está liberado para a faixa Realizador" no lugar de "formação avançada".

### T9 · Arquipélago sem a Jornada (07/12)
- O jogo (só da equipe) vê tudo aberto: o members devolve a posição máxima e todos os cursos-base
  na régua do jogador, e o host da plataforma no member-shell manda a posição máxima ao jogo.
- O currículo de blocos ("Aprenda isso em") sai dos cursos publicados, sem o lugar na Jornada; a
  autoria dos desafios continua conferida pelo repertório planejado do serviço do jogo.
- Saiu a conferência do mapa das ilhas contra a Jornada (a rota interna `/jornada` do members, o
  contrato, a checagem no serviço do jogo e o aviso no admin do jogo).
- Revisão do T9:
  - curso sem lugar na trilha (sem posto) não conta mais como "ensino depois da ilha" na autoria dos
    desafios. Antes, todo bloco ensinado por um curso publicado travava a publicação;
  - a régua do jogo abre também todos os blocos do Estúdio;
  - o Quadro das Cores segue exigindo um bloco de base da trilha, que sem a Jornada vem do
    repertório planejado do jogo;
  - o Pinta essencial da faixa também mostra a seleção no editor de pixel e no de vetor, porque
    o id da ferramenta é o mesmo do mapa (decisão: a seleção é um gesto básico).

### G1a · Ranking do mês e liga por faixa (07/12)
- O ranking do aluno é o do mês e só com a faixa dele; a liga da semana também é por faixa.
- A chave dos pais "aparecer no ranking" segue o padrão da faixa até os pais escolherem: desligada
  na Faísca e ligada nas outras. A tela de limites do Família mostra o estado que vale. As escolhas
  "ligado" de antes voltaram ao padrão da faixa; os "desligado" ficaram.
- Testes: unidade, integração (ranking e liga por faixa, mês, Faísca) e SQL real num Postgres
  descartável.
- Revisão do G1a:
  - a posição no perfil público, no "Meu perfil" e na área dos pais passou a ser a do ranking do mês
    na faixa (a mesma da lista);
  - quem está fora do ranking não vê a posição dos outros no perfil público;
  - o "Meu perfil" do Kids reconhece o padrão da faixa;
  - a falha ao descobrir a faixa vira "placar em pausa", e não "desligado pelos pais";
  - a liga dos adultos não se divide por faixa;
  - textos do ranking: "do mês, com as crianças da sua faixa".
  - ⚠️ **Operação, na promoção:** a 0296 cria o índice `xp_events_audience_created_idx` dentro da
    transação do `db:migrate`, o que trava as escritas de XP enquanto ele é montado. Se o
    `xp_events` de produção for grande, crie o índice antes, à mão, com
    `CREATE INDEX CONCURRENTLY IF NOT EXISTS "xp_events_audience_created_idx" ON
    "members"."xp_events" ("audience", "created_at");`. A migration usa `IF NOT EXISTS` e pula.
  - Os cursores de paginação do ranking anteriores (v2) deixam de valer na virada: quem estiver com
    a lista aberta vê o aviso de "não foi possível carregar mais" e recarrega (a tela nova do U1
    recarrega sozinha).

### G1b · Ranking da turma e divisão da liga no avatar (07/12)
- O professor da turma (no app Escola) e o aluno dela (no tablet) veem o ranking do mês da turma,
  quando a escola o liga naquela turma. Só aparece quem a chave dos pais (com o padrão da faixa)
  deixa; no tablet só o apelido do crachá, sem ids. O serviço das escolas confere quem vê e a turma;
  o members soma o XP do mês.
- A cor em volta do avatar passa a ser a divisão da liga da semana (campo `division` nas listas e
  nos avatares); o posto da Jornada segue no contrato até as telas trocarem (U1/U2).

- Revisão do G1b (correções):
  - quem está fora do ranking (a chave dos pais ou a Faísca) recebe `{enabled: false}` no tablet:
    não vê a posição de ninguém, como no placar geral. O pedido ao members leva quem vê
    (`viewerProfileId`) e a resposta diz se ele está no ranking (`viewerShown`);
  - a escola recebe quantos alunos ficaram de fora (`hiddenCount`), sem saber quem;
  - a cor da divisão some do avatar de quem os pais tiraram do ranking no meio da semana;
  - a área dos pais lê a posição dos filhos uma vez por faixa, não uma vez por filho;
  - o perfil público não cai por falha na chave dos pais, e a faixa de quem vê tem prazo de 1,5 s
    (depois, vale o retrato guardado);
  - no "Meu perfil" do Kids, a faixa que não respondeu aparece como placar em pausa, não como
    "desligado pelos pais";
  - o teste de SQL real do ranking passou a gravar o XP do mês e o retrato da faixa (rodado num
    Postgres 16 descartável: 13 de 13).
  - Fica para medir com o volume real: a posição no perfil público soma o XP do mês da faixa a cada
    visita (o índice da 0296 cobre a soma).

### G2a · Recompensas das trilhas e presente da faixa nova (07/12)
- Migration `0302_track_rewards`: as fontes novas nos enums do ledger (`activity_complete`,
  `track_complete`, `challenge_bonus`, `challenge_extra`; `band_gift` só nas moedas) e a celebração
  da faixa no retrato (`celebrated_at`, `celebrated_source`).
- Atividade da biblioteca concluída: 10 XP e 5 moedas, uma vez por atividade, na mesma transação da
  conclusão (`awardCompletion`). A biblioteca continua sem premiar nenhuma outra ação.
- O award detecta, na mesma transação, os prêmios de trilha (`track-rewards.reader.ts`, regra em
  `domain/gamification/track-rewards.ts`, com a mesma régua da tela):
  - trilha completa (100 XP e 60 moedas): a da faixa, as anteriores e as livres; a da faixa à frente
    não. O curso para pais não rende XP e por isso não conta nem segura a trilha;
  - item feito como desafio (o item marcado na trilha seguinte que a pessoa vê; a do Visionário é
    uma trilha do Realizador): `challenge_bonus` com o que o item rendeu até a conclusão, e
    `challenge_extra` para o conteúdo pago depois (o baú da última unidade, um quiz), um por fonte.
  - Desde 25/12/2026 o baú (da trilha e do fim da unidade) fica fora do teto diário, por decisão da
    Helena. Os outros prêmios continuam nele.
  - As moedas desses prêmios entram no teto diário (a proposta: o teto continua; só os marcos de
    sequência e o presente da faixa ficam fora).
- Faixa nova (`/gamification/me`): quando a faixa do retrato passa da última celebrada, grava a
  celebração; pelo aniversário dá 100 moedas (sem XP, fora do teto); pela turma, sem presente. Na
  mesma escrita, as trilhas que já estavam completas e passam a contar (a trilha desafio feita
  inteira antes do aniversário) são premiadas. O `/me` devolve `bandCelebration`; a tela celebra uma
  vez. A escrita é enriquecimento: se falhar, o `/me` segue e a próxima leitura tenta de novo.
- Decisão para a virada em produção: trilhas completas antes da implantação (o histórico) não são
  premiadas sozinhas; se quiserem premiar, é um script único de conciliação antes da virada.
- Limite conhecido: o pai que muda a data de nascimento para uma idade maior gera o presente (no
  máximo uma vez por faixa).

### G2b · Missões, medalhas e Tema do mês (07/12)
- Missões novas: "Faça um item de uma trilha" (dia, 10 XP e 10 moedas; conta o curso e a atividade
  concluídos), "Experimente um desafio" (semana, 40 e 45) e "Complete uma trilha" (mês, 150 e 100).
  Somem de quem não tem como cumpri-las, como as de aula (as oportunidades das trilhas).
- A criação livre das missões depende só do Estúdio Completo (saiu a trava pela ferramenta da faixa).
- Medalhas: Trilha completa, Três trilhas, Foi além, Foi além 3 e Foi além 10 (Kids, Família e
  admin). Os selos de cada trilha saem do ledger (`track_complete`) nas telas (U1).
- "Desafio do mês" virou "Tema do mês" nas telas (Kids, Família, admin e o Compartilhar do Estúdio);
  as medalhas viraram Criador do tema e Criador de temas. Endereços e código seguem com "desafio".
- Troféus (07/12): o Troféu da trilha (a primeira trilha completa) e o Troféu Foi além (o décimo
  desafio), modelados com o Blender sem tela (`art/trofeus/trofeus.py`, `bpy` 5.0 num Python 3.11)
  e com miniatura (`art/trofeus/thumb.py`). Entraram no catálogo Morada regenerado a partir do commit
  de arte registrado (só os 2 troféus mudaram), em `TROPHY_FOR_BADGE`, nas dicas do Kids e do Família
  e nos ícones. Correção junto: a posse no quarto lia só a lista dos troféus da migração antiga
  (`PRESERVED_ROOM_TROPHIES`), e um troféu novo nunca viraria peça; agora vale `ROOM_TROPHY_IDS`.
  Os 4 arquivos novos (2 modelos e 2 miniaturas) foram para os dois buckets privados em 08/12, com o
  OK da Helena, conferidos pelo hash das chaves do catálogo registrado.
- A escola: a aula feita no tablet já rende XP, moedas e conquistas ao perfil da escola desde o lote
  C2 (os gravadores nativos), e por isso também os prêmios de trilha. As atividades da biblioteca não
  abrem na sessão do crachá. Mostrar a gamificação no tablet é tela (U3).
- Revisão do G2a corrigida: complemento do desafio (baú depois do curso), desafio do Visionário pela
  trilha do Realizador, curso para pais fora da trilha completa, conciliação na faixa nova e o `/me`
  que não cai pela celebração. Testes de banco: `tests/db/track-rewards.test.ts` (10 casos).

### U1 · Kids (07/12)
- Início da Faísca (três cartões, moedas, missão de hoje, conquistas), Minhas faixas e selos no
  Perfil, Ranking do mês e liga por faixa (some com a chave dos pais desligada), aura do avatar pela
  divisão, menu com Trilhas e a faixa no cartão do menu, Criar com o que chega na próxima faixa,
  celebrações de trilha completa, desafio e faixa nova, remix "na faixa X" e o desafio voltando à
  trilha desafio. Saem o mapa da Jornada, as Maestrias e a linha do tempo (os endereços levam às
  trilhas, com 308).
- Divergências registradas: a página Kids-NovaFaixa não foi feita (o painel da faixa nova já cobre
  a festa); "Minhas criações" com filtros não existe como lista única (ficam as galerias de cada
  ferramenta).

### U2 · Família (07/12)
- Menu com Criar (Ferramentas e o Mural do curso em Comunidade), Aprender com as trilhas Realizador,
  os guias das faixas dos filhos e a página da trilha, Minha família com a faixa e as trilhas do
  filho (o resumo dos pais na versão 2), a aba Limites com o ranking pelo padrão da faixa, as falas
  gravadas e o recado do Zappy, a aba Perfil explicando a faixa, Sugerir atividade pela faixa e Seu
  progresso do adulto com as trilhas. Sai a Jornada adulta das telas.
- Revisão do U2 corrigida (bb0a7a4ea2): o resumo dos pais lê as trilhas em melhor esforço (`tracks`
  `unavailable`, com orçamento próprio dentro da janela), a faixa desconhecida não diz que falta a
  data quando as fontes caíram, os nomes, cores e ferramentas das faixas vêm do catálogo da autoria
  (`/members/age-bands` leva as ferramentas em vigor), o filtro pela faixa das bibliotecas roda no
  servidor (com as livres em "Da faixa"), o curso perdeu o contexto da Jornada adulta e os restos
  órfãos saíram.
- Divergências registradas: "O que praticou por área" ficou com o cartão de habilidades que já
  existia; "Como apoiar nesta faixa" não tem dado.
- Para a Cena Viva (outra frente): a chave `recordedVoices` dos pais está gravada e na tela; a
  extensão precisa conferir a chave no servidor antes de gravar (com teste).

### U3 · Escola (07/12)
- U3a (7418612a86): a regra do Zappy da escola pela faixa da turma (migrations institutions 0037 de
  dados e 0038 do check, a regerar sobre a staging no lote F se preciso); o motivo "ano" virou
  "faixa"; criar turma com a faixa sugerida pelo ano e a chave do ranking; a lista das turmas mostra
  a faixa e o fim do ano letivo.
- U3b (15621df75f): a aba Combinados da turma (o ranking da turma com a chave, quantos a família
  tirou e o ranking do mês) e o Ranking da turma no tablet (com o item no menu só quando ligado); o
  professor da turma liga e desliga (`PUT /classes/:classId/ranking`).
- U3c: as Trilhas do professor no lugar da Jornada (`GET /members/school/band-tracks?band=`, a
  página `/trilhas` com as faixas das turmas, as áreas, a trilha com Fazer e Atribuir, o cartão do
  item com a BNCC, as competências e cada aula, os desafios e o guia da faixa). A área `jornada`
  virou `trilhas` (308 dos endereços antigos), o curso não trava mais pela Jornada e os textos da
  Escola deixaram de falar em Jornada. A leitura da BNCC das aulas no relatório soma a do curso e
  traz as competências socioemocionais.
- U3d (81dca84c45): o relatório da turma no formato da prancha Esc-Relatorio (a turma com a faixa,
  o 1º trimestre e o ano todo, os quatro números, as habilidades com o filtro por componente e as
  competências; "sozinhos" e "com apoio" pelo registro de cada atividade e aula).
- Revisão do U3 corrigida: o tipo da faixa dos desafios, a aba Combinados sem culpar a família pelo
  padrão da faixa (e o aviso da Faísca), "Atribuir a alguns alunos" abrindo o P5 em "alguns alunos"
  (`?para=alunos`), a aba "Outras" para a trilha sem área visível, a contagem do feito pelos cursos, a
  chave do ranking recusada fora do ano letivo, a turma travada ao mudar faixa e Zappy, e a leitura do
  status da turma aceitando o serviço das escolas anterior (sem a faixa, vale a sugerida pelo ano)
  na janela da publicação.
- Para o lote F: juntar as migrations 0037 (dados) e 0038 (check) numa só ao regerar (a janela entre
  as duas deixa o institutions antigo gravar uma escolha que o check recusa).
- Pendências: o layout do tablet lê o ranking inteiro só para decidir o item do menu (custo, não erro);
  não há roteiro de navegador das Trilhas no CI (só happy-dom). Os nomes das faixas no Escola já vêm
  do catálogo da autoria (f71198b384).

### U4 · Admin (07/12)
- Faixas e trilhas no lugar da Jornada (as abas Faixas, Matriz de trilhas, Editar trilha, Recursos
  das ferramentas e Cobertura da BNCC), a aba "Faixa e marcações" do curso e a faixa, a área e as
  competências na ficha da atividade.
- 67939840c5: saem os editores da Jornada (Kids e adulta), as Maestrias, as rotas do BFF delas e a
  posição na Jornada do formulário e da lista de cursos. O curso antigo que ainda guarda a Jornada
  sai dela ao salvar (o neutro `careerSlot: null`, `journeyRole: 'reward'`), até o lote F tirar os
  campos do contrato.
- 23c668941f: "XP e liga" com o placar da faixa no mês ou na semana (com quem está fora e o motivo)
  e a aba "Trilhas e conquistas" da ficha da criança (rotas do members só leitura, teste de banco do
  placar contra o `listRanking`, rodado no Postgres descartável). O CSV do Admin passou a
  neutralizar fórmula.
- 0c45fbd50f: o indicador "Em que faixa estão as crianças?" (pelo retrato da faixa) no lugar do nível
  da Jornada, e os textos do Família, da Escola e do mural que ainda falavam da Jornada.
- Divergências registradas: "Quem já começou", "Pessoas" e "Ver como criança" ficaram fora das
  trilhas; "Em que trilhas está" e "Ferramentas que o curso libera" ficaram fora do painel do curso;
  o placar não mostra o apelido (o lote de perfis do Auth não o devolve), não existe "grupo de liga"
  (o quarto número é quantos estão na liga nesta semana, em quantas divisões), abre na Faísca, e só
  entram crianças que já ganharam XP; a ficha real não tem as abas da prancha (Dados, Aparelhos,
  Histórico) e o cabeçalho não mudou; os cursos "para todas as idades" não entram nas trilhas da
  ficha; "Publicar e atualizar no adulto" aparece para todo curso Kids gravado (a leitura da
  política adulta saiu com a Jornada).

- Revisão do U4 corrigida: a posição de "Esta semana" no placar é a da liga, dentro da divisão (a
  mesma coorte e o mesmo empate do `GetLeagueService`, conferidos no Postgres), com a divisão mais
  alta primeiro e a coluna "Posição na divisão"; `limit`/`offset` quebrados viram 422; o curso de
  apoio lê todos os cursos gravados da criança (sem os para pais); a ficha da atividade usa os
  nomes das faixas da autoria; os endereços antigos da Jornada e das Maestrias no Admin levam a
  Faixas e trilhas (308); os textos do formulário de curso e dos direitos sem a Jornada.

### FE · A tela antiga das trilhas sai (07/12)
- "Quem já começou" (começaram / seguiram para outro curso, só os cursos, piso de privacidade do
  core) foi para o editor da trilha por faixa (`GET /members/admin/band-tracks/:id/stats`, borda e
  BFF `quem-comecou`); saíram a tela "Cursos e trilhas › Trilhas" (308 para a Matriz), as rotas
  `editorial/tracks*`, `track-order` e a vitrine `/members/tracks`, o `EditorialTrackService`, o
  `listPublishedTracksReadonly` e os schemas antigos do core; a tabela `editorial_track_courses` caiu
  na migration `0299_drop_editorial_track_courses`.

### FK · A criança sem a Jornada (07/12)
- Saíram as Maestrias (members, borda, member-shell, BFFs do Kids e do Família, a revisão no Estúdio e
  o `mastery-review` do core, com o perfil de validação do studio-runtime regenerado), os editores e a
  publicação da Jornada Kids (rotas, serviço, `seed-creator-journey.ts`) e o posto das vistas da
  criança e do adulto (`/me`, perfil público, avatares, ranking, liga, Pensa, resumo dos pais). O
  Admin mostra a faixa no lugar do "Nível" e o ranking adulto perdeu a coluna. Nada de produção grava
  mais em `adult_journey_grants`. Fica o `bootstrap-kids-journey.ts` (a onda de deploy e a admissão
  ainda dependem da política Kids publicada); o currículo dos cursos (`courseCurriculum`) é do FC.

### Cena Viva: o que passou para esta frente (07/12)
- A frente da Cena Viva integrou C1 a C7 na staging local (ad114f83cc, ff-only, sem push; CI do sha:
  run 47869258305). Pedido da Helena: esta frente assume daqui o C7b, os erros de CI e as pendências.
  Desenho e pendências: `docs/implantacao/cena-viva/README.md`.
- A fazer aqui, depois do lote FC:
  1. C7b: ligar os 7 cursos (`docs/aulas-interativas/faisca/criacao-de-jogos/<curso>/`: oi-gato,
     toca-que-eu-pulo, o-caminho-da-estrela, de-novo-de-novo, acende-e-apaga, pega-tres-estrelas,
     meu-jogo-na-mesa-3d) à trilha Criação de Jogos · Faísca, conforme o Guia de Perfis Pedagógicos.
  2. Trava das falas gravadas antes de qualquer promoção: projeto com voz gravada pela criança
     (`fala-<n>`, `recordedSpeechAllowed`) não pode ser publicado nem compartilhado. **Feito
     (07/12):** o servidor recusa Mural, link de jogar, remix, reativar versão, mural da escola e o
     conteúdo da equipe (modelo, exemplos e desafios) com a voz marcada pelo gravador
     (`capture: 'microphone'`; o nome `fala-<n>` não conta, revisão de 07/12). Código
     `STUDIO_RECORDED_VOICE` / `SCHOOL_WALL_RECORDED_VOICE`; quem só vê lê "Este jogo não pode ser
     aberto aqui.". A chave `recordedVoices` dos pais liga o gravador no Kids (Estúdio livre, Pro,
     Arquipélago e aula). Detalhes no README da Cena Viva.
     - Revisão de segurança (07/12): o runtime do mural da escola no members também recusa o sujeito
       com fala marcada (`SCHOOL_WALL_RECORDED_VOICE`, a frase de quem só vê), como defesa em
       profundidade. O sujeito do contrato não leva os materiais, então quem confere a voz nos
       bytes do envio continua sendo o BFF (`member-shell/src/server/school-wall-files.ts`).
     - **Risco residual aceito:** a marca `capture: 'microphone'` é declarada pelo cliente (o
       gravador do Estúdio a põe no som). Quem editar o JSON do projeto à mão pode tirá-la, e o
       servidor passa a tratar a fala como um som qualquer. A exportação do projeto leva a voz
       para fora, mas é o arquivo local da família (não é público). Fica assim de propósito: o
       servidor não analisa o áudio.
  3. A Faísca só no modo Blocos: a Ponte perde o `auto` das casas.
  - **C7b-a feito (07/12):** Faísca e Explorador (faixa efetiva) começam na Cena Viva quando ela
    está liberada pelos blocos dos cursos (`studioTierFromTools`: `initialExtensions` e `cenaViva`),
    a Faísca abre o projeto da Cena Viva no editor dela só em Blocos (Estúdio livre e aula), o
    Explorador ganha as palavras, o "Novo projeto" escolhe "No palco" ou "Na mesa 3D" pela figura e
    a Cena Viva saiu das extensões em construção (studio-runtime, members, hub e apps sobem antes).
    Falta o C7b-b (itens 1, 3 e 4). Detalhes no README da Cena Viva.
  - **C7b-b feito (07/12):** marcações e ordem dos 7 cursos em `faisca/criacao-de-jogos/trilha.json`
    (gerador), aplicadas por `scripts/cursos/trilha-por-faixa.ts` (marcar, trilha) em cada
    ambiente; o código da Cena Viva guarda o `auto`; `check-models-ready` espera a mesa 3D (perfil
    de validação novo). O passo `trilha` não muda uma trilha já publicada sem `--trilha-publicada`.
    Detalhes no README da Cena Viva.
  - **Antes de qualquer promoção à produção:** a liberação da Cena Viva está no código (C7b-a), mas
    o teste com crianças da Faísca e no tablet de verdade fica com a equipe e vem antes; a promoção
    é decisão da Helena.
  4. `check-models-ready` das peças do Molda na mesa 3D antes de rodar.
  5. Teste num tablet de verdade (fica com a equipe; aqui, o que der em navegador).
  6. Com a equipe: vídeos, narração, PDFs, experiências e o quiz sem leitura dos 7 cursos.

### FC1 · O curso sem a Jornada (07/12)
- O contrato do curso perdeu a posição, o papel, o currículo e a trava da Jornada (members,
  member-shell, Admin, Kids e Família); o Admin não manda mais os campos e o servidor neutraliza a
  posição do curso antigo ao salvar (as colunas e os CHECKs ficam, sem migration). Saíram a trava do
  Mural, as aulas planejadas e o `courseCurriculum`: o acesso ao curso Kids confere só o registro
  do perfil na conta. O "continuar" do Início segue a trilha principal (Kids) e as trilhas Realizador
  (Família); o aviso de publicar no Mural vale para todo curso com projeto do Mural. A captura entre
  ambientes aceita e descarta os campos antigos nesta versão (saem na seguinte). Fica para o FC2: o
  bootstrap da Jornada Kids e o código órfão.

### FC2 · Sem o bootstrap da Jornada Kids (07/12)
- A admissão dos perfis Kids grava só o registro do perfil, sem a política da Jornada publicada; o
  bootstrap saiu da onda de deploy (staging e produção: Members → Auth retirados → apps), do CI, do
  smoke e do Dockerfile do members. Saiu o código órfão (leitores antigos do ledger, `levels.ts`,
  repositório adulto, seed do currículo, `finalize-first-steps-rollout`, seed de QA 49). Detalhes no
  `packages/members/CLAUDE.md` (lote FC2).
- Revisão de segurança (07/12): na onda só de apps (`verify`, staging e produção), além de único,
  saudável e versionado, o commit do Members ativo precisa ser ancestral do SHA dos apps
  (`gitIsAncestor`: `git merge-base --is-ancestor`, falha fechada fora do histórico). O deploy de
  produção passou a fazer checkout com `fetch-depth: 0` (o de staging já fazia).
- Revisão de segurança (07/12): o registro do perfil Kids de outra conta recusa com
  `LearnerProfileConflictError` (409 `LEARNER_PROFILE_CONFLICT`, que o Auth trata encerrando a
  admissão), não mais com um `Error` genérico (500, que o Auth repetia).
- Revisão de segurança (07/12): `scripts/cursos/trilha-por-faixa.ts` exige `--ator <uuid>` (a pessoa
  da equipe que roda), sem padrão; o ator fictício `…a007` é recusado.
- Revisão do FC2: a barreira confere de novo, depois do Auth, que o Members ativo é o mesmo
  deployment da onda no mesmo SHA; a rota órfã do Auth `POST /auth/internal/kids-journey/profile-cohort`
  (o bootstrap era o único chamador) saiu com o serviço, o repositório e os testes dela.
- `.railway/README.md` (08/12): a seção do bootstrap virou "Onda de deploy Members → Auth → apps",
  com a barreira atual; a da credencial virou "Admissão dos perfis Kids". Mudança em `.railway/*`
  redeploya todos os serviços de staging na publicação que a levar.

### Integração na staging (para o lote F)
- Ordem da promoção (revisão do U4): o members sobe ANTES do Admin, do Kids, do Família e do Escola.
  O indicador de aprendizagem trocou `journeyLevels` por `bandCounts` num schema estrito (com o
  Admin novo e o members antigo, a aba Aprendizagem fica em erro até os dois baterem), e a migration
  de dados da trilha livre ordena os cursos por `career_slot` (o Admin novo zera a posição do curso
  antigo que alguém salvar antes do `db:migrate`, e ele cairia para o fim da trilha).
- Sobras das Maestrias para o lote F: a borda ainda tem o envio da criança
  (`POST /members/journey/masteries/:areaId/levels/:level/submissions`), a revisão e o
  `mastery-review-runtime`, e o member-shell ainda tem `components/mastery-submission.tsx` e
  `routes/masteries.ts` sem ninguém usando. Saem com as rotas da Jornada no members; antes da
  promoção, decidir o destino dos envios pendentes (a fila não aparece mais no Admin).
- Combinado com a frente da virada das criações (07/12): ela fica com as migrations 0291 a 0293 do
  members (já na origin/staging em d9f44a688a). As desta frente (hoje 0291 a 0298, TODAS, inclusive a
  0298 `parent_recorded_voices`) são geradas de novo, na ordem, pelo gerador oficial em cima da staging
  (`db:generate --name ...` nas de schema e `db:generate --custom --name ...` nas de dados, colando o
  SQL escrito à mão no arquivo gerado), a partir da última que existir na staging local. Nunca
  renomear arquivo nem escrever `when`.
- Frente Família (07/12): ocupou a 0294 (`attempt_object_legacy_key`, já na origin/staging em
  7e5d28e156 e na staging local) e a 0295 (`learner_removal_peer_progress`, origin/staging dec89ea561,
  staging local a4002ea863). O members fica livre a partir da 0296; ela não planeja outra e avisa
  antes se precisar. As desta frente começam na 0296 (o gerador numera pelo journal).
  O teste de banco `tests/db/band-tracks.test.ts` usa `beforeTag: '0298_band_tracks'`.
- **Feito na integração (07/12):** members 0291→0296 `learner_band_snapshots`, 0292→0297
  `band_authoring`, 0293→0298 `band_tracks`, 0294→0299 `band_tools`, 0295→0300
  `legacy_journey_tools`, 0296→0301 `band_ranking`, 0297→0302 `track_rewards`, 0298→0303
  `parent_recorded_voices` (todas pelo `db:generate --custom`, com o SQL original inteiro); institutions
  0037 + 0038 → `0037_zappy_rule_by_band` (os dados e o check numa migration só). O `--custom` copia o
  snapshot anterior: o snapshot da última (members 0303, institutions 0037) recebeu o estado completo
  que o próprio gerador produziu, mantendo os ids; depois, `db:generate` dos dois pacotes responde
  "No schema changes".
- Revisão do FE: a tabela `editorial_track_courses` NÃO sai nesta promoção (expandir e contrair). O
  members antigo ainda a lê durante a troca do processo, e uma trilha gravada pela tela antiga entre a
  cópia (0293) e um drop se perderia. Ela sai numa migration própria na promoção seguinte à produção,
  com uma trava antes do DROP (aborta se houver linha antiga sem o item copiado). Os números de cada
  curso em "quem já começou" também saíram da resposta (curso A + curso B − total revelaria quem fez
  os dois).

### Zappy na escola pela faixa da turma (decisão de 07/12, feita no U3a)
- Pedido da frente da Escola, com a decisão da Helena (o guia é a base): a regra do Zappy na escola
  deixa o ano escolar (`EARLY_YEARS` ef1-ef5) e passa a seguir a faixa da turma: Faísca e Explorador
  desligado; Construtor, Inventor e Arquiteto só quando o professor liga na aula (`em_aula`);
  Visionário a escola escolhe por turma (padrão `em_aula`). Muda o 4º e o 5º ano. Inclui os textos
  ("desligado até o 5º ano") das licenças e das telas do Escola, do Kids e do Família, e os testes.


### Faixa da turma e faixa da idade (decisões de 07/12)
- A turma escolhe a faixa até **uma acima** da sugerida pelo ano escolar
  (`allowedSchoolClassAgeBands`; acima disso, `SCHOOL_CLASS_AGE_BAND_TOO_HIGH`). O que a turma liberou
  não fica retido depois que ela termina.
- Em casa, a IA (Zappy antigo e Pensa: `AGE_GATED_CAPABILITIES`) e o padrão da chave do ranking
  (`rankingDefault` no `/me`) seguem a faixa da **idade**, guardada no retrato (`age_band`, members
  0304). O legado adulto fica fora dessa régua. Consequência: as crianças de 5 a 8 anos perdem o
  Zappy antigo mesmo que já o tivessem ganhado.

### Fechamento (07/12)
- Na staging local até `ad0d0dd863`: lotes T, G, U, FA, FE, FK, FC1, FC2, faixa da idade, trava
  das falas, C7b, revisão de segurança final e as correções que a bateria completa da Escola
  apontou (rota da ficha em `/members/admin/learner-scorecards/:profileId`, testes de banco que
  montam as tabelas de outras migrations, os 10 troféus, a frase do Explorador).
- Pendentes, fora do código desta frente:
  - vídeos, narração e materiais dos 7 cursos da Faísca, com a equipe;
  - teste no tablet e com crianças da Faísca antes de promover a Cena Viva;
  - na promoção seguinte à produção: o DROP de `editorial_track_courses` com a trava e as sobras
    das Maestrias (ver "Integração na staging").
