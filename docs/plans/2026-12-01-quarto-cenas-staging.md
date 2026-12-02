# Quarto, cenas e paridade de código — 01/12/2026

## Escopo e regras

Concluir a revisão e publicar o quarto/editor existente e os troféus; retirar as cenas comprovadamente sem uso; manter a staging com todo o código da produção. Arquipélago V2 e publicação de cursos continuam nas etapas de conteúdo. Campanhas, certificados, Jornada4 e distribuição Python são preservados.

Builds, instalações, compiladores, testes, renderização e geração de modelos executam somente no GitHub. O checkout principal permanece preservado com54 commits locais da outra frente e alterações editoriais/certificados. A integração limpa está em C:/Users/tocha/projects/sistema-zero-staging-parity; não publicar os54 commits por acidente ao usar o checkout principal.

## Concluído: R2 e arte

- Catálogo fonte2ef1fcd8857938b4a82e75e32626a77a91fc72fb, byte a byte idêntico; SHA-256 ce7fa06ccdd919addd692a1b288fb654504251c5782f7a9b51e6a3f873c0c63d.
- Workflow46705622416 aprovado:6.693 arquivos por bucket, dez novos enviados em cada um (9GLB+1WebP), hashes dos novos conferidos por GET; sem sobrescrever ou excluir objetos.
- Buckets privados testes-privado e comunidade-sistema-zero-privado. Oito troféus menores e vitrine vazia; cinco outras peças tiveram metadados de apoio atualizados.
- Artes-3D integrado à main pelo PR1, merge3f9f28ce47ad8220c1f233e22b8c01e6605fac54; commit de origem3b870ed773f71399ddcf5796cb588453f18a47bb preservado.
- Secrets temporários, chave de deploy temporária e cópias privadas removidos. Credenciais permanentes do serviço não foram revogadas.

## Concluído: paridade de código na staging

PR311 integrado em30e620cb44a0235244012026ef2c50c57d13033f, preservando a ponta concorrente fab39d4f4. O código da candidata de produção edb66a8c8 é ancestral desse merge. Certificados/autoria/modelos da produção e todo o quarto revisado estão na staging; isso confirma código, não deploy.

Foram preservados os serviços extraídos e a linhagem oficial de migrations de Famílias/Escolas. A conciliação corrigiu declarações duplicadas de rotas, fixtures de modelos e sessão e restaurou o seletor das cenas no harness.

Provas:46740802558 aprovou Core/Members tipados,3.070 testes Members e3.502 Shell; skips opt-in SQL registrados à parte. O único erro de tipos restante, em um fixture que aceita UUID inválido, foi corrigido e conferido em46742357543 (Shell tipado e4 testes). Contratos/estilo da mudança de orçamento do CI aprovados em46741711700. Navegador:28 ensaios promovidos aprovados em46732880238. O CI canônico da staging30e620cb é46743608865 e permanece sujeito às alterações/deploys da outra frente.

## Em andamento: promoção do quarto

PR310 integrado à main em63db485727d292951e28558aabe705788960b3ce às21:49UTC, árvore755fd20e8cbf8e635daa5ec9b35134a6ffdf99b4 idêntica à candidata edb66a8c8d67a2f2e0e6249736dfb79a39347138. CI integral46741231348 aprovado nos17 grupos de validação; plano Railway46741231263 aprovado e vazio. Onda canônica Members/Auth46753133796 aprovada, barreira publicada na Jornada4. Members85c6e52c e Auth7c06dd86 saudáveis; predecessores retirados pelo controlador.

A revisão conserva todas as instâncias existentes, inclusive troféus repetidos antigos, e recusa novas cópias contra a revisão persistida. Corrigidos: referencial e atributos do arraste, câmera com dois toques, limpeza de listeners ao retirar a peça, cancelamento de troféu pendente, troca de área/peça, limite real de parede, altura de peça apoiada, escolha do troféu no quarto atual e desfazer vitrine+troféu em um só gesto.

