# Promoção de Pinta, bloco Molda e código das cenas

Pedido autorizado em 01/12/2026: concluir e promover os itens 3, 4 e 15 do resumo do levantamento, correspondentes a SP05, SP06 e SP28. Executar nesta sessão, com acompanhamento no plano canônico. Cursos e conteúdo não serão importados, editados ou publicados por esta entrega.

**Objetivo:** disponibilizar a colisão correta do Pinta, o percurso completo do bloco de aula Molda e os componentes de cenas/quizzes dos cursos, preservando integralmente a produção atual.

**Arquitetura aprovada pelo pedido:** integrar somente os deltas funcionais selecionados sobre main `d726d4cd`. Core contém contratos/regras puros; Molda fornece documento e oficina isolada; Members valida/persiste rascunhos e entregas; Gateway conserva autorização; member-shell fornece BFF e player compartilhados; Admin autoriza e revisa o bloco. Cenas usam o motor e os componentes atuais. Nenhum caminho alternativo de salvamento será criado.

**Tecnologias:** Bun 1.3.11, TypeScript, React, Next.js, Elysia, PostgreSQL/Drizzle, GitHub Actions e controlador canônico de produção Railway.

**Fontes:** [levantamento](../qa/2026-11-30-staging-versus-producao.md), implementação selecionada da staging `644806e7f`, produção `d726d4cd`, contratos e instruções dos pacotes. Checkout isolado: `C:/Users/tocha/projects/sistema-zero-ct03`; branch `release/pinta-molda-cenas-20261201`.

## Restrições

- Toda instalação, geração Drizzle, build, typecheck, suíte e navegador pesado roda no GitHub; localmente somente Git, leitura, edição e consultas leves.
- Não substituir a staging de Famílias e Escolas, nem promover sua oferta ou seus gates nesta candidata.
- Preservar CT03, certificados, distribuição Python única, campanhas, dados/progresso e configuração existente.
- Não tocar a aba original do Pinta com trabalho aberto.
- Não editar migrations/snapshots/journals gerados manualmente. Gerar o próximo incremento sobre o histórico de main; não copiar a migration0179 da outra linha.
- Nenhuma importação/publicação de curso, seed editorial ou alteração da Jornada nesta entrega. Os modelos referenciados pelo código podem acompanhar o bundle; cadastro e publicação ficam para outra tarefa.

## Tarefa 1 — Pinta e integração do bloco Molda

Arquivos: `packages/pinta/src/export/spriteHitbox{,.test}.ts`; `packages/molda/src/lesson/*`; `packages/core/src/{learning,creations}`; serviços/DTOs/repos/schema/testes de Members; configuração/testes do Gateway; componentes/lib/rotas de member-shell; editor/visor/tipos/testes do Admin; shims e mensagens de Kids/Comunidade; dependências e Dockerfiles necessários.

- [x] Aplicar o commit `3df2cb90b` e sua regressão do arredondamento sobre o Pinta atual.
- [x] Integrar os patches Molda `76f6c87ce`, `71542e817`, `1336eadb2`, `a3fc0c6b2`, `52d101474`, `423fc35eb`, `93c389220` e a correção de texto `39f60636f`, resolvendo conflitos com CT03 por semântica.
- [x] Conservar leitura/rascunho/entrega Pinta integrais; adicionar `lesson-molda`, impressão digital própria, isolamento perfil/bloco, confirmação do salvamento, conflito, recusa de versão/tetos e revisão somente leitura.
- [x] Gerar migration oficial no runner a partir do schema integrado; revisar que altera apenas os enums de bloco/criação exigidos pelo Molda.
- [x] Conferir dependências, lockfile, cópia do pacote puro no Dockerfile e gatilhos de imagem sem incluir Famílias.

Provas remotas: `spriteHitbox.test.ts`; arquivos `molda-block`, `molda-lesson`, `molda-submission-routes`, `art-slots`, `submission-up-to-date`; testes de oficina/armazenamento Molda; HTTP/SQL Members completos e regressões CT03; tipos dos produtores/consumidores.

## Tarefa 2 — Motor, cenas, quizzes e assets de código

Arquivos: `packages/core/src/learning/scene/**`; componentes `scene-*`, `scene-livre/*`, `quiz-*-scene`, `prediction-quiz` e controller no member-shell; enum/contrato de quiz e formulário Admin; testes de cenas; registro/modelos derivados de Studio somente quando realmente referenciados por esse código.

