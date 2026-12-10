# Implementação dos perfis pedagógicos nas ferramentas

Plano aprovado na conversa de 10/12/2026. Referências: Guia de Perfis Pedagógicos
de 06/12/2026, Criação Livre por Faixa v2 e complemento do Estúdio de 09/12/2026.

## Contrato aprovado

Quatro ferramentas e sete faixas, na criação livre e nas aulas. Preservar os componentes,
tokens, fontes e identidade atuais. A apresentação não concede recursos, modifica documentos
ou mede proficiência. IA no Pensa é ajuda opcional no próprio quadro. Essenciais automáticos
usam Cena Viva em Faísca/Explorador e Jogo 2D nas demais faixas; outros ambientes continuam
pelos cursos. Concessão, instalação e evidência de aprendizagem são decisões distintas.

## Sequência e estado

- [x] Contrato puro das 28 apresentações e presets v2, preservando referências v1.
- [x] Pinta: adaptação de apresentação e revisão do lote.
- [x] Molda: adaptação de apresentação e revisão do lote.
- [x] Estúdio: apresentação, essenciais duráveis e revisão do lote.
- [x] Pensa livre persistido, assistência opcional e revisão do lote.
- [x] Integração completa e revisão final.

Não iniciar o lote seguinte antes de encerrar o anterior. Não interpretar a cobertura das
configurações do Core como entrega dos quatro editores. Nada foi implantado por este trabalho.

## Lote do contrato

`creatorPedagogicalPresentation` recebe ferramenta, faixa efetiva e apoios explícitos.
Retorna operações em destaque/contextuais/adicionais, explicação e apoios. Não contém tokens,
licenças ou conteúdo de projeto. `partitionCreatorActions` intersecta com operações disponíveis
e conserva o instrumento selecionado, sem conceder operações ausentes.

Presets v2 mantêm palavras junto às imagens e narração desligada por padrão. Há uma escolha
atual por faixa. Presets v1, inclusive referências antigas de aprofundamento, continuam legíveis
com o significado anterior. Preferências guardadas não são regravadas durante leitura.

Verificação: 66 testes de `packages/core/src/creator-tools` passaram, checagem de tipos do Core
passou e Biome dos arquivos do contrato passou. Revisão: conferida preservação das definições
v1 e interseção com autorização; nenhuma concessão, migração ou troca de documento foi criada.

## Pinta: revisão de apresentação concluída

Implementados: provider por instância, passagem de faixa em Kids/Família e aulas Kids,
instrumentos iniciais e expansão nas caixas de pixel/vetor/mapa, rótulos, alvos maiores e
preservação da seleção. O cliente livre lê apoios e detalhe confirmados nas preferências.
Aula mantém sua curadoria e pode receber apresentação pelo contexto do player.

Verificação: 18 testes focados de interface passaram (apresentação pedagógica, curadoria e
estrutura visual anterior). Também passaram 37 testes de regressão de curadoria, estrutura e
operações vetoriais antes do último ajuste de mapa. Checagem de tipos do Pinta passou.

Revisão atual: 33 testes de interface passaram; tipo do Pinta passou. Navegador Chromium real,
nas sete faixas, em desktop 1280×900 e tablet 768×1024: desenho, desfazer, refazer, descobrir e
recolher ferramentas, salvamento e reabertura passaram, sem overflow horizontal. Capturas
`%TEMP%/sz-pinta-{faixa}-{desktop|tablet}.png`. Ajuda reduzida para a faixa, usando a faixa visual
existente. Mapas adaptam o ponto de partida automaticamente, preservando expansão voluntária.
Camadas podem subir e descer sem arrasto. A faixa chega às aulas nativas por leitura de retrato
sem chamada remota ou escrita. Curadoria da aula continua sendo um limite independente.

Qualificação ampliada na integração final:

- Conectar ajustes visíveis de apresentação e testar troca de perfil/preferências.
- Conferir entrada direta de desenho e ajuda contextual, alternativas ao arrasto, seleção,
  propriedades, camadas, animações, exportação e retomada conforme o plano aprovado.
- Qualificar formatos regionais/projetados e persistência, sem alterar codecs ou limites.

Registro intermediário: o typecheck do member-shell encontrou imports de Multiplayer ausentes
na base inicial. As correções da frente concorrente foram integradas; a conferência final usa
a base atual, com heap de 8 GB.