Provas remotas:178 testes e seis consumidores tipados, com build do cliente (46720918526); cinco percursos de navegador antes/depois,120 assets privados verificados e nenhuma escrita no R2 (46725290978);583 testes de regressão e controle de CI/CD (46726157899). A leitura inicial de produção encontrou10 casas/218 instâncias; será repetida após o backend, sem escrever dados.

O teste de hidratação foi dividido por cena, conservando41.888 asserções e cinco segundos por caso (86 testes em46733818825). O lote Chromium3 atingiu o orçamento global de30min após136/166 casos aprovados, com cerca de9min de preparo e nenhuma asserção falhada. O job passa a40min; prazos individuais/cobertura/gates preservados,403 contratos aprovados em46740779899. A rodada antiga foi encerrada como substituída após a nova ficar registrada.

Aceite readonly pós-backend às22:00UTC:10 casas e218 instâncias; zero instâncias removidas, atributos preenchidos alterados, casas inválidas ou rejeições de salvamento sem mudança. Fingerprint persistido01c89f3c16839764682bf2308f49a93d idêntico ao inicial, nenhuma escrita. O primeiro probe estrito sinalizou18 diferenças; eram apenas materials={} omitidos. A função reconciliadora anterior d31741126 e a nova63db485727 têm corpo idêntico desconsiderando comentários/espaços. O recibo qualificado registra explicitamente as18 normalizações vazias; posições, rotações, materiais preenchidos, apoios, comportamento e IDs continuam integralmente comparados.

Onda46755049086 aprovada: Arquipélago API seguido de Kids, Comunidade e Admin, todos saudáveis e predecessores retirados pelo controlador. Fonte63db485727. Aceite de navegador: o Construir da Comunidade abriu e selecionou a vitrine nova, sem colocar peças, com zero erros de console; avisos de depreciação Three/physics e trilhas Luz do avatar registrados. A aba de teste foi fechada após o percurso para não manter o jogo rodando.

**Aceite Kids pendente por cache CORS, identificado após a implantação.** Ao abrir Meu quarto depois da Comunidade no mesmo navegador, modelos/texturas redirecionados ao R2 reaproveitaram respostas com Access-Control-Allow-Origin da Comunidade. O probe padrão falhou com TypeError; o mesmo GET com cache=no-store retornou200. Isso é diagnóstico, não a solução adotada. A correção integra a origem à query antes da assinatura e mantém estabilidade dentro de cada app, sem abrir o bucket ou alterar permissões CORS. A revisão cors=1 dos endereços autenticados invalida os302 antigos guardados no browser. Avatar usa o mesmo emissor e recebe a mesma correção.

Prova inicial com o R2 real46760035873 aprovada: URLs distintas, GET200 e Allow-Origin correto para os dois domínios, Vary:Origin e nenhuma escrita. A candidata combinada com a limpeza usa a produção63db485727 como base e será qualificada por consumidores em runners separados e navegador; operador8b62abf58. Secret temporário MORADA_CORS_R2_AUTH_20261201 removido após a qualificação; credenciais permanentes preservadas. Não considerar o quarto integralmente aceito antes de repetir o Kids após a correção.

## Em andamento: limpeza de cenas

Fonte editorial analisada:84 manifestos atuais da staging984273ef. Retirar29 cenas nativas,3 quizzes e seus50 comandos exclusivos. Manter52 cenas (50 previstas+copy-vs-original e lives por uso real),67 previsões, as8 cenas novas do Meu Jeito e suas24 previsões.

A candidata de produção conserva seus63 manifestos, atualizando8 do Meu Jeito e as duas aulas do Jardim, que citavam cenas retiradas. Os21 manifestos novos e as demais alterações editoriais permanecem na staging; nenhum curso será importado/publicado por esta execução. O inventário completo84 continua sendo a base da decisão de preservar/remover.

