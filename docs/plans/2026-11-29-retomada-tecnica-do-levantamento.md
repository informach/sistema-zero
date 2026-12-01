# Retomada técnica do levantamento original — código primeiro

<!-- current-technical-state -->

**Fechamento técnico confirmado após a retomada.** CT01–CT05 estão concluídas em produção. Conferência final dos gates existentes e dos oito serviços: seis promovidos saudáveis emd726d4cd, seis predecessores retirados e duas campanhas preservadas na fonte5400ea1d. As listas antigas dos oito subplanos CT03 foram reconciliadas com essas provas; nenhum novo deploy ou teste pesado foi iniciado nesta retomada. [Recibo consolidado](../qa/levantamento-tecnico-2026-11-30/fechamento-codigo-producao.json). O próximo trabalho funcional do plano depende de conteúdo (LG03), mantendo Arquipélago/LG10 por último. A staging pertence à frente Famílias e Escolas ainda em execução; sua preservação e o espelhamento posterior dos certificados ficam registrados separadamente.



**Estado atual — 30/11/2026:** CT01–CT05 e o código novo dos certificados estão em produção. A [PR307](https://github.com/informach/sistema-zero/pull/307) foi integrada em `d726d4cd4b6d3e379eab9fb0557f6d479922dfb7`, com árvore idêntica à candidata51b aprovada em 13/13 grupos oficiais, 11/11 dirigidos, configuração e equivalência. As três ondas canônicas passaram: [Gateway](https://github.com/informach/sistema-zero/actions/runs/46511036507), [Members/Auth e Comunidade/Kids](https://github.com/informach/sistema-zero/actions/runs/46512190949), [Admin por último](https://github.com/informach/sistema-zero/actions/runs/46515498240). Os seis serviços novos estão saudáveis e os seis predecessores foram retirados. Há um único escritor novo ativo; leitores históricos permitem abrir e recuperar materiais anteriores.

Campanhas preservadas: 119 arquivos idênticos e dois arquivos compartilhados com acréscimos exclusivos dos certificados, sem remoções. Funnel e Referrals continuam na fonte comercial5400ea1d. Jornada permanece na versão4 e a distribuição Python6c99885a… continua única e inalterada. O [aceite publicado](../qa/levantamento-tecnico-2026-11-30/ct03-certificados-aceite-publicado.json) confirmou as rotas novas, a recusa de modelos inexistentes e os três exemplos restritos à equipe.

**Primeiro curso: Frustrações.** Já publicado em produção com **1 hora**, o fundo enviado pela usuária, Helena pela empresa e Vivianne Lima C. Moura como ministrante, formação e CRP. Somente o bloco do certificado foi alterado; vídeos, demais blocos, seções e metadados foram preservados. Nenhuma emissão, revogação ou concessão de progresso foi realizada. [Recibo de produção](../qa/certificados-2026-11-30/primeiro-curso-producao.json). O [PDF com as URLs efetivamente publicadas](https://github.com/informach/sistema-zero/actions/runs/46519935012) passou no GitHub; a imagem foi conferida visualmente, com1hora e ambas as assinaturas legíveis.

**Pendente deste curso:** aplicar o mesmo ajuste na staging e reconciliar seus materiais canônicos. Members e Admin da staging ainda servem8ad59ead, anterior aos novos campos. A outra sessão está concluindo Famílias e Escolas nessa branch; sua entrega deve ser preservada. A sincronização automática de main para staging46510795544 encontrou conflito e não alterou a branch. Não copiar a produção por cima dessa frente nem mesclar os journals de migração sem reconciliação explícita. [Plano dos certificados](2026-11-30-certificados-producao.md).

Toda instalação, teste, build, geração e renderização pesada permanece no GitHub. A aba original do Pinta foi preservada. LG03 e demais conteúdos ficam na fase final; LG10/Arquipélago permanece por último.

**Segundo curso: Transformando o vilão em aliado.** Publicado e verificado em produção com **2 horas**, Júlio Felipe pela Informach e Helena Oliveira como ministrante, formação Engenheira de software. Fundo corrigido a pedido da usuária com referências oficiais de Helena/Dedé e tela adaptada de uma captura real do Estúdio/Farol; PDF aprovado no GitHub46533824241 e inspecionado visualmente. Curso e aula comparados integralmente: somente carga e certificado alterados; vídeos, presente e demais conteúdos preservados. [Recibo](../qa/certificados-2026-11-30/vilao-producao.json). Staging dos dois certificados aguarda a conclusão da outra sessão, confirmada pela usuária; produção está concluída.

**Certificado emitido: carga corrigida.** O registro apontado pela usuária guardava1hora por ter sido emitido antes da edição do curso. Corrigido somente seu snapshot para2horas, preservando série/datas/demais campos; validação pública confirmou2horas. Nenhum outro ativo do curso permanece com1hora. [Recibo](../qa/certificados-2026-11-30/vilao-carga-corrigida.json).

<!-- /current-technical-state -->

Atualizado em 29/11/2026 por orientação da usuária: recuperar as funcionalidades apontadas como incompletas no levantamento que originou o plano, terminar implementação e integração e publicar em produção. LG03, curadoria de exemplos, construção do Arquipélago e demais entregas dependentes de conteúdo ficam para o final; LG10 por último.

Este rastreio complementa o [plano gradual](2026-11-23-plano-de-liberacao-gradual.md). Os lotes encerrados conservam seus resultados. Uma lacuna que ficou fora do aceite de um lote precisa de tarefa própria; o encerramento do lote não encerra essa lacuna.

## Fontes e conferência

- [Relatório original](../../.audits/review-7-dias-2026-11-23/relatorio.md): 21 frentes do recorte de 16–23/11.
- [Matriz ampliada](../../.audits/review-7-dias-2026-11-23/limitacoes-e-liberacoes.md): limitações de integração, liberação, regras e conteúdo.
- [Inventário ampliado](../../.audits/review-7-dias-2026-11-23/inventory-expanded.json): 1479 commits, todos alcançáveis a partir da main atual. Isso comprova integração da linhagem, não ativação de funcionalidades nem implantação de todos os serviços.
- [Inventário incremental LG02](../../.audits/review-7-dias-2026-11-23/inventory-lg02-followup.json): inclui entregas posteriores ainda fora da main e promoções seletivas.
- Baseline conferida em 29/11 — main e Community/Kids: `f45209fca800525e6e819ce1102ead68dc14278d`. Admin, Auth, Members, Gateway e Hub: `7fe1073a8f918782aa55369b885a5bfe5d4441fe`.
- Metadados de deployments e nomes das variáveis consultados somente para leitura. Nenhum valor de segredo foi solicitado ou registrado. [Recibo desta conferência](../qa/levantamento-tecnico-2026-11-29/recibo.json).

A ausência de um commit na main não basta para declarar ausência de funcionalidade: a rolagem do quarto, por exemplo, recebeu implementação equivalente em uma promoção seletiva posterior. Os casos abertos abaixo também tiveram o código conferido.

## Fila de código e publicação

| Ordem / ID | Funcionalidade | Lacuna confirmada | Trabalho restante |
| --- | --- | --- | --- |
| CT01 — publicado e aceito | Criança editar o apelido público | Publicado em 385ea6a9a; renovação de sessão e preservação do nome privado; CI 13/13 | Aceite Kids concluído em 30/11: edição, recarga e restauração do apelido |
| CT02 — publicado | Gerador de voz com concorrência adequada | Concorrência 4 e lote 12 publicados; complemento PR306/main 6e5a593af, onda Admin 46361916726 | Conservar cache e retomada; sem produzir aulas |
| CT03 — publicado e aceito | Pinta regional nos blocos de aula | Fonte d726d4cd; 13 oficiais e 11 dirigidos aprovados, três ondas concluídas e seis predecessores retirados | Conservar o escritor único novo e os leitores históricos; conteúdo e Arquipélago aguardam a fase final |
| CT04 — publicado para equipe e aceito | Exemplos grandes atuais para a equipe | Origem ativa em Community/Kids 385ea6a9a; equipe HEAD 200, anônimo 401 e aluno autenticado 404 nos três arquivos | Conservar restrição de equipe; curadoria e abertura ao aluno são conteúdo futuro |
| CT05 — publicado | Medidor canônico de texturas | Publicado em 385ea6a9a com artefato fe7d6802 qualificado por 95 s no GitHub; cobertura completa de 4/4 texturas e 83.888.132 bytes lógicos ao final | Conservar limites: cobertura desconhecida não aprova; resultado lógico final não é pico, VRAM física ou promessa de desempenho geral |

CT05 é um achado técnico posterior, registrado no QA da LG09; não é apresentado como achado da coleta original. A LG09 permanece concluída no escopo simulado aceito. CT04 entrega somente a infraestrutura e os exemplos atuais para a equipe; não cria cursos ou jogos ampliados.

## CT01 e CT02 — integrar o código que já existe

- [x] Ler a implementação da staging e seus contratos completos; comparar com as versões efetivamente publicadas.
- [x] Preparar uma candidata isolada que preserve a main e o trabalho concorrente necessário, sem promover a staging inteira.
- [x] Conferir o apelido público de 2–40 caracteres, papéis, troca de perfil, resposta/renovação da sessão e preservação de nome privado e certificados.
- [x] Qualificar o gerador com fornecedor simulado e HTTP reais em ambiente descartável: concorrência máxima, respostas 429, cache parcial, retomada e duração da rota. Não usar conteúdo real de aulas nem gerar cobranças no provedor para esse teste.
- [x] Executar testes, tipos, builds e CI nos workflows GitHub apropriados para a onda principal (13/13).
- [x] Fazer o merge protegido e a promoção canônica da onda principal, preservando campanhas, configurações e Python ativo (PR305 / 385ea6a9a).
- [x] Registrar fontes/deployments e concluir a onda canônica com retirada dos predecessores (46349972183).
- [x] Concluir aceite de editar/reabrir o apelido no Kids e o acesso autenticado não equipe: edição/recarga/restauração pelo UI e três HEAD 404 em 30/11. Recibo ct01-ct04-aceite-producao.json.
- [x] Publicar o complemento de orçamento da voz: PR306 integrado em 6e5a593af; lote 12 e concorrência 4, CI 13/13 e configuração aprovados, onda Admin 46361916726 concluída.

## CT03 — terminar a funcionalidade, antes de preparar conteúdo

Não basta retirar a recusa do teste ou trocar o armazenamento por outro. O host e os contratos de rascunho/entrega precisam transportar um documento regional completo e suas dependências sem perda.

- [x] Inventariar fronteiras Admin → configuração do bloco → PintaLesson → persistência do bloco → rascunho da conta → entrega/revisão → retomada.
- [x] Reutilizar leitor, escritor, capturas e persistência regionais existentes. Manter um único caminho novo de autoria, com leitura compatível para os dados anteriores.
- [x] Preservar isolamento por bloco, perfil e público; idempotência, referências às peças/mapas e confirmação antes de substituir dados locais.
- [x] Qualificar tamanho, versões, integridade e leitura em outro contexto sem dados locais, sem ampliar tetos apenas para fazer o caso passar.
- [x] Exercitar conflito entre abas, falhas de gravação, página antiga e recuperação, preservando rascunhos e entregas existentes.
- [x] Provar por fixtures técnicas criar/abrir → editar → salvar na conta → reabrir → entregar → retomar. Não editar aulas reais nem conceder progresso.
- [x] Atualizar os testes que hoje documentam a recusa somente após a integração completa; manter contraprovas de documentos incompatíveis.
- [x] Executar CI, integrar, publicar e registrar aceite técnico. Publicar aulas que usem a capacidade continua na LG03, ao final.

## CT04 e CT05 — concluir a entrega técnica dos exemplos

- [x] Conferir o manifesto e os hashes dos exemplos atuais já qualificados; aproveitar os artefatos existentes quando forem os mesmos, sem repetir builds pesados sem motivo.
- [x] Preparar e publicar a origem técnica e a configuração declarada, preservando autorização e integridade pelos caminhos existentes.
- [x] Corrigir a contagem no medidor canônico, incluindo samplers compilados, fundo/ambiente, sombras, deduplicação, tipos e mipmaps; expor limites de cobertura em vez de aprovar zeros parciais.
- [x] Provar no GitHub arquivos e papéis autorizados/recusados, formatos/hashes e exemplos atuais. Em produção, equipe da Comunidade com HEAD 200 e anônimo Kids 401.
- [x] Completar o aceite autenticado Kids/aluno em produção: três HEAD 404, sem corpos e sem executar mundos, em 30/11.
- [x] Usar workloads remotos para a medição; nenhuma página pesada iniciada na estação compartilhada.
- [x] Publicar código/configuração compatíveis e verificar o caminho real em produção por HEAD, sem baixar os arquivos.

## Rastreio das 21 frentes do relatório

| Frente original | Situação reencontrada | Encaminhamento |
| --- | --- | --- |
| Studio clássico | Prévia isolada entregue pela LG07 | Conservar fonte/recibos; não reabrir a liberação |
| Investigar, Desempenho e Meus testes | Implementações integram a fonte; correções da revisão foram entregues na LG01 | Preservar capacidades por linguagem, motor e aula; não inventar um debugger universal |
| Zappy com contexto do jogo | Integração incluída no recorte que alcança a main | Preservar acesso/créditos/capacidades; nenhuma lacuna específica adicional foi demonstrada nesta conferência |
| Studio Pro | Execução leve e compilador hospedado integram a fonte e as provas de runtime | Preservar seleção automática; não tratar compilação remota de projetos incompatíveis como funcionalidade ausente |
| Histórico do Pro | Histórico local existente | Manter 50 versões/20 MiB conforme decisão da usuária; nuvem é melhoria futura, não pendência de liberação |
| Python | Distribuição única, leitores de cenários, relevo e regiões entregues na LG06/LG08 | Preservar a distribuição ativa exata; não criar outra promoção duplicada |
| Salvamento do Studio | Caminho regional/manifesto selado implementado e qualificado nas LG04/LG05 | Manter leitor, escritor e reabertura já entregues; distinguir o bloco de aula CT03 |
| Nuvem e recuperação do Pinta | Gravador causal único e formatos novos entregues pela LG05 | Preservar dados, recuperação e permissões; não restaurar o gravador substituído |
| Criação de mapas no Pinta | Oficina e editor regional existentes | Preservar os modos focal e avançado; a integração regional de aula continua em CT03 |
| Mundo gigante do Pinta | Documento regional completo integrado no bloco da aula pela CT03; autoria, conta, entrega, recuperação e destinos qualificados | **CT03 concluída em produção**; criar/publicar aulas permanece na fase de conteúdo |
| Formatos e motores do Pinta | Regras/projeções e destinos entregues na LG05 | Preservar compatibilidade; tetos e formatos não implicam capacidades ilimitadas |
| Molda Cenários 3D | Aberto aos alunos com Molda e qualificado em JS/Python pela LG06 | Conservar regra; Arquipélago continua restrito à equipe |
| Histórico/publicação dos cenários | Percursos da LG06 concluídos, incluindo conta/reabertura/retrato | Conservar recibos; autoria do mundo do Arquipélago é uma entrega de conteúdo separada |
| Mundos grandes no jogo | Exemplos atuais qualificados por simulação na LG09 | **CT04 — entrega técnica para equipe; CT05 — medidor**. Ampliações e curadoria ficam para o final |
| Arquipélago Faísca | Mundo ainda não está pronto para integração, conforme a usuária | **LG10 por último**, após construção e validação |
| Aulas e guias | Publicações seletivas já feitas; aulas restantes dependem de conteúdo | **LG03 na fase final**, sem bloquear código |
| Identidade e privacidade | Edição do apelido integrada e publicada com renovação de sessão; nome privado/certificado preservados | **CT01 concluída e aceita em produção** |
| Mural | Atualização do mesmo post/link entregue nas LG01/LG04/LG05 | Preservar publicação e vínculo; sem uma nova fila de liberação |
| Retomada das aulas | CT03 integra documento completo, conta, entrega/revisão e retomada; provas de concorrência e recuperação aprovadas | **CT03 concluída em produção**; preservar rascunhos e leitores históricos |
| Experiência dos responsáveis | Compra/presente e autorização são regras do produto; campanhas tiveram promoções próprias | Preservar campanhas e limites do responsável, sem confundir novas ofertas/conteúdos com integração de código |
| Operação e qualidade | Gates e promoções das LG encerradas têm recibos; nem toda observação residual ficou mapeada | Exigir código → qualificação → implantação → aceite por CT, sem generalizar um lote encerrado para todas as funcionalidades |

## Complementos da matriz ampliada

- **Galeria pessoal / Trazer do Pinta:** a limitação antiga do exportador não permanece igual. Na fonte publicada, exportAssetForStudio já usa captureWorkshopPintaAssetForImage com includeSceneMaps e exportResolvedForStudio; o host passa pelo caminho comum savePintaStudioBundle. O produtor de nuvem usa manifesto selado quando encontra materiais regionais. Acompanhar pelas LG04/LG05, sem reimplementar outro exportador.
- **Ajuda do Pinta:** mantém pedido inicial leve, confirmação com destino nos recados e download das edições retidas. O código atual possui handleDownloadRecovery com ZIP; não declarar download ausente. Não pressupor envio automático dos bytes.
- **Miniaturas, tela cheia e correções R1–R16:** entregas encerradas das LG01/LG02; limites de WebGL, cache e API de tela cheia permanecem.
- **Rolagem do quarto:** o commit original 53fc30329 não é ancestral da main, mas os contêineres relative equivalentes estão no código publicado e a promoção posterior está registrada no fechamento de 26/11. Não reabrir a falha por comparação de hashes de commits.
- **Concorrência da voz:** o complemento foi misturado à LG03; separar e concluir como **CT02**, sem depender de vídeos ou aulas novas.
- **Construtor/PR287:** pipeline Windows R17 corrigido no rascunho; arte, revisão pedagógica, jogos e aulas ainda dependem de conteúdo e ficam na fase final. Não promover o rascunho inteiro como uma tarefa só de código.
- **Cursos com nomes não localizados:** reconciliar registros e materiais quando a frente de conteúdo for retomada; não criar duplicados.
- **Hardware físico e metas ampliadas:** a usuária escolheu exemplos atuais e simulação para LG09. Avaliações físicas e novos tamanhos não bloqueiam essa fila.
- **Agente nativo Windows:** o levantamento registrou bloqueio de assinatura pela política da máquina, não uma funcionalidade web a habilitar. Não alterar a política da estação; qualquer qualificação desse agente mantém acompanhamento operacional próprio.
- **Nome completo, compras pelo responsável, faixas da Jornada, teto do histórico/cache e execução hospedada:** limites/regras preservados conforme a decisão original. Não convertê-los em features faltantes.

## Critério de conclusão da fila técnica

Cada CT só conclui quando sua implementação está integrada à fonte qualificada, a fonte correspondente está em produção e o comportamento foi conferido no caminho real, com preservação dos dados e campanhas. Código na staging, testes isolados ou uma flag sozinha não equivalem a entrega.

Toda carga pesada fica no GitHub. A estação local serve para edição, Git, consultas leves e leitura de recibos. As abas originais do Pinta permanecem preservadas.

## Histórico da execução concluída

### CT01/CT02 — primeira onda

[PR 304](https://github.com/informach/sistema-zero/pull/304), candidata release/ct01-ct02-codigo-20261129, baseada na main f45209fca. Apelido integrado de 3372f2498 em 600a9602b; voz de b16928a4d em 091828de4. Campanhas e runtime/core do Estúdio permanecem sem alterações. A fonte 441ab0a25 passou na qualificação dirigida 46318215470, com 143 casos principais (8 Admin, 125 Auth, 5 sessão, 5 Kids), incluindo fornecedor HTTP descartável, limite 4, 429, cache e retomada e contraprova da fonte publicada que disparava 8.

A rodada completa 46318405686 teve timeouts de preparação SQL. O diagnóstico 46321227444 reproduziu DataFileImmediateSync sem bloqueadores; o controle 46321550138 aprovou o caso isolado em 341 ms e a suíte em 2546 ms usando tmpfs, mantendo fsync/full_page_writes/synchronous_commit ligados e migrations/assertions/timeouts originais. A correção restrita ao banco descartável de CI foi integrada em 90a6aae9f. Nenhuma configuração de produção foi modificada.

O CI completo 46321785035 terminou com os testes e 12 outros grupos aprovados, mas encontrou quatro erros de tipos no fixture do Admin: o mock de fetch não conservava preconnect. A fonte 0240ef61d preserva o callable nativo com Proxy e acrescenta o typecheck do Admin no início da qualificação dirigida. Essa qualificação 46330284033 e o plano 46330289345 passaram; o novo CI completo 46330289321 está em andamento. Ainda não houve merge ou implantação desta onda.

### CT05 — medidor existente

Candidata isolada fix/ct05-medidor-texturas-20261129, fonte atual 8bc157807 (incorpora a primeira onda 0240ef61d). O contador e o artefato foram qualificados na fonte c8b46c39b. A correção conta handles usados pelo renderer, uniforms compilados, fundo/ambiente e sombras, com deduplicação, tipos/mipmaps e cobertura explícita. O recibo antigo continua legível, mas uma contagem desconhecida ou parcial não aprova o orçamento. As chaves das ajudantes serializadas resistem à minificação.

A qualificação 46320666839 passou inteira: 24 testes, tipos, formatação e prova de 95 s no navegador remoto com o novo artefato. O gerador emitiu fe7d6802324ebf0ce6e929951434d0df1664f8d9cc924e1cb2cc4b18bb409a88 (13.745.468 bytes). Os materiais ficaram idênticos, hash 8a41b0ec460c4063da840274c29184ad8f2a5b0686012e30b6fa6a6c92afc079. O medidor contou 4/4 texturas, 83.888.132 bytes lógicos ao final; isso não mede pico nem VRAM física.

O manifesto exato foi extraído e aplicado pelo patch do runner. O arquivo grande permanece no GitHub; só recibo e patch pequenos foram baixados na estação. O manifesto novo já está integrado no [PR 305](https://github.com/informach/sistema-zero/pull/305), ainda em rascunho. A candidata incorpora a primeira onda 90a6aae9f para preservá-la na promoção seguinte e declara o nome da origem nos dois apps. A fonte aa4e42a74 passou na qualificação dirigida 46323778181; o CI completo apontou a ordem de imports do script de prova. O patch indicado foi aplicado em 1c03de3d7, com o script incluído na checagem dirigida; a nova rodada 46324923662 e o CI 46324927886 estão em andamento. Sem ativação nem implantação desta onda.

Desenho e passos: [CT05 — desenho](2026-11-29-ct05-medidor-design.md) e [implementação](2026-11-29-ct05-medidor-implementation.md).

### CT04 — entrega técnica dos exemplos para a equipe

Consultas públicas HEAD em 29/11 confirmaram os três arquivos declarados em staging, com tamanho correspondente ao manifesto; todos retornaram 404 no CDN de produção. A origem STUDIO_EXAMPLES_ORIGIN está ausente dos dois apps de produção. HEAD não comprova integridade: o executor remoto ainda deve conferir bytes e hashes antes da cópia. Os recibos públicos estão em .cache/code-first-20261129/examples-public-head.json e examples-config-public.json; nenhum segredo é retido.

A preparação remota 46324143695, fonte 41d74d8e2, aprovou os hashes/tamanhos dos três objetos e a abertura/reabertura dos dois exemplos pelo carregador, construtor e renderer canônicos. Ambos renderizaram em Chromium com zero erro; recibo e capturas foram revisados. O pedido operacional mudou sozinho para publish em 0c9dfba1d, ancorado nessa preparação; a publicação 46324942010 está em andamento. Isso só cria os objetos imutáveis e não altera configuração ou deployments.

Sequência restante: concluir a promoção CT01/CT02; verificar o recibo dos objetos; provisionar a origem já declarada no PR305 sem disparar deploy automático; obter plano/CI compatíveis; promover a nova fonte no controlador canônico e provar acesso de equipe/recusa dos demais. Provisionar agora uma variável não declarada invalidaria o plano da primeira onda. Uma origem apontada para arquivos inexistentes ou para o medidor antigo não encerra CT04/CT05.

### CT03 — integração regional na aula

A primeira tarefa de leitura/codec já tem código novo, ainda sem integração do host. A conferência identificou quatro bordas que precisam acompanhar o editor: rascunho local/conta e raiz com dependências; desenho inicial na autoria; entrega ao professor; restauração/cadeia. SubmitStudioProjectService e canonicalizeBlockContent usam pintaAssetFromWire/pintaAssetToWire, a régua antiga de mapa e JSON limitado; studio-submission-restore também relê essa forma. O transporte de rascunhos já tem reserva → PUT direto no R2 → commit, mas o produtor envia um asset isolado. Não resolver apenas removendo a guarda, aumentando tetos ou escolhendo a raiz pela data das dependências.

### Evidências intermediárias preservadas

| Rodada | Resultado e limite |
| --- | --- |
| CT01/02 46317607248 e 46317942524 | Funcionalidade aprovada; workflows falharam pela formatação das novas provas. Patch aplicado exatamente. |
| CT01/02 46318215470 | Qualificação dirigida verde, fonte 441ab0a25. CI completo e implantação ainda pendentes. |
| CT05 46319335333 | Contraprova antiga reproduziu zero; teste de minificação tinha importação longa/opção Bun inválida e foi corrigido. |
| CT05 46319844011 | 14 testes do medidor, 10 do host e ambos os typechecks passaram; workflow falhou somente por formatação. Patch aplicado. |
| SQL diagnóstico 46320910418 | Caso isolado 4/4; harness de suíte usou nomes que as guardas recusam. Corrigido para serviços isolados com arquipelago_test, sem mudar os testes. |
| SQL diagnóstico 46321227444 | Timeout isolado reproduzido em espera de sincronização de arquivos; suíte e IPv4 passaram. Controle tmpfs aprovado na rodada 46321550138. |

Conteúdo/LG03 e Arquipélago/LG10 continuam adiados. Toda carga pesada fica no GitHub; as abas originais do Pinta permanecem preservadas.

### Atualização operacional — 29/11, 23:49 UTC

A publicação estática 46324942010 parou após gravar e conferir o hash do primeiro objeto (jogo-e); os outros dois permaneceram ausentes. A checagem de CDN após a galeria usou o fetch substituído pelo DOM e recebeu NetworkError. A fonte operacional 04aee231f preserva o HTTP nativo e acrescenta uma leitura real de CDN após a galeria na preparação, sem escritas. É necessário obter essa preparação verde antes de emitir outro pedido publish; não repetir a publicação anterior. Nenhuma origem, variável ou implantação foi alterada.

Na CT05, a rodada dirigida 46324923662 passou pelos testes funcionais, mas a checagem com escrita acrescentada ao script produziu ajuste de formatação. Aguardar o patch pequeno do runner, aplicá-lo e executar nova qualificação/CI; não considerar a fonte 1c03de3d7 aprovada. O CI da primeira onda permanece com 12/13 grupos verdes, aguardando a conclusão de Studio/tipos no grupo ci.

### Arquivos estáticos publicados — 30/11, 00:10 UTC (29/11 em São Paulo)

A preparação 46325381163 confirmou o objeto existente, seus bytes no CDN e a leitura HTTP após instalar o DOM. O pedido publish vinculado a essa fonte passou na rodada [46326984038](https://github.com/informach/sistema-zero/actions/runs/46326984038), fonte 5e3949cf0: os três objetos imutáveis foram lidos e conferidos por tamanho e SHA256 no armazenamento e no CDN normal. O primeiro foi reaproveitado, sem sobrescrita. [Recibo](../qa/ct04/recibos/2026-11-29-static-files-5e3949cf0.json).

Estado: STATIC_FILES_PUBLISHED_NOT_ACTIVATED. A origem continua ausente nos dois apps e nenhum deployment ou variável mudou. CT04/CT05 só encerram após a promoção dos apps e o aceite de autorização. O arquivo antigo do medidor não foi publicado; a candidata usa somente fe7d6802.

A fonte CT05 a5fa02017 aplica o patch exato de formatação do runner, sem mudança funcional. Qualificação dirigida 46326979199, CI completo 46326985203 e plano 46326985116 são as rodadas vigentes dessa candidata. A primeira onda segue em 90a6aae9f, com 12/13 grupos verdes e checagem final de tipos em andamento.

### CT03 — base de leitura qualificada

Fonte feec812df, branch feature/ct03-pinta-aulas-20261129: entrada pura @sistemazero/pinta/assets/lesson com envelope de raiz explícita, usando os codecs nativos existentes. Qualificação [46328571394](https://github.com/informach/sistema-zero/actions/runs/46328571394): 11 testes, tipos e Biome aprovados. As provas incluem regiões/regras, projeções congeladas, raiz com dependência mais recente, versões futuras, arquivo cortado, duplicatas, dependência ausente, fechamento e grafo sem React/estado. O limite nativo continua 32 MiB, com cabeçalho próprio limitado a 1024 bytes.

[Desenho da integração](2026-11-29-ct03-pinta-aulas-design.md) e [primeira tarefa](2026-11-29-ct03-documento-implementation.md). A raiz e a substituição transacionais já foram implementadas e qualificadas; a integração do editor está em andamento. Este codec sozinho não conclui CT03 e não habilita formatos, conteúdo ou escrita de conta.

### Estado corrente — 30/11, 01:06 UTC (29/11 em São Paulo)

As entradas anteriores conservam as evidências históricas. A primeira onda usa 0240ef61d: qualificação dirigida e plano verdes, CI completo 46330289321 em andamento. A segunda usa 8bc157807: qualificação 46330289909 e plano 46330295768 verdes, CI completo 46330295692 em andamento. Não houve merge nem implantação das candidatas. Os três arquivos CT04 continuam publicados, sem ativação da origem dos apps.

A base transacional CT03 passou na rodada [46332341799](https://github.com/informach/sistema-zero/actions/runs/46332341799), fonte 3f8747bc4: 20 testes, tipos e Biome. A prova adicional 46331045550 demonstrou que reconhecer um documento inalterado gerava revisões locais novas e invalidava a próxima gravação; a correção conserva as revisões dos membros iguais e mantém as provas de conflito/quota/rollback.

O contrato público foi reproduzido na rodada 46332508815: 14 casos existentes passaram; os cinco novos falharam pela ausência da captura completa. A fonte a589d3930 acrescenta initialDocument, memória tipada nativa, captura assíncrona de raiz e dependências após flush e um aviso de revisão confirmada para os ramos regional/projetado. A qualificação dessa fonte ainda está pendente. Troca de raiz por outra aba e gravação falha devem recusar a confirmação; a recuperação integral de conflito, conta, autoria, entrega imutável e retomada continuam em implementação. Nenhuma ativação CT03 ocorreu. [Passos do editor](2026-11-29-ct03-editor-implementation.md).

### CT03 — host e transporte em qualificação, 30/11 01:21 UTC

A fonte 32377f92b passou nos 23 casos da base/identidade, 22 de interface e 14 de transporte. A contraprova 46333591598 reproduziu três falhas: deduplicação indevida com relógio igual e impressão diferente, capacidade remota não repassada e JSON pronto serializado outra vez. A correção confere revisão e impressão confirmadas e transporta o JSON canônico sem reconstruí-lo. A capacidade global legada continua 6; não houve ativação do escritor regional da aula.

O caso adicional de substituição legada da fonte c7307c6c7 passou no armazenamento local, preservando a identidade do desenho. A fonte e41ecae34 incorpora o formato indicado pelo runner. As verificações de tipos dos consumidores ainda estão em andamento; a primeira delas apontou erro no Member Shell que precisa ser inspecionado quando o log da rodada estiver disponível. Esses resultados intermediários não encerram a CT03.

### Estado vigente — 30/11, 01:48 UTC (29/11 em São Paulo)

A revisão do PR304 apontou dois casos adicionais da CT01: mudar só o telefone em perfil sem apelido e renovar a sessão depois de o proxy já ter rotacionado o token. Foram acrescentadas contraprovas no componente Kids e no percurso real rota → gateway → cache, fonte 8deddf275. A rodada dirigida 46336802070 ainda está em andamento. Esses casos precisam ser corrigidos e a nova fonte inteira qualificada antes de fazer merge; o CI 46330289321 da fonte 0240 foi substituído automaticamente pelo novo head. Sem implantação.

O CI completo da segunda onda [46330295692](https://github.com/informach/sistema-zero/actions/runs/46330295692) passou nos 13 grupos, fonte 8bc157807, acompanhando a qualificação dirigida e o plano verdes. A candidata continua em rascunho: deve incorporar as correções da primeira onda e obter CI/plano da fonte exata. A origem dos apps ainda não foi configurada; os arquivos CT04 permanecem publicados e conferidos, sem ativação.

Na CT03, a base do editor e do transporte foi qualificada na fonte 878b1f00b, rodada [46334782606](https://github.com/informach/sistema-zero/actions/runs/46334782606): 71 testes (23 base/identidade, 23 interface, 10 compatibilidade, 15 transporte), Biome e tipos Pinta, Member Shell, Kids e Admin. Os casos incluem raiz completa com peças mais recentes, regras editadas, projeções congeladas, StrictMode sem falso evento, gravação falha, raiz trocada em outra instância, substituição legada, relógio igual com outra impressão e JSON canônico sem reserialização.

O contrato pequeno da entrega imutável e o leitor da cópia privada foram implementados depois dessa base. Na fonte c105f9878, a rodada 46335649342 aprovou 11 provas HTTP reais: cinco do Pinta e seis de regressão das cópias Python. O HTTP/gzip limitado foi extraído para um leitor comum; os limites do caminho Python não mudam. A formatação indicada pelo runner foi aplicada. A validação do servidor e sua integração completa continuam pendentes.

A preparação SQL 46336146292 parou na restrição real de ordem única dos blocos: o segundo bloco da fixture usou a ordem padrão 0. A fonte b5353fd43 atribui ordem 1 ao bloco Pinta, sem alterar schema ou restrições. Nenhum caso funcional SQL havia rodado nessa preparação falha; aguardar a nova execução antes de tirar conclusões sobre retenção/idempotência. [Passos da entrega imutável](2026-11-29-ct03-referencias-implementation.md). Não há rota pública nem ativação CT03; produtor completo, autoria, confirmação, leitores/retomada e recuperação integral ainda precisam ser concluídos.


### Estado vigente — 30/11, 02:16 UTC (29/11 em São Paulo)

A fonte b5023baab passou nos 160 testes dirigidos CT01/CT02 e nos tipos do Admin. A rodada 46338597130 falhou apenas por formatação em dois arquivos; o patch exato do runner foi aplicado em 2b3fc5be4264337bf34f4654e6abbb3d31a58799. As contraprovas anteriores reproduziram telefone sem apelido, apelido antigo após refresh, aliases com permissão antiga e espera circular entre mudança de modo e renovação. Os quatro percursos têm correções e provas verdes. Qualificação 46339321723, CI completo 46339327386 e plano 46339327422 são as verificações vigentes da fonte final. Sem merge ou implantação.

As correções foram incorporadas na CT05, fonte 47203814630cee0cd3663b37aaeb649cedca515c, para a promoção seguinte preservá-las. Novas rodadas: dirigida 46339342391, CI 46339348630 e plano 46339348552. O sucesso anterior 13/13 de 8bc157807 não substitui a validação da nova árvore. Os três objetos CT04 continuam publicados, sem ativação dos apps.

Na CT03, a rodada 46337450756 passou integralmente na fonte 43890a3ba: 95 casos (71 base/host/transporte, 3 referência, 11 HTTP e 10 SQL), formatação e tipos Pinta, Members, Member Shell, Kids e Admin. As duas contraprovas SQL falharam antes da correção, em 46336990136 (8 antigos verdes, 2 novos vermelhos). Agora o protocolo existente retém a cópia exata junto da entrega/evidência e devolve o recibo vencedor nos retries, sem migration nem protocolo paralelo. A fonte 2449fe1e1 incorpora as correções de sessão. Ainda faltam serviço de entrega e bordas, autoria inicial, produtor/recuperação completos e leitores/retomada. Sem ativação CT03.

Mantidas as campanhas e as abas originais. Instalações, suítes, tipos, compilação e renderização somente no GitHub; LG03/conteúdo e LG10/Arquipélago permanecem ao final.


### Acompanhamento — 30/11, 02:34 UTC (29/11 em São Paulo)

A candidata CT01/CT02 89dc7eeae passou na qualificação 46340081045, com 160 casos funcionais e tipos Member Shell/Admin. O narrowing da asserção de tokens foi corrigido após o typecheck da CT05 apontar string opcional; os dois workflows agora verificam esse consumidor. CI completo 46340086779 em andamento e plano 46340086531 aprovado. A CT05 7a1ef7ca1 incorpora essa correção; seu job técnico passou em 46340085576, com prova do artefato ainda rodando, CI 46340094343 em andamento e plano 46340092960 aprovado. Sem merge, variável ou implantação.

Na CT03, a fonte 772d3432b tem serviço, bordas Members/BFF, rotas dos dois apps e gateway. Na rodada 46340549852 passaram oito casos de envio nativo, dez de regressão da galeria, 72 de BFF/configuração/HMAC e os 11 SQL. O formato do runner foi aplicado; a etapa de tipos Members falhou e seu diagnóstico precisa ser lido antes de qualificar a nova fonte. O produtor de rascunho completo está em implementação, ainda sem uso na interface. Autoria, recuperação completa, consumidores e retomada permanecem pendentes.

Consulta de produção em 02:33 UTC: staged=null, deployments de Community/Kids, Members/Auth/Admin e campanhas inalterados; main permanece f45209fca. Não iniciar a origem CT04 antes de concluir a primeira onda. A sessão Kids ainda pede login; a aba original do Pinta continua preservada.

## Publicação de 30/11/2026

Onda [46349972183](https://github.com/informach/sistema-zero/actions/runs/46349972183) concluída na fonte 385ea6a9a: os cinco serviços selecionados estão SUCCESS, a versão publicada da Jornada permaneceu 4 e as campanhas não tiveram seus deployments alterados. [Recibo de produção e aceite leve](../qa/levantamento-tecnico-2026-11-30/ct01-ct02-ct04-ct05-production.json). A correção adicional da voz foi publicada pelo PR306, onda46361916726. CT03 foi concluída posteriormente pela PR307 e suas três ondas, conforme o estado vigente e o recibo de fechamento.