## Conta da equipe

Na área de estudo, o papel de equipe não amplia o catálogo pedagógico. Perfil infantil usa a mesma política de faixa,
retenção e regras parentais dos demais perfis, mantendo a dispensa comercial existente.
Cobertura: sete faixas com staff=true comparadas às respostas comuns; nenhuma ganha IA por papel.
Os botões de exemplos, Python e JavaScript também respeitam as conquistas na página e no Arquipélago, inclusive no Família.
Adição de escopo: admin/equipe cria perfis sem limite; preservar o sentinela ilimitado já aplicado
na API de criação do Auth e na leitura/tela do Família, sem ampliar capacidades dos filhos.

## Revisões dos lotes de ferramenta

Molda: apresentação por instância em criação livre e aula, com faixa e apoios do host. Ferramentas
e formas iniciais, expansão sem perder a selecionada, precisão e áreas menos usadas recolhidas,
alvos maiores e orientação da faixa na ajuda existente. Mantidos lista de peças, enquadrar,
vistas, medidas por campo, referência de imagem, pintura, animação e autorização por família.
Revisão: 20 testes focados passaram (sete faixas, curadoria negada, transformações, desfazer,
documento e rascunho da aula); tipo passou. Após ajuste final de organização, 13 testes repetidos
passaram. Chromium real: sete faixas, criar peça, desfazer/refazer, expandir/recolher formas e
reabrir; desktop/tablet sem overflow, palco 3D confirmado utilizável antes das capturas.
Evidências `%TEMP%/sz-molda-{faixa}-{desktop|tablet}.png`, com revisão visual de Faísca.

Estúdio: adaptar apresentações nos modos autorizados, instrumentos de observação e erros reais;
generalizar concessões de curso/faixa sem curso fictício; sete pacotes explícitos com dependências
conferidas; persistência idempotente e concorrente; idade pessoal para retenção; instalação
explícita; preservar direitos anteriores, projetos e evidências. Conferir AC-01 a AC-20 do PDF.

Revisão do Estúdio: sete pacotes publicados, IDs conferidos no catálogo real, sem Multiplayer.
Faixa pessoal de retenção pela autoridade existente; desconhecida não concede. A tabela existente
agora distingue origem curso ou faixa/versão, com CHECK exclusivo e união atômica; data inicial
da faixa não é regravada. Exclusão do perfil/conta recusa escritas atrasadas. Não há instalação,
curso, XP ou celebração no serviço de concessão. Migração 0315 gerada pelo Drizzle.
Passaram 37 testes de repertório e continuidade, 8 de pacotes/catálogo, 35 de runtime/Pensa da
equipe e 11 de Blocos (inclui regressão de cena sem programas). PostgreSQL 17.12 descartável,
restrito a 127.0.0.1:55432 em `%TEMP%`: 9 testes de repositório e 1 de upgrade da migration,
incluindo concorrência, data original, isolamento, origem inválida e cerca de exclusão.
Members e Studio passaram typecheck antes do último ajuste do cenário vazio; repetir no final.
Chromium real: sete faixas, criação explícita, inserir, desfazer/refazer, parar/rodar, guardar e
reabrir; desktop/tablet sem overflow. E2E permanente em `studio/e2e/pedagogical-presentation.spec.ts`.
Capturas `%TEMP%/sz-studio-{faixa}-{desktop|tablet}.png`.

## Integração da frente concorrente

Trabalho transferido com conferência de diff/hash para o worktree
`C:/Users/tocha/projects/sistema-zero-perfis-20261210`, branch
`feat/perfis-ferramentas-20261210`. O checkout original ficou sem alterações desta frente;
arquivos de terceiros foram preservados. Base inclui as correções da revisão da Família até
`d66b7e57b2` e `origin/staging` em `7c5256504f`. Fazer fetch/integração a cada lote e no review final.

Pensa: capacidade manual independente da IA e licença existente; quadro/lista de registros de
texto, desenho e imagens, ligações e grupos; salvamento canônico por sujeito, CAS e recuperação;
anexos privados, versões e comparação; assistência contextual por solicitação e aceitação;
preservar planejador, links, missões, equipes e históricos atuais. Gravação/transcrição e visão
de imagens não são novas capacidades deste contrato.

