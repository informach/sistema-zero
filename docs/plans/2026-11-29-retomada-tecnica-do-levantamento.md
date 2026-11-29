# Retomada técnica do levantamento original — código primeiro

Atualizado em 29/11/2026 por orientação da usuária: recuperar as funcionalidades apontadas como incompletas no levantamento que originou o plano, terminar implementação e integração e publicar em produção. LG03, curadoria de exemplos, construção do Arquipélago e demais entregas dependentes de conteúdo ficam para o final; LG10 por último.

Este rastreio complementa o [plano gradual](2026-11-23-plano-de-liberacao-gradual.md). Os lotes encerrados conservam seus resultados. Uma lacuna que ficou fora do aceite de um lote precisa de tarefa própria; o encerramento do lote não encerra essa lacuna.

## Fontes e conferência

- [Relatório original](../../.audits/review-7-dias-2026-11-23/relatorio.md): 21 frentes do recorte de 16–23/11.
- [Matriz ampliada](../../.audits/review-7-dias-2026-11-23/limitacoes-e-liberacoes.md): limitações de integração, liberação, regras e conteúdo.
- [Inventário ampliado](../../.audits/review-7-dias-2026-11-23/inventory-expanded.json): 1479 commits, todos alcançáveis a partir da main atual. Isso comprova integração da linhagem, não ativação de funcionalidades nem implantação de todos os serviços.
- [Inventário incremental LG02](../../.audits/review-7-dias-2026-11-23/inventory-lg02-followup.json): inclui entregas posteriores ainda fora da main e promoções seletivas.
- Main e Community/Kids de produção: `f45209fca800525e6e819ce1102ead68dc14278d`. Admin, Auth, Members, Gateway e Hub: `7fe1073a8f918782aa55369b885a5bfe5d4441fe`.
- Metadados de deployments e nomes das variáveis consultados somente para leitura. Nenhum valor de segredo foi solicitado ou registrado. [Recibo desta conferência](../qa/levantamento-tecnico-2026-11-29/recibo.json).

A ausência de um commit na main não basta para declarar ausência de funcionalidade: a rolagem do quarto, por exemplo, recebeu implementação equivalente em uma promoção seletiva posterior. Os casos abertos abaixo também tiveram o código conferido.

## Fila de código e publicação

| Ordem / ID | Funcionalidade | Lacuna confirmada | Trabalho restante |
| --- | --- | --- | --- |
| 1 — CT01 | Criança editar o próprio apelido público | Commit 3372f2498 está na staging, fora da main. A tela publicada ainda usa o formulário antigo de nome e telefone | Integrar a implementação existente com Auth, Kids e renovação de sessão; qualificar e publicar preservando nome privado/certificados e permissões |
| 1 — CT02 | Geração de voz dentro da concorrência suportada | O Admin publicado ainda declara CONCORRENCIA=8; a correção b16928a4d da staging usa 4 | Integrar, completar a qualificação operacional de concorrência/429/retomada e publicar o código do gerador sem produzir nem publicar aulas |
| 2 — CT03 | Pinta regional dentro dos blocos de aula | O teste atual recusa explicitamente o mundo gigante; o bloco injeta persistência legada e o rascunho transporta um desenho legado | Implementar o percurso compatível completo: autoria/configuração do bloco, editor, referências, rascunho local/conta, reabertura, entrega e retomada. Usar fixtures sintéticas, sem depender de uma aula pronta |
| 3 — CT04 | Exemplos grandes atuais e página de medida para a equipe em produção | STUDIO_EXAMPLES_ORIGIN ausente nos dois apps de produção; studioExampleFilesBase() retorna undefined sem ela | Publicar/verificar os artefatos atuais, integrar sua configuração e qualificar abertura pela equipe. Preservar restrição de acesso; seleção pedagógica e abertura ao aluno são conteúdo e ficam futuras |
| 3 — CT05 | Contador completo de texturas na página de medida | Limitação técnica constatada durante LG09: a página varre só propriedades diretas dos materiais, omitindo uniforms do solo e alvos de sombra | Corrigir o medidor existente, explicitar a estimativa lógica e sua cobertura e qualificar no GitHub. Sem criar página alternativa ou prometer VRAM física |

CT05 é um achado técnico posterior, registrado no QA da LG09; não é apresentado como achado da coleta original. A LG09 permanece concluída no escopo simulado aceito. CT04 entrega somente a infraestrutura e os exemplos atuais para a equipe; não cria cursos ou jogos ampliados.

## CT01 e CT02 — integrar o código que já existe

