# 9. Dentro das ferramentas: o que mudou de função

Data: 24/12/2026. Faixas: Explorador ao Realizador. Pranchas em `gen/t9-editores.mjs`, `t9b-pinta.mjs`, `t9c-molda.mjs`, `t9d-pensa.mjs` e `t9e-janelas.mjs`.
Os caminhos começam em `packages/`. `molda-faixa/` quer dizer `molda/src/components/editor/scene/faisca/` e `pinta-faixa/` quer dizer `pinta/src/components/editor/faisca/`.

Nenhum instrumento, aba ou painel saiu de nenhuma faixa. O que cada faixa abre no Estúdio é o de hoje: a Ponte vem da faixa, do Inventor em diante (`core/src/age-bands/index.ts:118-160`, `member-shell/src/server/studio-unlocks.ts:99`); o Python pede um curso de Python concluído; o Estúdio Pro pede a faixa (do Arquiteto em diante) e um curso concluído na linguagem (`members/src/application/studio/free-studio-access.service.ts`).

Conferido tela por tela em 24/12/2026. O que foi corrigido está em `conferencia/editores.md`.

## 1. O que mudou

### A. A ajuda abre ao lado do trabalho

Hoje o "Me ajuda" e o "Como fazer" são um link que leva para outra página (`pinta-faixa/FaiscaVectorEditor.tsx:310`, `pinta-faixa/InventorEditor.tsx:684`, `pinta-faixa/ArquitetoEditor.tsx:956`, `pinta-faixa/VisionarioEditor.tsx:1115`, `molda-faixa/FaiscaSceneBar.tsx:132`). Passa a abrir uma coluna à direita, com a mesma explicação. O Pensa não tem esse botão hoje e ganha o mesmo.

| Página | Faixa | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|
| Pinta, Molda e Pensa | Explorador | Três passos com figura e Ouvir, ao lado do desenho, e "Chamar um adulto" | "depois confira a compreensão pela ação" | O passo e o lugar de fazer ficam na mesma tela | Lê um passo, faz, e lê o seguinte |
| Pinta, Molda e Pensa | Construtor | A coluna ganha a procura | "Escolher entre ajuda, pausa, divisão da tarefa ou nova tentativa" | A ajuda não tira a pessoa do que estava fazendo | Pede ajuda sem perder o lugar |
| Pinta, Molda e Pensa | Inventor | Igual ao Construtor | "Ensine como consultar uma referência" | Consultar e fazer ficam lado a lado | A consulta vira parte do trabalho |
| Pinta, Molda e Pensa | Arquiteto | Igual, com os assuntos da faixa | "Pergunte como deseja receber ajuda" | A pessoa abre e fecha quando quer | A ajuda não interrompe |
| Pinta, Molda e Pensa | Visionário | Igual, com os assuntos da faixa | "Ensine como buscar referências, registrar dúvidas" | Menos ida e volta entre páginas | Confere a explicação no próprio projeto |
| Pinta, Molda e Pensa | Realizador | Igual, com os assuntos das ferramentas originais | "Ensine como consultar, registrar dúvidas, testar e avaliar resultados" | Quem está começando não precisa decorar o passo para voltar | Aprende o programa enquanto usa |

### B. No Pensa, o que ficava em "Mais opções" fica à vista

Hoje Novo grupo, Ver lista, Encontrar, Versões e Baixar quadro só aparecem depois de tocar em "Mais opções" (`pensa/src/board/PensaBoardApp.tsx:467` e `1101`). O Explorador continua assim, com três botões à vista, porque o Guia pede para não exigir "manter tudo na memória".

| Página | Faixa | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|
| Pensa aberto | Construtor | Grupo, Ver lista e Encontrar vão para a esquerda; Versões e Baixar, para a barra | "manter um registro recuperável" | O que se usa sempre não fica escondido | Acha e separa as partes do plano |
| Pensa aberto | Inventor | Igual | "de modo que consiga retomá-las e alterá-las" | Mesmo lugar em todas as faixas | Volta ao plano sem procurar o botão |
| Pensa aberto | Arquiteto | Igual | "formatos acessíveis e recuperáveis" | Quadro e lista são duas formas da mesma ideia | Troca de forma com um toque |
| Pensa aberto | Visionário | Igual | "Organiza o trabalho de modo recuperável" | As versões ficam ao lado do nome | Compara e volta com segurança |
| Pensa aberto | Realizador | Igual, com a palavra ao lado do desenho | "Registrar decisões e referências de forma que possa retomá-las" | Nada fica só no desenho do botão | Retoma depois de dias sem abrir |

### C. O tipo da ideia aparece no cartão