- [x] Integrar as cenas de Meu Jeito e Poderes do Construtor na última revisão selecionada, preservando cenas/tipos existentes.
- [x] Conferir conexões do catálogo → schema → seleção de componente → controles/objetivos → avaliação/retomada.
- [x] Trazer somente assets/gerados de execução necessários, sem documentos de curso/manifests/editorial de autoria nem importadores/seed.
- [x] Corrigir lacunas concretas identificadas na revisão e reproduzi-las nos testes remotos pertinentes.

Provas remotas: suíte Core de cenas/guias/perguntas; testes de renderização e controle do shell; validação de esquemas Admin/Members; navegador das novas cenas e regressões dos percursos Pinta/Molda → Estúdio. Inspecionar capturas produzidas no GitHub e preservar tema/responsividade da plataforma.

## Tarefa 3 — Qualificação e promoção

- [x] Acrescentar workflow focado para esta branch, incluindo geração oficial de artefatos, testes direcionados, bancos descartáveis e capturas; nenhum comando de deploy no workflow de geração.
- [ ] Obter provas focadas na fonte exata e corrigir falhas reais. Não enfraquecer testes, contratos, prazos ou guardas.
- [x] Conferir o delta contra main: somente as funcionalidades selecionadas e documentação; campanhas/CT03/certificados/configuração preservados e nenhuma escrita de curso.
- [ ] Abrir PR para main e obter todos os grupos oficiais, plano de configuração e equivalência necessários ao controlador.
- [ ] Integrar por merge commit; executar ondas canônicas de Gateway, Members/Auth e apps compatíveis, mantendo Admin depois do produtor.
- [ ] Conferir fonte, SUCCESS/ready, retirada dos anteriores e aceite técnico publicado; testar com dados próprios isolados, preservar cursos e remover apenas artefatos próprios criados para QA após backup quando houver.
- [ ] Atualizar este plano, inventário e recibo com SHAs, workflows, deployments, provas/limites e situação final; sincronizar a documentação no workspace compartilhado.

## Critério de encerramento

A criança consegue criar/editar um modelo do bloco, guardar, reabrir e enviar o mesmo conteúdo; o modelo entra no destino 3D admitido e a entrega permanece íntegra. O Pinta não exporta hitbox fora do quadro por arredondamento. O código novo das cenas/quizzes está disponível e qualificado, conservando os cursos publicados e sem liberar automaticamente conteúdo novo. Uma implantação saudável isoladamente não substitui esses aceites.

## Execução e evidências parciais

- Base preservada: main d726d4cd; fontes de código selecionadas até staging644806e7, sem Famílias/Instituições/financeiro ou escrita em cursos.
- Pinta integrado em09f76985d; dependências/schema em4597d5c1f; primeira integração completa em412449c97.
- Geração oficial no GitHub46599935349 aprovada:0178_molda_lesson acrescenta somente os dois valores de enum. Prefixo do journal anterior comparado e preservado integralmente. O lockfile conserva as resoluções externas anteriores e incorpora somente os dois vínculos de workspace gerados necessários.
- O bloco Molda usa o construtor/admissão canônicos de materiais do Studio, estendidos para model3d. Não foi restaurado o antigo construtor duplicado do shell, que ignorava Python/Pro e não preservava todo o documento Pinta.
- A candidata traz60modelos de execução adicionais, sem retirar as38entradas anteriores. As quatro entradas de curso para o navegador ficam somente em fixtures de teste, sem mudar a autoria ou os registros remotos dos cursos.
- Primeira prova dirigida em46601041708: em execução no GitHub, ainda sem aceite. A compilação, SQL, componentes e navegador são gates separados; nenhum resultado parcial fecha esta entrega.

### Primeira rodada dirigida a33ffe5

Colisão do Pinta e oficina Molda aprovadas; Core3120/3121, integração Members73/75. Core/Molda/Studio/Gateway passaram em tipos. A rodada detectou imports do hash antigo, classificação do modelo no visor Admin, duas fixtures Pinta sem o storage próprio e os contratos da fixture de navegador. Esses pontos foram corrigidos sem enfraquecer os asserts. A cobertura dos manifestos permanece51, a de produção mantida, e conserva o cenário antigo Meu Jeito; o teste de cenas novas continua adicional.