- [ ] Ler a implementação da staging e seus contratos completos; comparar com as versões efetivamente publicadas.
- [ ] Preparar uma candidata isolada que preserve a main e o trabalho concorrente necessário, sem promover a staging inteira.
- [ ] Conferir o apelido público de 2–40 caracteres, papéis, troca de perfil, resposta/renovação da sessão e preservação de nome privado e certificados.
- [ ] Qualificar o gerador com fornecedor simulado e HTTP reais em ambiente descartável: concorrência máxima, respostas 429, cache parcial, retomada e duração da rota. Não usar conteúdo real de aulas nem gerar cobranças no provedor para esse teste.
- [ ] Executar testes, tipos, builds e CI nos workflows GitHub apropriados.
- [ ] Fazer o merge protegido e a promoção canônica da candidata qualificada, apenas nos serviços necessários, preservando campanhas, configurações e Python ativo.
- [ ] Conferir o comportamento publicado, registrar fontes/deployments e retirar os predecessores conforme o fluxo canônico.

## CT03 — terminar a funcionalidade, antes de preparar conteúdo

Não basta retirar a recusa do teste ou trocar o armazenamento por outro. O host e os contratos de rascunho/entrega precisam transportar um documento regional completo e suas dependências sem perda.

- [ ] Inventariar fronteiras Admin → configuração do bloco → PintaLesson → persistência do bloco → rascunho da conta → entrega/revisão → retomada.
- [ ] Reutilizar leitor, escritor, capturas e persistência regionais existentes. Manter um único caminho novo de autoria, com leitura compatível para os dados anteriores.
- [ ] Preservar isolamento por bloco, perfil e público; idempotência, referências às peças/mapas e confirmação antes de substituir dados locais.
- [ ] Qualificar tamanho, versões, integridade e leitura em outro contexto sem dados locais, sem ampliar tetos apenas para fazer o caso passar.
- [ ] Exercitar conflito entre abas, falhas de gravação, página antiga e recuperação, preservando rascunhos e entregas existentes.
- [ ] Provar por fixtures técnicas criar/abrir → editar → salvar na conta → reabrir → entregar → retomar. Não editar aulas reais nem conceder progresso.
- [ ] Atualizar os testes que hoje documentam a recusa somente após a integração completa; manter contraprovas de documentos incompatíveis.
- [ ] Executar CI, integrar, publicar e registrar aceite técnico. Publicar aulas que usem a capacidade continua na LG03, ao final.

## CT04 e CT05 — concluir a entrega técnica dos exemplos

- [ ] Conferir o manifesto e os hashes dos exemplos atuais já qualificados; aproveitar os artefatos existentes quando forem os mesmos, sem repetir builds pesados sem motivo.
- [ ] Preparar a origem pública técnica de arquivos e sua configuração declarada, com leitura/autorização e integridade pelos caminhos existentes.
- [ ] Corrigir a contagem no medidor canônico, incluindo samplers compilados, fundo/ambiente, sombras, deduplicação, tipos e mipmaps; expor limites de cobertura em vez de aprovar zeros parciais.
- [ ] Provar equipe autorizada, anônimo/aluno recusados conforme a regra vigente, arquivo ausente/incompatível e a abertura dos exemplos atuais.
- [ ] Usar workloads remotos para a medição. Não iniciar a página pesada na estação compartilhada.
- [ ] Publicar código/configuração compatíveis e verificar o caminho real em produção.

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
| Mundo gigante do Pinta | Funciona na oficina livre; recusa permanece no bloco da aula | **CT03 — implementar integração faltante** |
| Formatos e motores do Pinta | Regras/projeções e destinos entregues na LG05 | Preservar compatibilidade; tetos e formatos não implicam capacidades ilimitadas |
| Molda Cenários 3D | Aberto aos alunos com Molda e qualificado em JS/Python pela LG06 | Conservar regra; Arquipélago continua restrito à equipe |
| Histórico/publicação dos cenários | Percursos da LG06 concluídos, incluindo conta/reabertura/retrato | Conservar recibos; autoria do mundo do Arquipélago é uma entrega de conteúdo separada |
| Mundos grandes no jogo | Exemplos atuais qualificados por simulação na LG09 | **CT04 — entrega técnica para equipe; CT05 — medidor**. Ampliações e curadoria ficam para o final |
| Arquipélago Faísca | Mundo ainda não está pronto para integração, conforme a usuária | **LG10 por último**, após construção e validação |
| Aulas e guias | Publicações seletivas já feitas; aulas restantes dependem de conteúdo | **LG03 na fase final**, sem bloquear código |
| Identidade e privacidade | Regras de nome privado/certificado existem; edição do apelido posterior ficou na staging | **CT01 — integrar e promover**, sem alterar as regras de privacidade |
| Mural | Atualização do mesmo post/link entregue nas LG01/LG04/LG05 | Preservar publicação e vínculo; sem uma nova fila de liberação |
| Retomada das aulas | Fluxos existentes integram o recorte; o Pinta regional da aula está fora desse percurso | Preservar os rascunhos existentes ao implementar **CT03** |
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