Revisão final: percursos completos nas 28 combinações, contextos livre/aula/missão/escolar,
projetos antigos, mudança de faixa, isolamento de perfis, acessibilidade e identidade visual.
Rodar CI completo e PostgreSQL real para novas migrations/concessões. Testes pesados e medidas
comparativas de desempenho seguem a infraestrutura remota definida pelo projeto.


## Pensa: revisão do lote

Quadro manual privado para as sete faixas, independente da capacidade do planejador com IA.
Texto, traços vetoriais, imagens PNG/JPEG/WebP reduzidas no browser, grupos, ligações, etiquetas,
referências HTTPS, dúvidas/possibilidades/decisões, lista, busca, zoom, desfazer/refazer, exportação
JSON e abertura explícita como cópia. Mesmos tokens `--pz-*`, fontes, cartões e botões anteriores.
O texto em edição mantém-se durante a confirmação da gravação. Não há form obrigatório inicial.
Os jogos, missões, equipes e links antigos seguem no planejador existente.

Armazenamento nativo privado, por sujeito + geração Auth; nenhuma imagem vira URL pública.
Migração 0316 gerada. CAS, requestId estável na nova tentativa, conflito com escolha explícita,
vinte versões; índice do histórico sem carregar todas as imagens, versão buscada por escolha.
Exclusão limpa conteúdo/versões e mantém lápide contra escrita atrasada. Rotas Gateway/BFF,
limite de corpo por stream, rejeição de autor/faixa no corpo e purges adulto/perfil registrados.
A identidade e o acesso vêm do autorizador canônico de ferramenta livre, inclusive alocação.

A ajuda só aparece quando autorizada, é pedida para UM registro salvo e exige pergunta.
Members relê posse/revisão/faixa/consentimento; cota antes do provedor, texto pessoal redigido,
nenhuma imagem enviada, resposta validada e nunca aplicada automaticamente.

Verificação: 50 testes Pensa, 70 Core, 17 BFF Pensa/planejador/inspeção, 1 de borda Members,
8 de política/exclusão. SQL: 6 testes em banco novo com TODO o histórico real de migrations,
incluindo origem/geração, idempotência, concorrência, retenção de versões e exclusão; migrador
reaplicado pelo helper oficial. Chromium: sete faixas em desktop/tablet, e um percurso ampliado
de grupos/referências/imagem/versão/cópia. Todos passaram. Pensa passou typecheck; Members
passou antes da última mudança do índice de versões. Member-shell apontou três erros desta
frente (player opcional e dois fakes sem consume): corrigidos; repetir na revisão final.

## Integração de estudo da equipe e apoios

A dispensa comercial infantil é prova privada atual do Auth, pedida explicitamente e ligada à
janela, conta e sessão do autorizador. O sujeito continua sendo o aprendiz, com papel `aluno`,
faixa efetiva, origem de armazenamento e regras parentais/escolares normais. Adulto no Família
usa Realizador e estudo verdadeiro. Prévia editorial só é solicitada pelo consumidor HMAC
`admin-bff`, relendo o papel atual; não basta um papel no JWT para converter estudo em prévia.
A coleção inclui os cursos publicados do público correto sem gravar matrícula fictícia.
Aulas, progressão sequencial, atividades e certificados continuam usando fatos reais.
Persona e gamificação próprias mostram saldo/inventário reais; IA usa os mesmos limites da
família paga. A equipe conserva a liberação comercial e o teto ilimitado de perfis já existente.
Não recebe conquistas, moedas, progresso, instalação ou liberação de IA por causa do cargo.

O antigo seletor de abertura/preset foi removido. A entrada se adapta à faixa automaticamente.
O menu nativo “Apoios de uso” dos quatro editores permite palavras, controles maiores,
redução de movimentos e um botão de ouvir a orientação pública. São escolhas opcionais,
guardadas no endpoint autenticado já existente e aplicadas somente após confirmação.
Não existe escolha de faixa, motor, nível ou direitos no menu. Sem som automático.
Narração usa o recurso do aparelho e não envia o quadro, imagens ou código a um provedor.
A mudança de perfil encerra a fala e não herda rascunhos ou respostas de preferências.
Os hosts de aula usam o mesmo contrato, com endpoint próprio para o crachá escolar.
O zoom de acessibilidade atualiza o workspace aberto do Blockly sem reinjetá-lo.

