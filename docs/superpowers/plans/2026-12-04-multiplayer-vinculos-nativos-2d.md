# Vínculos nativos do Jogo 2D para o SDK

> Execução direta pela frente principal, com `executing-plans`, revisão e verificação antes de cada aceite. O plano completo e a implementação já foram autorizados pela dona; não há nova aprovação comercial neste lote.

**Objetivo:** permitir que o executor oficial ligue sprites reais ao estado confirmado sem uma segunda física decidir a posição compartilhada.

**Arquitetura:** o próprio motor fornece uma capacidade de apresentação para referências nativas. A identidade vem de `_managedSprites` e `_destroyedSprites`, nunca de campos copiados do objeto. O executor recebe a capacidade durante o bootstrap confiável, antes do programa autoral; o SDK continua recebendo somente a porta pedagógica. As decisões da partida e os direitos permanecem fora do motor.

**Especificação:** MP-21, MP-33 e MP-34 do plano `2026-11-29-multiplayer-completo`, contrato `AuthoringPresentation` e plano da fachada autoral de 04/12/2026.

## Restrições

- Sem alteração manual de Core, servidor, direito, rede, catálogo ou blocos da criança. Inventários portáteis de Core e perfil do studio-runtime são regenerados apenas pelos geradores oficiais se a fonte do motor mudar.
- Sem transformar a fonte autoral, embrulhar scripts clássicos ou corrigir a posição depois da física local.
- O opt-in de apresentação é do bootstrap confiável. Projetos individuais sem ele conservam seu comportamento.
- O motor recebe poses em suas unidades próprias; converter eixos/tamanhos continua sendo trabalho da ponte.
- Referência forjada, proxy, sprite destruído, geração antiga, dado não finito, getter autoral ou propriedade já selada são recusados antes de produzir efeito.
- Métodos nativos e intrínsecos usados depois do programa são capturados antes dele. Nenhuma capacidade física ou porta do protocolo chega ao programa autoral.
- Não rodar tipos, navegador ou baterias pesadas localmente com menos de 4 GiB livres. A qualificação é feita em uma árvore congelada no CI.

## 1. Porta real do motor

Arquivos: `game-2d/runtimeContract.ts`, `game-2d/runtime/sprites.ts`, novo `game-2d/runtime/multiplayerHost.ts`, composição em `game-2d/runtime.ts` e testes do motor.

- [x] Acrescentar contrato tipado para capturar um sprite nativo, aplicar pose confirmada e liberar somente esse vínculo.
- [x] Provar no runtime real que objetos forjados/proxies não são lidos, sprites destruídos são recusados e duas apresentações não tomam o mesmo sprite.
- [x] Guardar os componentes de movimento no próprio motor. Enquanto ligados, escritas locais não mudam a pose compartilhada e geram diagnóstico deduplicado; o caminho privado do anfitrião atualiza o mesmo sprite antes de sua apresentação, sem outra física.
- [x] Ao liberar, o sprite volta a aceitar operações locais, sem restaurar coordenadas antigas ou afetar outro vínculo. Provar reentrância, destruição, referências antigas e liberação idempotente.
- [x] Oferecer a porta apenas ao registrador confiável, com entrega única durante a inicialização do motor; o objeto autoral `SZGame2D` não ganha métodos de autoridade do anfitrião.
- [x] Rodar teste negativo contra o código anterior, regressões individuais, tipos, orçamento e geradores oficiais antes do commit.

## 2. Vínculo na ponte e na fachada

Arquivos: `multiplayer/adapters/game2dRuntimeBridge.ts`, testes e novo módulo de ligação da apresentação autoral.

- [x] A ponte associa o handle nativo à entidade/geração confirmada exata, substituindo apenas a réplica correspondente. O host não recebe identidade por nome de variável, título ou posição da lista.
- [x] O vínculo de jogador usa `playerBinding` e a definição comprovados no estado. Ausência ou ambiguidade produz diagnóstico explícito; não escolher uma entidade arbitrária nem alterar o kernel.
- [x] Controles e câmera só aceitam vínculo vivo da própria participação. Troca de dono, despawn, restart, revogação e descarte invalidam o vínculo e liberam recursos uma vez.
- [x] Qualificar com kernel, SDK e motor reais: o programa registra os 31 nomes existentes, o movimento é confirmado pelo kernel e alterações locais não criam autoridade.

## 3. Prévia do produto

Arquivos: `preview/bootstrap.ts`, `runtime/javascript/classicDocument.ts`, `components/preview/PreviewIframe.tsx`, simulador e provas de navegador.