Retirada de módulos, ações, catálogos e controles em C:/Users/tocha/projects/sistema-zero-cenas-limpeza. O leitor conserva os campos necessários dos estados já guardados, sem manter os recursos antigos na autoria. A rodada46749554644 aprovou os quatro consumidores em tipos,28 percursos de navegador,3.480 testes Core,3.005 Shell e2.512 Members. Admin teve1.115 testes aprovados e uma expectativa antiga: a opção selecionada é shield:45, não um campo numérico value=45. A correção confere diretamente o HTML real renderizado pelo componente. O relógio preciso do Farol permanece, pois tem consumidor ativo; o helper antigo sem função foi retirado.

A revisão posterior encontrou schemas HTTP antigos ainda declarados, dois comandos retirados em declarações mistas e seis conexões exclusivas com tratadores no motor. A retirada foi estendida a essas entradas, com sete provas HTTP de rejeição e uma prova de que toda conexão ainda tem cena consumidora. Qualificação46757646284, operadorbeacf1d44: quatro consumidores em tipos,10.120 testes (3.480 Core,3.005 Shell,2.519 Members,1.116 Admin) e28 percursos de navegador aprovados. O workflow ficou vermelho somente por duas listas JSON que precisavam de formatação; correção aplicada. Skips opt-in:805 Members,4 Shell,1 Admin. Declarações privadas sem consumidores também estão sendo retiradas, preservando leitores de estados guardados.

A candidata integrada inclui a correção CORS descoberta no aceite. Em46761450174, os quatro consumidores passaram em tipos; Core3.545, Members2.524 e Admin1.116 testes aprovados. Shell3.016 aprovados e uma expectativa antiga da URL da miniatura, corrigida para a revisão CORS e repetida com19 testes aprovados em46762990532. O estilo integral passou. O navegador não começou por tentar resolver Playwright na raiz; repetição exclusiva46762226988 usa o workspace instalado e a mesma fonte qualificada. Não repetir os compiladores e suítes já aprovados por essa falha de preparo do navegador.

Tipos/suítes usam runners separados de16GB, com um compilador por runner, reduzindo a espera sem processos pesados locais. O CI integral e o plano de produção da árvore final continuam obrigatórios. Rodadas anteriores com tipos/expectativas falhados não são contadas como aprovação integral; a checagem estreita46757091434 foi encerrada como substituída, sem deploy.

Consulta readonly repetida às22:15UTC em produção e staging:297/304 cursos, zero referências aos32 IDs retirados, nenhuma mudança nos metadados/cargas comparados, nenhuma escrita e nenhuma truncagem. Produção já está no backend63db485727; staging implantada ainda é d560c24ac, embora a branch tenha avançado. Recibo local current-usage-gate.json. Sem PR/deploy desta candidata parcial e sem edição/publicação de cursos.

Antes da promoção: concluir tipos/suítes dos quatro consumidores e navegador na fonte final; repetir consultas readonly com recusa de truncamento; CI integral e plano Railway; integrar o mesmo código na staging; controlador de produção e aceites. Plano específico:2026-12-01-limpeza-de-cenas.md. Dados e artefatos privados em .cache/scene-cleanup-20261201 e .cache/morada-trofeus-20261201.

## Atualização: candidata integrada e bloqueio restante do CI

PR312, candidata bac923e7b0ad2d968717310e1acc4b609a571253, reúne limpeza e correção CORS sobre a produção63db485727. O mesmo código já foi integrado à staging pelo PR313, merge71f5c5c716f05013baffc1b0177b7b9f383a5002; avanços posteriores da outra frente devem ser preservados. O plano Railway46764119711 passou vazio.

Prova de navegador real46764390386 aprovada: Comunidade → Kids → Comunidade → Kids, cache habilitado, GET200 nos quatro acessos, conteúdo idêntico (3.588 bytes), origem correta, assinaturas distintas entre apps e estáveis no mesmo app. Nenhuma escrita no R2. O ensaio confirma a correção candidata, ainda pendente de promoção. O secret temporário foi excluído.