A amostra de quatro bytes do teste de transporte não era um GLB2 e foi substituída por um contêiner GLB2 estrutural. O carregamento real continua na prova de navegador. O teste SQL expôs o agrupamento indevido de toda a história numa transação: a baseline descartável passa a ser preparada pelo migrador oficial uma release por vez, sem alterar qualquer migration/journal canônico ou gravar recibos fictícios. O incremento0178 usa o db:migrate normal.

Members esgotou6GiB na composição acumulada Elysia. Adaptei somente a correção de composição já diagnosticada na staging:a3105d428, preservando40chamadas, mesma instância, ordem e argumentos. Sem casts, any, supressão ou aumento do heap. A nova prova compara o registro real de rotas/hooks antes/depois e mantém os testes HTTP. A repetição remota ainda é necessária; não há declaração de aprovação final.


### Segunda rodada dirigida 7fb0556

Os nove pacotes passaram em tipos (Core, Molda, Members, Admin, shell, Kids, Comunidade, Gateway e Studio). Os testes Core, Pinta, Molda, Members HTTP, shell, Admin e Gateway passaram; a prova de registro HTTP confirmou as mesmas rotas/hooks após a mudança de composição. A migração oficial0178 e sua reexecução idempotente passaram no banco completo descartável.

Duas expectativas de caminho Python usavam sublinhado, mas o destino Raylib canônico conserva hífen; foram corrigidas para o caminho exato models/minha-peca.glb. As fixtures SQL antigas criam tabelas esparsas, portanto agora usam outro banco descartável; a verificação adicional do schema completo mantém FKs/índices reais, valida bloco/rascunho Molda e conserva a coluna do certificado. Nenhuma restrição de produção foi removida.

O PR #309 está aberto como rascunho. O primeiro CI oficial apontou organização de imports/formatação; a correção foi produzida no GitHub e aplicada somente aos arquivos próprios. A qualificação de navegador permanece pendente.