Hoje a etiqueta e a cor de Ideia, Dúvida, Possibilidade e Decisão só aparecem no Arquiteto (`pensa/src/board/BoardCanvas.tsx:37` e `292`). Nas outras faixas o tipo existe, mas só se vê com a ideia aberta (`pensa/src/board/NodeEditor.tsx:161`). A "Ideia" comum fica sem etiqueta, para não encher o quadro.

| Página | Faixa | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|
| Pensa aberto | Construtor | Dúvida, Possibilidade e Decisão ganham desenho, palavra e cor | "quando os critérios estiverem visíveis" | Desenho e palavra juntos; a cor não conta sozinha | Vê o que falta resolver |
| Pensa aberto | Inventor | Igual | "distinguir suposição de informação verificada" | O que eu acho e o que eu conferi ficam diferentes | Não trata palpite como resposta |
| Pensa aberto | Visionário | Igual | "Registrar decisões, referências e contribuições com transparência" | Resumo primeiro, detalhe depois | Mostra o projeto a outra pessoa sem explicar tudo |
| Pensa aberto | Realizador | Igual | "Registrar decisões e referências de forma que possa retomá-las" | O quadro se explica sem abrir cada cartão | Lembra por que decidiu |

### D. Falar em vez de escrever, no Pensa

| Página | Faixa | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| Uma ideia aberta | Explorador | Só escrevendo (`pensa/src/board/NodeEditor.tsx:204`) | Entra "Falar", o mesmo microfone de outras telas | "leitura e escrita compartilhadas quando necessário" | Escrever não pode ser a barreira para ter a ideia | Guarda a ideia inteira, não só o que sabe escrever |

### E. Mudar o nome sem sair

Hoje o nome já muda na barra do Estúdio (`studio/src/components/layout/topbar/ProjectNameField.tsx:56`) e do Pinta original (`pinta/src/components/editor/EditorScreen.tsx:658`). No Pinta das outras faixas e no Molda, só pela galeria (`molda/src/components/gallery/RenameDialog.tsx`). O lápis ao lado do nome abre a mesma janela da galeria.

| Página | Faixa | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|
| Pinta e Molda | Explorador | "Produzir um registro curto" | A ação fica ao lado do que ela muda | Dá nome na hora em que a ideia aparece |
| Pinta e Molda | Construtor | "Ensinar arquivos, salvar e retomar" | Igual | Acha a criação depois |
| Pinta e Molda | Inventor | "de modo que consiga retomá-las e alterá-las" | Igual | Separa uma tentativa da outra |
| Pinta e Molda | Arquiteto | "Mantém uma organização que permite localizar e modificar partes" | Igual | Nome certo antes de levar para o jogo |
| Pinta e Molda | Visionário | "Organiza o trabalho de modo recuperável" | Igual | Entrega com nome claro |
| Molda | Realizador | "Registrar decisões e informações necessárias para retomar" | Igual | Não precisa voltar à galeria |

### F. O botão que termina, no mesmo lugar nas quatro ferramentas

O último botão da barra termina o trabalho: "Pronto!" no Pinta, no Molda e no Pensa, e "Compartilhar" no Estúdio, como no app. Hoje muda de ferramenta para ferramenta: no Estúdio é "Compartilhar" (`studio/src/components/layout/Topbar.tsx:649`); no Pinta e no Molda, o "Pronto!" existe no Explorador e, do Construtor em diante, só na aula (`pinta-faixa/ProntoDaFaixa.tsx`, `molda-faixa/FaiscaSceneBar.tsx:59-67`); no Pensa não existe. No Construtor do Molda, "Conferir" fica ao lado do "Pronto!", como já é na aula. Pôr no Mural vem depois do "Pronto!".

| Página | Faixa | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|
| Pensa | Explorador | "Conferir o resultado com a intenção inicial" | Um botão só para terminar, sempre no mesmo canto | Sabe como acabar em qualquer ferramenta |
| Pinta, Molda e Pensa | Construtor | "Revisar o plano ou a explicação depois de verificar o resultado" | Conferir e terminar ficam juntos | Confere antes de fechar |
| Pinta, Molda e Pensa | Inventor | "Revê uma decisão com base em uma informação ou critério explícito" | Terminar é separado de mostrar aos outros | Termina sem precisar publicar |
| Pinta, Molda e Pensa | Arquiteto | "escolha a entrega mínima que preserva seu propósito" | O fim do trabalho tem um lugar claro | Fecha uma versão e segue |
| Pinta, Molda e Pensa | Visionário | "Pedir uma entrega funcional com decisão de escopo" | Entrega e "Pronto!" não se confundem | Fecha a etapa com registro |
| Pensa | Realizador | "maneiras de retomar após interrupções" | Um ponto de parada visível | Para hoje e retoma outro dia |