Verificação de integração: 28 combinações em Chromium com painel aberto em desktop/tablet,
sem transbordamento, salvamento confirmado e foco devolvido por Escape. Capturas em
`%TEMP%/sz-supports-{ferramenta}-{faixa}-{desktop|tablet}.png`; revisão visual de Faísca nas quatro.
Os playgrounds têm um adaptador local de QA explícito; produção segue usando BFF e identidade.
Pensa: oito E2E passaram novamente, incluindo o quadro completo com cópia e versões.
Passaram 54 testes BFF/preferências/Estúdio, 33 de autorização/repertório/rotas, 51 de integração
Família/IA/controle parental/persona, 70 Core, 97 Gateway, 26 Pinta e 15 Molda.
PostgreSQL: 14 testes de quadro/acesso livre com todo histórico de migrations reaplicado, e
10 de concessão/upgrade do Estúdio, sem skips. Members passou typecheck com 8 GB; UI, Pinta,
Pensa e Molda passaram. Member-shell e Studio também passaram typecheck com 8 GB. O review ampliado passou com
360 testes de aprendizagem/certificados/perfis; a prévia administrativa é explícita, enquanto
a equipe no Família emite certificado pelo próprio estudo. Topbar: 40 testes passaram, incluindo
palavras opcionais com nomes acessíveis preservados. Pensa: 51 testes e os oito E2E passaram
após proteger o texto por aplicar nas trocas de ferramenta/ideia/versão. Gerados de runtime
Studio/Pinta e validation-profile conferidos. Falta acompanhar o CI completo remoto.

Base atual: staging `be09bb420a` e frente de QA até `4ad6b356fc`, integradas por merge.
Fetch repetido no fechamento da integração: nenhum commit novo pendente. Nenhuma implantação feita.


### Fechamento do review entre apps

A primeira rodada de CI remoto identificou duas expectativas antigas do Admin sobre o nome da
capacidade histórica de IA. Atualizadas para “Planejador com Zappy”, distinguindo-a do quadro
manual. Revisão cruzada também corrigiu a régua duplicada do cartão do Pensa no Família:
licença abre o quadro sem depender de IA. A prévia de produto fechado e os cartões Kids/Família
agora descrevem registro livre de ideias, conservando os componentes atuais.
O menu do Família segue a autorização do serviço para o Arquipélago, sem uma aparência extra
por papel de equipe. Atualizados os testes antigos que esperavam moedas virtuais ilimitadas.
Passaram mais 35 testes do Admin, 18 Kids, 15 Família e 19 de estudo/equipe, além do caso SQL
real de saldo adulto sem transferência do saldo infantil. CI completo será repetido no SHA final.

### Segunda rodada de revisão completa

Os essenciais incluem programação em todas as sete faixas: Cena Viva nas duas primeiras,
com eventos, sequência, repetição e condição; nas demais, categoria Programação com valores,
variáveis, condições e repetição, acrescentando funções nas faixas posteriores. Sete novos
casos cobrem os fundamentos reais; os 15 testes de pacotes passaram (535 asserções).
Chromium confirmou a categoria visível e selecionável nas cinco faixas do Game2D.

A rodada remota `48556734990` encontrou expectativas antigas do quadro Pensa e do DTO do
Arquipélago, um contexto de aula escolar colocado no argumento errado e dois erros de tipos
de fixtures. Corrigidos e verificados pelos testes focados e typechecks dos respectivos apps.
O teste integrado Molda → Estúdio agora descobre o Cone por “Mais formas”, seguindo a entrada
simplificada de faixa desconhecida; a entrega, conversão e leitura reais continuam exigidas.

O orçamento inicial do Estúdio detectou 445.640 bytes frente ao teto de 380.000: a leitura de
faixa do playground importava o schema e suas dependências antes da abertura do editor.
O vocabulário canônico foi extraído em entrada leve do Core, com teste de equivalência estrita
ao schema público. Nenhum teto de desempenho foi relaxado; a prova de build será remota.

Pensa passou novamente os nove E2E: inclui criar e reabrir 100 registros, cujo posicionamento
agora respeita os limites do documento inteiro. A área da família esclarece que registrar ideias
é livre e só a ajuda opcional consome perguntas, com oito testes de texto/créditos aprovados.
Core passou 84 testes e typecheck; Escola, Estúdio e Pensa E2E passaram seus typechecks.
Biome dos 22 arquivos da rodada passou sem erros. Revisão final permanece aberta até o CI.