- [x] Empacotar o bootstrap oficial, preparar a API síncrona antes de qualquer script autoral, capturar a porta nativa e manter os scripts clássicos/globais e CSP.
- [x] Usar a própria fábrica do documento salvo e a fonte real do Worker para quatro participações, com cancelamento por execução; não construir uma segunda receita de projeto na bancada.
- [x] Qualificar a prévia real em Chromium, Firefox e WebKit: fonte sem alteração, teclado/toque, privado, recomeços, troca de projeto e ataques a protótipos. Corrigir cada defeito com prova que falhe antes.
- [x] Revisar a integração e registrar os aceites efetivamente cumpridos. MP-30 à MP-38 só encerram depois também dos módulos Python e das dependências reais de servidor/publicação.

### Lote de toque e recomeço

- [x] Oferecer direcional e ações com os tokens Kids, alvos de 48 px, nome acessível e ativação por teclado, ponteiro e tecnologia assistiva. A criança encontra o direcional à esquerda e as ações à direita, como nos kits da plataforma; não depende só de cor.
- [x] Entregar intenções pelo mesmo adaptador, sem simular teclado. Liberar ponteiros e teclas na pausa, perda de foco, troca do personagem e descarte; controles só aparecem para um personagem próprio habilitado.
- [x] Provar toque confiável no navegador e ausência de movimento após soltar; conferir as ações no estado decidido pelo kernel. O adaptador conserva um pulso entre coletas, mas o canal contínuo admite substituição/perda conforme o contrato de rede. Não prometer que um gesto inteiro entre dois ticks da autoridade será executado. Ações discretas usam o canal confirmável.
- [x] Recomeçar cem vezes pela mesma fábrica do projeto salvo, com novas execuções e quatro documentos; a sala deve revogar as execuções anteriores antes da limpeza manual, sem retirar as vagas e sem acumular instâncias.
- [x] Rodar os três navegadores, regressões, tipos e geradores sobre fontes congeladas; registrar revisão e limites antes do aceite.

Os três primeiros itens têm [aceite funcional próprio](../../qa/multiplayer/MP-34-toque-e-isolamento-20261204.md): seis casos nos três navegadores, tipos e 2.163 testes de regressão. Foram corrigidos o canal de ações dos botões e o palco implícito fora da tela, ambos com reprodutor negativo. O critério dos cem recomeços e o aceite integral do lote continuam abertos.

## Revisão do custo do motor

A primeira prova positiva aprovou os 13 casos nativos, mas a regressão recusou o tamanho do motor individual (375.490 bytes contra teto de 369.500). A composição agora oferece uma variante explícita `gameTwoDMultiplayerRuntime`, em `game-2d/multiplayerRuntime.ts`, montada dos mesmos fragmentos e carregada apenas pelo executor Multiplayer. O módulo individual também não importa a implementação dessa porta; ela fica fora do seu chunk. Não se aumenta o orçamento de todos os jogos para acomodar a capacidade privada. Os hooks de criação/destruição também só entram na variante Multiplayer. A variante individual deve conservar exatamente os bytes anteriores, incluindo o motor regional; o teste compara o hash com o motor histórico real. A implementação da porta e seus WeakMaps ficam fora do seu chunk. A guarda de templates deve ler a função de composição inteira, não um marcador que ficou depois dos templates.

## Aceite da capacidade nativa

A seção 1 foi qualificada em 04/12/2026: quinze testes focados, 2.082 casos do Jogo 2D, tipos completos e seis casos de navegador nos três motores. A revisão corrigiu a observação dos campos protegidos e os descritores que herdavam getters autorais. O [recibo](../../qa/multiplayer/MP-34-vinculo-nativo-20261204.md) registra os controles negativos, as fontes exatas e os limites da prova. As seções 2 e 3 continuam pendentes.

O [complemento de ciclo de vida e câmera](../../qa/multiplayer/MP-34-ciclo-nativo-20261204.md) foi qualificado em 04/12: 24 provas focadas, 2.091 casos do motor, tipos completos, oito geradores e nove provas de Canvas nos três navegadores. A revisão corrigiu o desenho de referências compartilhadas antigas depois do reinício, com prova negativa contra o candidato anterior. Os bytes do motor individual permanecem idênticos. Esse aceite amplia a porta nativa; não marca as caixas da ligação ao SDK ou da prévia nas seções 2 e 3.