No Realizador, o Pinta fica com "Ver desenho" e o Molda com "Ver modelo", que são os botões das ferramentas originais.

### G. No Pinta, "Ver mexer" e "Papel de seda" na tarefa Estados

O tocador da animação existe no Arquiteto e no Visionário (`pinta-faixa/ArquitetoEditor.tsx:1107` e `1136`, `pinta-faixa/VisionarioEditor.tsx:1277` e `1316`), mas a tela dessas duas faixas não tem botão que o ligue: a fileira de quadros esconde os dois (`pinta-faixa/ConstrutorQuadros.tsx:219` e `296`) e os textos "Ver mexer" e "Papel de seda" ficaram sem uso (`pinta-faixa/arquitetoCopy.ts:127-128`). Construtor e Inventor têm os dois.

| Página | Faixa | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|
| Pinta, estados e animação | Arquiteto | Voltam "Ver mexer" e "Papel de seda" | "Criar arte, interface, animação e som como partes de uma experiência" | A faixa anterior já tem os dois; uma faixa nova não perde o que a outra dá | Vê o movimento antes de decidir |
| Pinta, estados e animação | Visionário | Igual | "escolher movimentos considerando sua intenção" | Igual | Compara o ritmo com a intenção escrita |

## 2. O que ficou como está