CI canônico46764119675 bloqueado por fixtures de cenas retiradas nos testes Kids: falha em typecheck-2 e, por consequência, no build usado pelo E2E Kids; o agregado ci foi barrado pelo gate de tipos. A cobertura genérica de HUD, acessibilidade dos controles, toque e relógio está sendo migrada para cenas mantidas. Apenas testes exclusivos das cenas retiradas serão eliminados. Qualificação completa Kids46766961719 executa no GitHub: tipos, suíte e estilo. Sem processos pesados locais, reintrodução de cenas ou redução dos gates. Após a correção: novo CI integral, paridade com a staging atual, promoção canônica e repetição do aceite no navegador publicado.


### Cobertura Kids atualizada

Qualificação46768137826 aprovada: tipos Kids, suíte completa1.723 testes/9.659 asserções e estilo integral. A rodada46766961719 tinha1.722 aprovados e uma contagem antiga de conexões: agora o teste exige exatamente13, contando duplicatas entre cenas, e continua verificando todos os controles abertos/fechados e seus motivos acessíveis. Fixtures genéricos de HUD, escolha de valor, slider, indicador de tempo e tamanho de toque usam cenas mantidas. Testes exclusivos das cenas retiradas e o módulo de testes inteiramente aposentado foram removidos. Sem aliases, reabertura dos IDs antigos ou exclusões de gates.

O CI integral anterior46764119675 terminou com os14 demais grupos aprovados; typecheck-2 e E2E Kids falharam pelos fixtures retirados e o agregado ci foi barrado pelo gate de tipos. A nova candidata corrige esses fixtures e precisa passar uma rodada integral nova antes da promoção. A prova CORS de navegador46764390386 passou; o aceite publicado ainda será repetido após o deploy.


### Candidata final e paridade confirmada

PR312 atualizado para9abf2a3f7d7216172616a59ac6e46ff61aed5cf6, árvore323104bd1def09747946774310e678fb52591834. CI integral46769361177 em execução. Plano Railway46769361183 aprovado, zero mudanças e nenhum passo destrutivo.

PR314 integrado à staging em611f1a1d75f00643e2a3804c2755f33b2d3e4e20, preservando a frente concorrente e5017b870. O código e os testes Kids da candidata já estão na staging antes da promoção. Migrations e manifestos dessa staging ficaram inalterados pela integração. A única diferença no conjunto de cenas é o fixture editorial existente:51 manifestos no escopo do teste produtivo e70 na staging; textos/asserções restantes são idênticos. Nenhuma publicação de cursos.


### Última validação integral: ajuste de teste editorial

CI46769361177 concluiu16 grupos especializados e o passo de testes web/serviços com sucesso. O grupo geral falhou em um único teste do Studio: toolboxRestrict ainda esperava zero objetivos do projeto no Meu Jeito antigo. Os oito manifestos novos contêm objetivos válidos; eles não serão revertidos. A staging25ddf8361 já tem a prova correta: quatro aulas de Estúdio com os blocos exigidos disponíveis na paleta e quatro aulas de Pinta sem objetivos de Estúdio. A correção está sendo qualificada no GitHub antes de uma nova rodada integral; não há promoção desta candidata vermelha.

O preparo de mídia terminou após downloads lentos do mirror Ubuntu EC2: um pacote de13,6MB levou212s entre registros. O diagnóstico auxiliar46775502593 foi encerrado quando o CI principal avançou. Nenhum timeout/gate foi relaxado, e nenhum processo pesado rodou localmente.


### Correção do teste do Studio qualificada

Workflow46778584607 aprovado:1.363 testes Blockly em114 arquivos,41.417 asserções, tipagem e estilo do Studio. A correção existente na staging foi copiada byte a byte; os oito manifestos Meu Jeito usados pela prova são idênticos nos dois ramos. Commit96f5fc5d331c565892c08e39ff2ff070d85d78b0 altera somente toolboxRestrict.test.ts, sem mudança de runtime ou conteúdo. CI integral46779384119 e plano46779383942 iniciados na árvore4aa4916dfafff4a67dbd74a7e30ca84b59c6fae4.