A frente de QA avançou até `9e7af2ab36`; integrada por merge sem conflito. O último shard
Chromium da rodada anterior ainda usava o seletor antigo de nível nos cenários do Pinta.
Os percursos agora recebem faixa explícita no playground (Faísca, Construtor ou Inventor),
exigem ausência do seletor e continuam verificando os mesmos pixels, documentos e histórico.
A edição integrada via member-shell descobre “Mais opções do mapa”. Quatro percursos focados
de teclado/terreno passaram em desktop e toque (24,9 s). Os oito arquivos passaram Biome.

### Repertório e instalação: esclarecimento da usuária

Faixa e curso alimentam a mesma união de blocos conquistados. A lista de extensões instaláveis
continua derivada de `SERVER_BLOCK_CATALOG.extension`: ter qualquer bloco conhecido de uma
extensão permite oferecê-la, respeitadas as permissões atuais. Blocos comuns de Programação
não criam extensão. Uma extensão só oferece no projeto os blocos conquistados dela depois da
instalação explícita. As regras existentes de exclusividade das principais e da exceção Multiplayer
foram reutilizadas, sem criar outra política ou conceder o complemento ainda em desenvolvimento.

Provas: 16 testes de pacotes/paleta (545 asserções), incluindo acervo com Jogo 2D e avançado,
projeto sem extensão, cada motor isolado e conflito nos dois sentidos; 31 testes de repertório
do host e rascunhos Molda. Sem instalação ou alteração de projeto ao receber essenciais.

### Terceira rodada: integração ampliada

O CI `48565785212` aprovou o orçamento inicial do Estúdio e a suíte completa do pacote,
sem relaxamento de limite. Todos os quatro typechecks remotos passaram; Members voltou a
passar localmente depois dos ajustes abaixo. As falhas de fixtures de prévia editorial foram
atualizadas para usar explicitamente o consumidor privado `admin-bff`; o estudo da equipe
continua normal. Tempo de uso e trava de vídeo agora são exigidos também nos seus perfis.
Passaram 226 testes focados de autoria/prévia/aulas/classificação/tempo/junção, e mais 12 de
Realizador/leitura histórica do Pensa. A leitura legada permanece independente da geração de
IA e conserva a recusa de identidade infantil na rota adulta, verificada antes da persistência.

A cobertura da junção escolar apontou a nova tabela `pensa_boards`: classificada junto aos
demais registros privados do Pensa, conservando sujeito e geração de origem, sem transferência.
O ensaio nativo do planejador agora declara o bloco de curso que utiliza, em vez de depender
do antigo catálogo irrestrito da equipe. API + PostgreSQL + navegador passaram esse percurso.

Os cenários antigos do mapa do Pinta descobrem os instrumentos adicionais por “Mais ferramentas”.
No toque, legendas longas antes cresciam a barra e tiravam espaço da criação; agora ficam em
duas linhas, com nome completo na dica e no nome acessível. Os oito percursos afetados passaram
em desktop e toque, incluindo caminhos, terrenos, espalhamento, recursos privados e histórico.
Biome da rodada passou em 25 arquivos. A revisão continua aguardando o fechamento do CI.

Fechamento dessa rodada: os 24 grupos aprovados incluem Kids E2E completo, Estúdio completo,
todos os typechecks e todos os grupos Firefox/WebKit. O segundo shard Chromium apontou
somente o seletor ambíguo do novo teste pedagógico (“Novo projeto” encontrava botão e cartão).
Selecionado o botão nativo por nome exato; sete faixas passaram novamente (37,8 s).
Pensa E2E passou typecheck depois do ensaio nativo. Oito percursos do mapa repetidos após
o ajuste de legendas passaram em 1,1 min. Staging foi integrada até `e363186c2e`, incluindo
as correções da ajuda escolar E-7 (`d01cbddbb9`), sem conflito e sem perder a faixa das aulas.
A próxima rodada completa valida esse conjunto consolidado; nenhuma implantação desta frente.

### Revisão da celebração dos blocos (AC-04)

A conferência do chrome global encontrou um caminho em que essenciais silenciosos poderiam
entrar no anúncio da próxima conquista de curso: o watcher usa revisão de curso, mas lia a união
completa para montar o ganho. Reproduzido com teste falhando; a leitura de celebração agora pede
explicitamente a origem `course`, por query validada na rota existente. É leitura pura, sem
conceder nem instalar; as consultas de paleta/instalação continuam usando curso + faixa.
Nenhuma nova regra de exclusividade ou de compatibilidade foi criada.