| Página | Faixas | Conferido em | O que muda só no desenho ou na palavra |
|---|---|---|---|
| Estúdio em blocos, gavetas e palco | Todas | `studio/src/components/layout/Topbar.tsx:688-800`, `studio/src/official-extensions/cena-viva/CenaArrumacao.tsx:311-451` | Rodar (verde), Parar (vermelho) e Começo (azul) ficam em cima do jogo no Explorador, e Rodar (azul) e Parar na barra do Construtor em diante. Com uma gaveta aberta, a mesa anda para o lado para a gaveta não cobrir os blocos |
| Estúdio, gaveta de baixo | Construtor em diante | `studio/src/components/layout/classicDockTabs.ts` | "Valores do jogo" no Construtor e no Inventor e "Investigar" do Arquiteto em diante, como hoje |
| Estúdio, Versões do projeto | Explorador, Construtor e Inventor | `studio/src/components/layout/ExploradorVersoes.tsx:38`, `studio/src/studio/config.ts:94-97` | Só o desenho |
| Estúdio, Mais opções | Todas | `studio/src/components/layout/topbar/menuLayout.ts` | Os mesmos itens, ao lado, com desenho e palavra |
| Estúdio, materiais | Construtor em diante | `studio/src/components/assets/AssetsPanel.tsx:315-345`, `studio/src/components/assets/trazer/TrazerMateriais.tsx:39` | Uma janela só do Arquiteto em diante, como hoje |
| Estúdio, jogo com erro e jogo travado | Todas | `studio/src/core/i18n/shared/pt-BR.ts:128-131`, `studio/src/components/preview/PreviewIframe.tsx:1967` | "O preview parece travado" vira "O jogo parece travado". "Parar" e "Continuar esperando" são os de hoje, dentro do palco |
| Pinta, instrumentos e tarefas | Explorador ao Visionário | `pinta-faixa/FaiscaVectorEditor.tsx`, `InventorEditor.tsx`, `ArquitetoEditor.tsx`, `VisionarioEditor.tsx` | Ocupa a tela toda. As opções do instrumento ficam ao lado da folha |
| Pinta original | Realizador | `pinta/src/components/editor/EditorScreen.tsx`, `core/src/creator-tools/band-visual.ts:37-50` | Os mesmos instrumentos e painéis, com cor, desenho e palavra |
| Duas versões do mesmo desenho | Todas | `pinta/src/core/copy.ts:386`, `pinta/src/components/editor/EditorScreen.tsx:896` | O recado curto vira uma janela com os dois desenhos. A cópia já é feita hoje |
| Molda, peças, vistas e painéis | Explorador ao Visionário | `molda-faixa/faiscaScene.ts:43-90`, `molda-faixa/ConstrutorSceneParts.tsx:90-138`, `InventorSceneParts.tsx:95-112`, `ArquitetoPaineis.tsx:28`, `VisionarioSceneParts.tsx:93-130` | Só o desenho |
| Molda original | Realizador | `molda/src/core/copy.ts:448-489`, `935-1000`, `1085-1101`, `1505` | Pintar pixel a pixel continua só aqui |
| Carinhas | Todas | `pinta/src/components/editor/Carinhas.tsx:22-37`, `molda/src/components/editor/model/Carinhas3D.tsx:33` | O botão, que era só desenho, ganha o nome escrito. "Cancelar" vira "Agora não" |
| Usar num jogo | Explorador (galeria), Inventor, Arquiteto e Visionário (Conferir) | `molda/src/components/gallery/explorador/ExploradorModelsGallery.tsx:579`, `molda/src/core/faiscaSceneCopy.ts:996`, `2076` | Construtor e Realizador não têm. Eles trazem o modelo pelo Estúdio, como hoje. No app é uma frase; aqui a mesma frase aparece numa janela, com "Abrir o Estúdio" e "Ficar no Molda" |
| Pensa, quadro, ligar e versões | Todas | `pensa/src/board/PensaBoardApp.tsx:413-443`, `1200-1370`, `pensa/src/board/NodeEditor.tsx:339-353` | As listas de escolher viram botões e cartões. "Aplicar" vira "Guardar a ideia" |
| Pensa, legenda dos tipos e "Dúvida resolvida" | Só o Arquiteto | `pensa/src/board/BoardCanvas.tsx:325-334`, `pensa/src/board/NodeEditor.tsx:84-97` | Só o desenho |
| Pensa, pedir uma ideia ao Zappy | Construtor em diante | `pensa/src/board/PensaBoardApp.tsx:1247-1310`, `community-kids/src/app/(app)/pensa/page.tsx:58-62`, `core/src/age-bands/index.ts` (capacidade `ai`) | Só o desenho. No Explorador só aparece para quem já tem 9 anos e está numa turma dessa faixa, por isso não tem prancha |
| Zappy do Estúdio | Construtor em diante | `studio/src/components/tutor/ZappyPanel.tsx:667-1060` | Ganhou uma prancha própria, que faltava (`EdEstudioZappy`) |
| Estúdio, pôr personagens e cenários | Explorador | `studio/src/official-extensions/cena-viva/CenaArrumacao.tsx:329-458`, `CenaTrazer.tsx` | Só o desenho (`EdPor`, `EdTrazer`, `EdTrazerCenario`, `EdTrazerVazio`). Com a bandeja aberta, Cenários e "Tirar" saem da frente e voltam quando ela fecha; hoje a coluna rola. O + da gaveta vazia ganha a palavra "Desenhar um novo" |
| Um desenho entrou no jogo | Todas | `studio/src/core/i18n/editor/pt-BR.ts:258` | A frase "… entrou no jogo" aparece numa janela, com a figura |
| Molda, coluna do Arquiteto e do Visionário | Arquiteto e Visionário | `molda-faixa/ArquitetoSceneParts.tsx`, `VisionarioSceneParts.tsx` | As partes da coluna abrem e fecham, para caber sem rolar. Nenhuma saiu |
| Pensa mudou em outra janela | Todas | `pensa/src/board/PensaBoardApp.tsx:591-605` | "Sua edição" e "Guardado na conta" aparecem com a figura do quadro |
| Sair com mudança por guardar | Todas, no Molda | `molda/src/core/copy.ts:1242` | "Ficar na oficina" vira "Ficar aqui". No Estúdio e no Pinta o Voltar guarda sozinho |
| Não guardou e guardado neste computador | Todas | `studio/src/components/layout/frame/useStudioFrame.ts:38-50` | O recado fica abaixo da barra e não cobre o trabalho |

## O Estúdio do Explorador está fechado

O desenho novo do Estúdio do Explorador foi escolhido em 24/12/2026 (`gen/estudio-explorador.mjs`, página "7c" do canvas do Explorador). Os vídeos dos oito cursos de jogos gravam essa tela e as falas citam cor, desenho e lugar.

- **Pedido da Helena em 26/12/2026:** o jogo só começa no Rodar. Mudar um bloco para o jogo, com cada personagem onde está, e chama o Rodar com o contorno amarelo até a criança apertar. Por quê: a criança prevê, testa e observa, uma mudança de cada vez, em vez de ver o jogo recomeçar sozinho a cada bloco. Vale só no Explorador; Faísca, player e site exportado ficam como são.
- Não mudam: as seis gavetas (cor, figura e nome), os blocos, os menus, a mesa, o palco, Rodar, Parar, Começo, Personagens, Cenários, Verificar projeto (azul) e Enviar meu projeto (azul).
- Dentro da aula, nem a barra do alto muda.
- No Estúdio livre, a barra do alto é a mesma das quatro ferramentas. Sem Ponte, sem Zappy e sem Modo Pro, que não são desta faixa.
- As fotos saem de `gen/estudio-real.mjs`. A página "7b. Estúdio na aula, para gravar" do canvas do Explorador é a referência.