A staging25ddf8361 já contém todo o runtime da base9abf2a3f7 e o arquivo corrigido do Studio; também conserva as asserções extras e a limpeza de helpers da outra frente. A paridade será conferida pelo ancestral de runtime e pelo blob exato desse único teste adicional, sem adiantar um merge vazio durante a janela de CD concorrente. O merge de metadados/documentação pode acompanhar o encerramento após a janela. Nenhuma funcionalidade produtiva fica ausente da staging.


### Estado atual: fontes e derivados sincronizados; qualificação pendente

A prova dirigida46783709059 confirmou25 falhas de autoria: os manifestos novos ainda conviviam com o gerador e roteiros antigos. O CI46779384119 foi encerrado sem promoção após esse diagnóstico. A prova complementar46780058842 aprovou a suíte completa do Studio e parou nas convenções dos manifestos; o trecho SQL não chegou a executar.

Sincronizados101 arquivos da staging6bc2e4312: fontes, roteiros, vozes e derivados dos dois cursos existentes Meu Jeito e Jardim, suas dependências de autoria e o teste editorial do Studio. Retirados os geradores/dados antigos substituídos. O corpus continua com63 manifestos,51 no escopo da QA: dez manifestos atualizados (oito Meu Jeito e as duas aulas do Jardim), sem incorporar os21 manifestos adicionais da staging. O validador conserva51 no inventário e a prova genérica não importa os cinco Poderes ainda ausentes de produção; as asserções aplicáveis foram preservadas. A regra Pinta permite confirmação posterior somente pela entrega atualizada do mesmo workspace na mesma aula.

Qualificação abrangente46786756384 no GitHub: manifestos, falas, roteiros, toda a autoria, estilo integral, Core, Blockly e tipagem do Studio. Nenhuma importação/publicação de curso ou escrita em dados reais. Depois de aprovada: nova candidata e CI oficial integral, paridade de código, promoção canônica, preservação das casas e aceite real dos modelos no navegador com cache normal.


### Autoria qualificada e integrada à staging

Qualificação46788204728 aprovada integralmente:1.022 testes de autoria/136.167 asserções,3.545 testes Core/201.762 asserções,1.369 Blockly/41.505 asserções e tipagem do Studio;51 manifestos válidos, zero avisos,305 clipes em63 aulas, zero erros de roteiro, falas conferidas e estilo integral. Os188 arquivos incluem as dependências e recursos necessários à geração nova. Dois snapshots de projeto foram apenas formatados, com JSON idêntico à staging; nenhuma exclusão de formatação foi adicionada.

A prévia independente do Jardim, seu quiz, arte gerada, exportação e comandos antigos foram retirados: oito arquivos e o teste exclusivo da prévia, preservando as verificações das duas missões atuais. Essa retirada passou na staging em46787666381:1.232 testes/311.790 asserções, manifestos, falas, roteiros e estilo. PR315 integrado em77c270ea931fbb7b57e5b4e8d7970e4accb50435; a integração local limpa está no worktree sistema-zero-staging-parity. Frentes concorrentes preservadas.

Conferidas as188 fontes contra essa staging: apenas o inventário51/70, cinco cursos ausentes de produção na prova genérica e a formatação dos dois snapshots diferem. Os dados e o código funcional são os mesmos. Faltam o novo CI canônico17/17 e plano vazio, promoção em ondas pelo controlador, prova readonly das casas/uso e aceites publicados. Nenhum curso importado, editado ou publicado; nenhum teste pesado local.


### CI canônico: inventário derivado de repertório

A candidata7af52355d iniciou CI46788949647; plano46788949662 aprovado e vazio. O grupo Arquipélago encontrou uma diferença no inventário derivado docs/desafios-do-jogo/repertorio-local.json: a lista de blocos da fonte Meu Jeito ainda era a anterior. A geração está sendo repetida no GitHub em46789418710, com recusa de qualquer mudança fora dessa única fonte; o job canônico completo do Arquipélago foi preservado. Contratos/API e bancos passaram após a regeneração; as verificações restantes continuam. Os demais grupos do CI oficial seguem para detectar outras pendências antes da candidata seguinte. Sem enfraquecer asserções nem alterar desafios/cursos publicados.