Passaram 49 testes de concessão/retenção/rotas e 12 do watcher/BFF, incluindo isolamento da
nova leitura e recusa de origem inválida. Biome dos oito arquivos passou. A rodada remota
`48573670501` será substituída para incluir esta correção; o resultado final deve apontar o novo
SHA, e não extrapolar os grupos aprovados da rodada anterior. Typecheck local Members em curso.

### Gravação contínua e contrato do CSS compartilhado

Members e member-shell passaram novamente typecheck. A rodada `48576396187` apontou dois
problemas remanescentes: a confirmação de gravação do teste de 100 registros e a estrutura
da folha de chrome compartilhada. O temporizador do quadro dependia só do booleano `dirty`;
edições sucessivas não rearmavam a pausa e podiam ficar sem confirmação sob a corrida com
uma resposta rápida. Teste de edição contínua reproduziu antes da correção; o temporizador
agora acompanha o documento, mantendo serialização, requestId e escolha explícita de conflito.
Passaram 52 testes Pensa, nove E2E completos e o ensaio de 100 registros/reabertura com CPU
reduzida em 4× e 6×. Pensa passou typecheck.

O menu de apoios foi reunido na única camada `components` já existente, depois dos tokens
e da regra original de alvos por ponteiro. Nenhum valor de token, receita ou dimensão mudou.
Os 45 testes da folha passaram; a primeira execução local teve três timeouts de varredura de
arquivos no Windows, e a repetição aquecida passou em 3,77 s (somente flag local de timeout,
sem alterar limites dos testes no repositório). Biome e diff-check passaram. Fetch repetido:
nenhum commit pendente de staging ou da frente de QA antes da nova rodada consolidada.

### Contratos nativos do Auth no fechamento

A rodada `48581483283` aprovou 24 grupos, incluindo Estúdio completo e seu orçamento inicial,
os três shards Chromium, todos os WebKit, Kids E2E completo e os quatro typechecks. O banco
passou Members e Pensa integrado; o passo final do Auth encontrou três expectativas antigas
de equipe: moedas ilimitadas e prévia editorial implícita na área de estudo. Os testes agora
exigem saldo real, Realizador no estudo adulto e prévia explicitamente pedida por `admin-bff`.
O percurso SQL também verifica curso adulto publicado liberado sem matrícula virtual, fatos
de progresso reais e recusa do catálogo infantil fora da prévia. Nenhum código de produção foi
alterado nesta correção. Os 12 testes desses três arquivos passaram com Auth, Members, Hub e
PostgreSQL reais (68,41 s, 122 asserções); typecheck Auth com 8 GB, Biome e diff-check passaram.

Essa rodada teve ainda dois timeouts isolados: transferência de arquivo no Windows e processo
isolado de workspace escolar. Reproduções locais nos mesmos limites passaram, respectivamente,
em 4,85 s e 8,28 s. Firefox terminou 76 testes sem falha (um skip já previsto), mas o job atingiu
seu limite total de 20 min. Não foram relaxados limites nem alteradas as respectivas suítes.
O conjunto com as expectativas nativas atualizadas ainda deve passar pelo CI remoto.

### Capacidade do runner Firefox

A rodada `48589114349` confirmou a passagem remota dos dois timeouts isolados anteriores,
mas repetiu o prazo total do Firefox. O log separa a causa: os 100 reinícios nativos do
Multiplayer consomem 5,8 min; com as demais provas e o preparo, um único runner não termina
consistentemente nos 20 min. A suíte passa a usar dois shards isolados, como os demais motores,
sem alterar nenhum caso, prazo individual, número de ciclos ou limite de job. `fail-fast: false`
preserva a execução de ambos; o deploy espera o job matricial inteiro, e a promoção agora exige
explicitamente os dois nomes da mesma tentativa. Os artefatos também distinguem os shards.

As listas reais do Playwright conferem 77 casos: 39 + 38, união exata e nenhuma duplicação ou
omissão. Passaram 131 testes das guardas de CI/promoção (847 asserções), incluindo a recusa de
cada shard com falha. Biome e diff-check passaram. A alteração é de distribuição do CI;
nenhum código de aplicação mudou. A prova remota ainda deve validar o workflow consolidado.