A fase operacional de configuração aplicou somente watchPatterns de Admin/Members, acrescentando /packages/molda/** conforme o plano46603066023. O API de configuração não inicia deploy para esse campo; a leitura posterior confirmou os mesmos deployments SUCCESS e nenhuma outra mudança de configuração/patch. O próximo plano do PR deve comprovar delta zero antes da promoção; os guards permanecem íntegros.


### Rodada c9aa399 e redução de espera do diagnóstico

Os contratos dirigidos passaram sem falhas: Core3121, Pinta16, destinos JavaScript/Python14, Molda17, Members75, shell3214, Admin41 e Gateway83. A prova HTTP contou420rotas, com mesma ordem e hooks. O plano46604755656 confirmou zero mudanças reais após a fase restrita de watchPatterns.

O script novo de prova do schema completo precisava enviar JSON serializado ao cliente bruto já configurado pelo Drizzle; a correção conserva a mesma verificação de conteúdo, agora com JSON textual explícito. O formato remoto foi aplicado somente nas duas fixtures próprias. Para reduzir a espera do diagnóstico, o workflow dirigido abre as13cenas novas e os percursos Pinta/Molda; o CI oficial permanece integral, incluindo toda a regressão de cenas e os demais navegadores. Nenhum teste/gate canônico foi removido ou flexibilizado.


### Rodada f17ff7c e fechamento da revisão

A prova de schema completo passou (bloco Molda, ferramenta lesson-molda, coluna do certificado), assim como38testes SQL reais em banco próprio. As13cenas novas passaram em28ensaios Chromium, incluindo390/1280px e os dois percursos completos de descobertas. As capturas foram inspecionadas. Os dois percursos nativos do Pinta para o Estúdio passaram. O ensaio Molda parou num seletor de teste que confundia o título da aula com o título da oficina; a correção seleciona o nome acessível completo, com espaços flexíveis só ao redor da vírgula.

A revisão encontrou uma borda real adicional no hitbox: uma forma vetorial de0,01num quadro32podia arredondar a posição para1e o tamanho para0. A quantização agora conserva tamanho mínimo positivo e espaço para a caixa na borda. Acrescentados teste de centro/borda e contraprova executável contraf17ff7c no GitHub, seguida da suíte verde na fonte nova. Sem validações suprimidas ou mudança do contrato de caixa cheia.

A baseline paginada do Admin continha297linhas, mas296ids únicos; todos esses registros coincidem com a leitura SQL. A referência pré-deploy foi refeita por SELECT readonly ordenado e limitado, com297ids únicos, sem diferenças nos campos comuns. O recibo de preservação final usará essa baseline completa; a fonte/serviço/deployment reais também foram conferidos. Produção ainda executa d726d4cd, migration0177; não há publicação de código ou curso nesta fase.


### Qualificação dirigida integral aprovada — 2a45db10e

Workflow46606368564:12/12grupos aprovados,9pacotes em tipos,6.582testes funcionais,38SQL, prova real do schema migrado, contraprova vermelha/verde de precisão do Pinta e420rotas/hooks equivalentes. Navegador:28/28cenas e3/3percursos Pinta/Molda para o Estúdio. O modelo foi criado, salvo, reaberto e entregue; entrou como GLB no jogo real, os objetivos foram avaliados e o mesmo material seguiu no envio. As capturas e traces são artefatos do GitHub, sem navegador pesado local.

O runner produziu somente uma mudança de quebra de linha no script de contraprova; ela foi aplicada. O CI canônico da árvore que inclui essa formatação ainda precisa passar integralmente antes do merge/deploy. Plano46606374907 aprovado com zero alterações, vinculado à mesma árvore Railway e estado remoto. Nenhum curso publicado.


### Diagnóstico dos três recibos e lint integral

A rodada46608593026 identificou somente formatação em vilao-carga-corrigida.json, ct03-progresso.json e fechamento-codigo-producao.json. O operador46609197186 produziu o patch no GitHub, comprovou igualdade dos três objetos JSON antes/depois e repetiu o lint em18.676arquivos: zero erros. As alterações de formato foram aplicadas aos recibos próprios. O workflow dirigido passa a incluir os JSON de QA modificados e a reprovar quando seu patch de formato não é vazio, para detectar essa diferença antes do CI integral. Sem redução de regras, exclusões novas ou alteração de dados.

A árvore b046991a2 aprovou novamente12/12grupos dirigidos, plano vazio e equivalência. Os grupos oficiais Windows/macOS/Firefox/WebKit/Python/imagem passaram; os demais ensaios ainda são acompanhados. A próxima candidata conserva o mesmo código funcional e acrescenta somente o formato dos recibos, documentação e melhoria de diagnóstico; CI integral da nova árvore continua obrigatório. Nenhum deploy iniciado.


### Fonte final568428847 — 01/12, 08:51 UTC

Qualificação dirigida46609675921 aprovada em12/12grupos; plano46609686207 vazio e equivalência46609686050 aprovados. O CI oficial46609685846 ultrapassou o lint integral e iniciou os testes globais. A melhoria do gate dirigido inclui os recibos JSON e exige patch vazio. Nenhuma mudança funcional após2a45db10e. Sem merge/deploy até o CI integral terminar.


### Conformância do Kids com o histórico de produção

CI46609685846: lint, sandbox Python/3D, suíte global Molda, Admin e Core aprovados; o passo de pacotes parou em um único teste do Kids, que procurava0179_molda_block.sql da staging. A candidata usa0178_molda_lesson.sql, gerada oficialmente sobre main e já aprovada no Postgres completo. O teste agora lê o arquivo real, confere ambos os ADD VALUE e a entrada178 com timestamp superior à177. As verificações históricas0072/0100 permanecem. A qualificação dirigida passa a incluir também os três arquivos de teste Kids modificados. Não houve alteração de migration nem de código funcional por esse ajuste. Sem merge/deploy.


### Lacuna de entrada HTTP encontrada pela suíte completa do produtor

O operador46613699006 antecipou13falhas reais no teste de ida/volta das ações: as cenas novas existiam no motor/UI, mas faltavam suas ações no TypeBox de learning.dtos.ts. Integrados somente os imports e a união de ações correspondentes da fonte selecionada; os campos de habilidades/Famílias foram excluídos. Mantida a validação por constantes/limites do Core e a normalização da borda.

O teste existente já reproduziu a falha vermelha nas13cenas. Acrescentadas seis recusas HTTP422 de valores inválidos e incluídos os dois arquivos de conformância HTTP na qualificação dirigida. A correção será repetida na suíte completa Members e nos gates oficiais. Não chamar o fluxo de autoria das cenas de concluído antes desses novos resultados. Sem migração adicional ou edição/publicação de curso.