### Repertório derivado corrigido e qualificado

Prova46789418710 aprovada com o job canônico completo do Arquipélago:274 testes de contratos,318 API,72 banco e2.206 cliente; tipos/build e navegador reais aprovados, incluindo IndexedDB, conflito, duas abas, física pausada e construção com confirmar/cancelar/desfazer. O inventário foi regenerado no GitHub: somente a fonte Meu Jeito muda (11 linhas acrescentadas/9 retiradas),128 atividades preservadas e relatório Markdown idêntico. SHA-256 do JSON: dab6c455d546ee373ead28f2fce9aa1b5d261a1e19f8c6c63a67a31c4ce55df6. A fonte correspondente já é idêntica na staging.

O CI46788949647 da candidata anterior mantém a falha desse inventário; os quatro grupos de tipos, Python, Windows, macOS, WebKit, Firefox e imagem Members já passaram. A correção exige nova rodada integral na fonte atualizada. Uma prova independente do grupo geral com todos os passos canônicos também foi iniciada, sem autoridade de publicação; ela não substitui o CI oficial. Nenhum teste/gate enfraquecido ou processo pesado local; nenhuma publicação de curso.


### Banco real: correção do isolamento dos fixtures

O CI46790493784 aprovou16 grupos, todas as suítes web/serviços e Studio, autoria e verificações anteriores ao banco. O grupo geral falhou nos testes DB Members; a prova antecipada46790287667 reproduziu duas causas: reutilização de kids_journey_ci por três suítes (a conexão anterior ainda aparecia no servidor) e um fixture de restauração com sort_order3 já ocupado pelo bloco Molda.

Correção em qualificação no GitHub: cada uma das três suítes deriva um banco próprio do URL descartável validado; entradas explícitas inválidas continuam falhando e a proteção contra clientes conectados permanece intacta. A restauração usa a posição livre5 e a mesma unicidade parcial dos blocos ativos, já corrigida na staging. Nenhuma asserção, timeout ou trava de segurança removida, nenhuma mudança de runtime e nenhum banco real de usuário acessado. A sequência canônica completa de banco, inclusive Pensa, comercial, Helpdesk, Marketing e Auth, será conferida antes da próxima candidata. A primeira prova parou somente numa formatação de linha, já corrigida; não executou SQL.


A prova46798344203 passou os casos corrigidos de Jornada, recusa de cliente conectado e restauração por account_id. Ela parou em10 hooks de outras suítes porque o operador isolado não tinha incluído os três bancos de apoio criados antes no CI canônico. O operador foi corrigido para executar toda a seção canônica SQL, desde Fiscal, com todas as criações de bancos e pré-requisitos. Nova prova46799385324; a fonte dos quatro fixtures permanece940377193214108c23fa41eaa375d84e2e3d8a20, com estilo/tipos aprovados. Nenhum ajuste no workflow oficial.


### Fixtures qualificados em banco real

Prova46799385324, na fonte940377193214108c23fa41eaa375d84e2e3d8a20: estilo/tipos dos quatro fixtures e a suíte completa de banco Members passaram; Fiscal, Payments, Messaging e entregas Python também passaram. Três suítes usam bancos descartáveis próprios e preservam a recusa de clientes conectados. O fixture de restauração ocupa a posição livre5 e exige a unicidade real dos blocos ativos. Nenhuma asserção, timeout ou proteção removida; nenhuma mudança de runtime ou escrita em dados reais.

A prova isolada parou depois na abertura do Pensa, porque precisava do Chromium exato daquele pacote; sua tipagem passou. O operador terá esse preparo e repetirá toda a seção SQL restante. Isso não altera o workflow oficial. A candidata anterior99042dafc passou os16 grupos especializados e todas as suítes gerais anteriores ao banco. Somente os quatro fixtures e os recibos/planos mudam agora; será exigido CI oficial integral novo e plano vazio na fonte final, antes do merge e controlador de produção.