## Checkpoint de integração qualificado (7b90a17e8c)

Código qualificado: `7b90a17e8c178bf814fdb24abcd8b9dc59a4f7f5`, com staging integrada até
`d233ea0099`. A integração das correções concorrentes ocorreu sem conflitos; passaram 211
testes das guardas de CI/promoção e 26 testes do cadastro e da área parental. O fetch final
não encontrou correções novas pendentes. Os seis lotes estão concluídos.

[CI completo 48598179879](https://github.com/informach/sistema-zero/actions/runs/48598179879):
resultado final aprovado, 30 grupos com sucesso. Inclui todos os tipos, suites de serviços,
Estúdio e seu orçamento inicial, Chromium completo, Firefox nos dois shards e com WebGL,
WebKit, persistência macOS, Windows, Kids, sandbox e PostgreSQL real. Os 13 checks automáticos
do PR também passaram, incluindo dez mil blocos, contratos de política e palcos 2D/3D.

A primeira tentativa desse CI teve dois timeouts de 60 s na preparação de bancos descartáveis
de Members. Repetidos somente banco e agregador, no mesmo SHA, sem mudar código ou limites;
Members, Pensa com API/SQL reais e Auth terminaram com sucesso. A reprodução local dos dois
arquivos passou sete testes (43 asserções, 11,85 s). A conexão local precisou de `TimeZone=UTC`,
conforme o contrato da leitura histórica; o cluster Windows usava `America/Sao_Paulo`.
O diagnóstico temporário foi removido antes do fechamento, sem alterações nos arquivos de teste.

A revisão final conferiu as 28 apresentações e suas capturas desktop/tablet, preservação de
tokens e componentes, compatibilidade de presets/documentos, troca e isolamento de perfis,
apoios opcionais, criação livre e curadoria de aula. Conferiu também os essenciais de
programação, união curso/faixa, instalação explícita, exclusividade existente, retenção,
ausência de celebração por faixa e aprendizagem baseada em fatos. O estudo da equipe usa as
mesmas regras pedagógicas e parentais; apenas dispensa comercial e perfis ilimitados diferem.
Pensa mantém quadro privado persistido, histórico anterior e assistência opcional autorizada.

O commit `87d60b405e` registrou esse checkpoint alterando apenas este relatório. As atualizações
posteriores de staging e sua qualificação estão registradas abaixo. Nenhuma implantação por esta frente.

## Atualização posterior de staging

A conferência final encontrou quatro commits novos, até `a395dd944b`: confirmação da sessão
do documento no Família, distinção entre pedido e envio efetivo do código e captura incluída
na barreira durável do checkpoint Multiplayer. Integrados sem conflitos pelo merge `01a960b241`.
O checkpoint aprovado acima continua sendo evidência de seu SHA, não dessa composição nova.

Passaram 26 testes focados (143 asserções) de formulário/rotas de confirmação, retorno do login,
captura de checkpoint e diário. O lote de integração permaneceu aberto durante a requalificação
remota desse conjunto, concluída no registro seguinte. Não houve implantação.

## Fechamento final qualificado (d262895e93)

Código: `d262895e93555af5977497b90345bc2525e78263`, com staging até `a395dd944b`.
[CI completo 48614176654](https://github.com/informach/sistema-zero/actions/runs/48614176654):
30 grupos aprovados na primeira tentativa, sem falhas ou cancelamentos; apenas o deploy foi
pulado pela condição da branch. Os 13 checks automáticos do PR também passaram nesse SHA.
Passaram novamente banco completo (incluindo Members, Pensa com API/SQL reais e Auth), tipos,
serviços, orçamento do Estúdio, cenários do Molda, Kids e todos os grupos Chromium/Firefox/WebKit.
Inclui a composição com as correções mais recentes de sessão e checkpoint da outra frente.

Conferência final: nenhuma correção nova de staging pendente, diff-check aprovado e árvore
limpa antes deste registro. O escopo das quatro ferramentas e das exceções comerciais da
equipe foi preservado; os seis lotes e suas revisões estão concluídos. As evidências do review
das 28 apresentações, isolamento, retenção, instalação e identidade visual permanecem acima.

O commit posterior a esse SHA altera somente este relatório de fechamento, sem mudança de
código ou testes. Entrega no PR #340 para staging; nenhuma implantação nesta frente.