A [composição nativa com o SDK](../../qa/multiplayer/MP-34-fachada-nativa-20261204.md) foi qualificada em 04/12: 80 testes do SDK, 74 de ligação/regressão, tipos completos e geração oficial. A revisão corrigiu a fuga da capacidade privada por protótipos de coleções, com controle negativo contra o candidato anterior e zero capturas na fonte final. O motor conserva seus 2.093 testes e as nove provas de Canvas aprovadas nos três navegadores. A última caixa da seção 2 permanece aberta para executar o programa pela fábrica real do documento; a seção 3 e as MP inteiras não foram encerradas.

## Aceite do empacotamento do documento e da fase de apresentação

O SHA `ea7116af308244827f2fb7df0d10a254cfcc4499`, execução `47414184806`, aprovou o empacotamento antes dos scripts autorais e a fase privada do motor. Relatório: `docs/qa/multiplayer/MP-34-documento-nativo-20261204.md`. A fábrica usa o leitor canônico do formato 3 e conserva metadados dos materiais; uma prova com compilador e Worker reais confere o documento e a revogação. As provas do navegador conferem a receita clássica e os pixels em três motores. A caixa das quatro participações pela prévia montada e as demais permanecem abertas. Nenhuma MP-30 a MP-38 foi encerrada por este aceite.

## Aceite de quatro participações pela fábrica montada

A [composição de quatro participações](../../qa/multiplayer/MP-34-previa-quatro-participacoes-20261204.md) foi qualificada em 04/12: três cenários nos três navegadores, nove repetições adicionais no WebKit, tipos completos e Biome. A prova final também passou pela configuração normal do CI, com isolamento de sites do Firefox. A drenagem da edição e o recibo de salvamento precedem a preparação, as poses nativas seguem o kernel e uma saída individual preserva as outras três participações. Somente a caixa da fábrica com quatro participações foi encerrada. A qualificação das 31 operações, o restante da prévia e as MP-30 a MP-38 continuam abertos.

## Aceite das 31 operações no programa salvo

A [qualificação autoral](../../qa/multiplayer/MP-34-operacoes-autorais-20261204.md) encerrou o último critério da seção 2: 15 casos na configuração canônica dos três navegadores, tipos completos, Biome e 1.025 testes de regressão. Os programas de cooperação e turnos conservam as regras em Ponte e Blocos; os efeitos e resultados dependem do kernel. A revisão corrigiu a perda da classificação de pedidos usados como valor, com quatro casos negativos contra a fonte anterior. A seção 3 permanece aberta pelos demais critérios da prévia; as MP-30 a MP-38 continuam abertas.

A [prova de troca de projeto](../../qa/multiplayer/MP-34-troca-projeto-20261204.md) acrescentou a revogação dos quatro documentos pelo ciclo de vida real da prévia: as APIs respondem antes da troca e recusam consulta depois dela; encerrar documento não fabrica saída da vaga, e o encerramento explícito da sala libera as instâncias. Os 18 casos canônicos dos três navegadores, tipos completos e Biome passaram. O complemento não encerra a caixa inteira de privacidade, recomeços e protótipos.

A [prova de protótipos autorais](../../qa/multiplayer/MP-34-prototipos-autorais-20261204.md) acrescentou hooks ativos em seis métodos de coleções, controle positivo do detector e recusa de referência forjada sem ler seus traps. As quatro telas continuam funcionando, sem captura de vínculo privado, e o teclado real segue o kernel. Os 21 casos canônicos dos três navegadores, tipos completos e Biome passaram. A seção 3 permanece aberta para as demais famílias de privacidade, toque, recomeços e integração do produto.

## Aceite local da prévia nativa em 05/12/2026

O [lote final](../../qa/multiplayer/MP-32-supervisao-independente-20261205.md) passou 36 casos nos três navegadores, inclusive cem recomeços, tipos completos de Core/Sim/Client/Studio, 129 arquivos com 2.521 testes sem falha ou skip e quatro geradores oficiais. Fonte `ea8f24f50d0b3e6ccc139c7dc9d21158cc7782de`, execução `47473052390`; 37 blobs comparados. A revisão corrigiu a fronteira do relógio: 100 ms por chamada ABI, conforme o contrato, e guardas distintas para o controlador e transporte. A exceção necessária à restrição inicial de Core é o subpath puro de limites; a otimização do codificador é uma mudança independente, medida e com replay idêntico. O observador opcional fica na biblioteca do kernel e é fornecido apenas pelo executor, fora do documento. Não houve mudança de Rust, física, limite de dados, direito, servidor ou catálogo. O motor individual mantém os bytes históricos. Esse aceite de componentes locais não encerra nenhuma MP inteira nem equivale a publicação no produto conectado.
