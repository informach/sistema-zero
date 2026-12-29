# Dentro das ferramentas: conferência

A área tem 30 telas na Faísca (com Trazer e TrazerVazio, da fileira "Pôr um personagem no jogo") e 358 nas outras seis faixas. Todas foram olhadas em foto. As que mudaram foram montadas de novo e olhadas outra vez.

Os caminhos do app começam em `packages/`. "Proposta" quer dizer que o app não mostra hoje; o motivo está em `mudancas/t9-editores.md`.

## 1. O que cada faixa permite nesta área

| Função | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador | Onde está no app |
|---|---|---|---|---|---|---|---|---|
| Blocos no Estúdio | sim | sim | sim | sim | sim | sim | sim | member-shell/src/server/studio-unlocks.ts:99 |
| Ponte | não | não | não | sim | sim | sim | sim | core/src/age-bands/index.ts:138-141 |
| Estúdio Pro | não | não | não | não | com curso concluído, no computador | igual | igual | core/src/age-bands/index.ts:142-146, members/src/application/studio/free-studio-access.service.ts |
| Python | vem do curso concluído, não da faixa | igual | igual | igual | igual | igual | igual | member-shell/src/server/studio-unlocks.ts:45-50 |
| Zappy de criação | não | só quem já tem 9 anos numa turma Explorador | sim | sim | sim | sim | sim | core/src/age-bands/index.ts:131-137, core/src/creator-tools/learner-tools.ts:116-128 |
| Rodar | verde, junto do palco | verde, junto do palco | azul, na barra | igual | igual | igual | igual | studio/src/components/layout/Topbar.tsx:688-800, preview/ClassicStage.tsx |
| Gaveta de baixo do Estúdio | não | não, nos blocos | sim | sim | sim | sim | sim | studio/src/components/layout/classicDockTabs.ts:28-52 |
| Valores do jogo, lista de conferência, Começo | não | não | sim | sim | não | não | não | member-shell/src/components/creator/studio-full-editor.tsx:352-358, preview/ConstrutorConferencia.tsx |
| Partes do projeto e fichas | não | não | não | sim | não | não | não | studio/src/components/preview/InventorPartes.tsx |
| Bandeja "Quem vai entrar" e gaveta "Trazer do Pinta" | sim, só figura e voz | sim, com a palavra | não | não | não | não | não | studio/src/official-extensions/cena-viva/CenaArrumacao.tsx:329-458, CenaTrazer.tsx |
| Janela "Trazer materiais" com várias fontes | não | não | não | não | sim | sim | sim | core/src/creator-tools/pedagogical-presentation.ts:144-146 |
| Pinta | básico: 6 instrumentos, 12 cores, poses | básico, com Refazer e partes | completo | completo | completo | completo | original | core/src/age-bands/index.ts:130-158, pinta/src/core/toolCuration.ts:42 |
| Camadas, pixel e mapas | não | não | sim | sim | sim | sim | sim | os mesmos, pinta/src/components/editor/mapTools/mapLevels.ts |
| Papel de seda no pixel | não | não | não | sim | sim | sim | sim | pinta/src/components/editor/pixel/pixelFaixa.ts:143-156 |
| "Ver mexer" e papel de seda na animação | poses | poses | sim | sim | proposta | proposta | sim | pinta/src/components/editor/faisca/ConstrutorQuadros.tsx:219 e 296 |
| Molda | básico | básico | intermediário | intermediário | profissional | profissional | original | core/src/age-bands/index.ts:130-158, core/src/creator-tools/band-visual.ts:46-51 |
| Carinhas no Pinta e no Molda | sim | sim | sim | sim | sim | sim | sim | pinta/src/components/editor/Carinhas.tsx, molda/src/components/editor/model/Carinhas3D.tsx |
| Quadro do Pensa | história em cinco partes | livre, com três botões à vista | livre | livre | livre, começa vazio | igual | igual | pensa/src/board/PensaBoardApp.tsx:285-291 e 467-484, pensa/src/board/faisca/FaiscaBoard.tsx |
| Tipo da ideia no cartão | não | não | proposta | proposta | sim | proposta | proposta | pensa/src/board/BoardCanvas.tsx:37 e 292 |
| "Dúvida resolvida" | não | não | não | não | sim | não | não | pensa/src/board/NodeEditor.tsx:85-97 |
| Pedir uma ideia ao Zappy, no Pensa | não | igual ao Zappy de criação | sim | sim | sim | sim | sim | community-kids/src/app/(app)/pensa/page.tsx:58-62, PensaBoardApp.tsx:1236-1300 |
| Versões no Estúdio | não | sim | sim | sim | não | não | não | studio/src/components/layout/ExploradorVersoes.tsx |
| Versões no Pensa | do adulto | sim | sim | sim | sim | sim | sim | pensa/src/board/PensaBoardApp.tsx:1305-1370 |
| Último botão no Estúdio | Compartilhar | igual | igual | igual | igual | igual | igual | studio/src/components/layout/Topbar.tsx:649 |
| "Pronto!" no Pinta e no Molda | sim | sim | só na aula; fora dela, proposta | igual | igual | igual | Ver desenho e Ver modelo | pinta/src/components/editor/faisca/ProntoDaFaixa.tsx, molda/src/components/editor/scene/faisca/FaiscaSceneBar.tsx:59-67 |
| "Pronto!" no Pensa | proposta | proposta | proposta | proposta | proposta | proposta | proposta | não existe hoje; PADRAO.md, "Barra das ferramentas", e mudancas/t9-editores.md, parte F |

## 2. Corrigido

**Estúdio, do Construtor ao Realizador**

- **EdEstudio, EdEstudioBlocos, EdEstudioMais, EdEstudioC e EstudioT:** refeitos peça por peça contra o app: nome e ordem dos botões, menu "⋯", gavetas e cores das categorias, modos, abas da gaveta de baixo e painéis. O último botão é "Compartilhar", amarelo.
- **EdEstudioPonte e EdEstudioCodigo:** a Ponte só do Inventor em diante; o código só do Arquiteto em diante.
- **EdEstudioZappy (tela nova), Construtor ao Realizador:** faltava o painel do Zappy, que existe no app.
- **EdTravou, sete faixas:** o aviso aparece dentro do palco, com "Parar" e "Continuar esperando", como no app. Na Faísca dizia "Ligar de novo".

**Pôr personagens e cenários no jogo (telas novas)**

- **EdPor, Explorador e Faísca:** a bandeja aberta pelo "Pôr" (na Faísca, o +), com os nove prontos na ordem do app e "Trazer do Pinta" no fim.
- **EdTrazer e EdTrazerCenario, Explorador:** a gaveta "Trazer do Pinta", em Personagens e em Cenários.
- **EdTrazerVazio (Explorador) e TrazerVazio (Faísca):** para quem ainda não desenhou.
- **Trazer, Faísca:** saiu "Pôr no jogo", que não existe no app. Um toque já põe no jogo. O visto verde mostra quem já está.
- As palavras batem com ProntoNoEstudio: "Pôr" e depois "Trazer do Pinta".

**Pinta**

- **Explorador:** partes com os nomes prontos do app (Céu, Chão, Personagem, Coisa, Detalhe).
- **Construtor ao Visionário:** camadas em grupos do Inventor em diante, ordem dos instrumentos do app, barra própria do pixel, ferramentas do mapa por nível. Saiu Dia e Noite do cenário.
- **Quadros e estados:** voltaram a escolha da animação, o ritmo e os estados.
- **Plano, Versões, Registro, Decisões, Entrega e Comparar:** textos do app.
- **Realizador:** instrumentos do Pinta original e "Ver desenho".

**Molda**

- **Cores e peças:** as de cada faixa no app. Os botões de zoom ficaram só no Realizador.
- **Explorador:** setas em cruz e "Ver de 3 jeitos".
- **Construtor:** grupos, Tamanho e Conferir. O painel de versões passou a existir (EdMoldaPainel).
- **Inventor:** Espelho, grupos e cores do projeto. **Arquiteto:** Referencial, Relações, Poses e Critérios. **Visionário:** Pivô, Cotas, Corte, Escala, Testar e Entrega. **Realizador:** as peças e os botões do Molda original.
- **EdMoldaUsar, seis faixas:** textos do app.

**Pensa**

- **EdPensaZappy, Explorador:** saiu, porque essa faixa não tem o Zappy de criação.
- **EdPensa, seis faixas:** a legenda dos tipos ficou só no Arquiteto. No Explorador, Começo, Acontece e Final são grupos com a cena dentro.
- **EdPensaPasso:** entraram as setas de levar, o grupo e a referência. "Dúvida resolvida" só no Arquiteto.
- **EdPensaLigar:** entrou "Já está ligada", com "Desligar".
- **EdPensaMudou:** a frase prometia guardar a sua edição nas versões, e o app não guarda. Agora manda baixar uma cópia.

**Carinhas, sete faixas**

- Abas "Estilos", "Detalhes" e "Desenhar", "Repor posição", "Caber aqui" e as sete cores do app. Na Faísca os nomes eram outros.
- **CarinhaMolda e CarinhaMoldaLado:** a fala é a do Molda. Antes era a do Pinta.
- **CarinhaOnde:** tocar na peça já abre. Saiu o "Continuar", que não existe no app.

**Janelas**

- **Todas as janelas, seis faixas:** o botão principal vem primeiro e "Agora não" vem depois, como manda o padrão. Estava ao contrário em EdNome, EdSair, EdImportou, EdDuasVersoes, EdPensaLigar, EdPensaZappy, EdEstudioMateriais e nas Carinhas.
- **EdNome e EdSair, seis faixas:** "Guardar o nome" e "Guardar e sair" ficaram verdes, como nas galerias e na aula.
- **EdImportou e EdDuasVersoes:** "Continuar" em amarelo. O recado diz o que entrou no jogo, com a frase do app.
- **EdNaoGuardou:** o jogo aparece rodando. Antes o palco dizia "já está guardado" e contradizia o aviso.
- **EdAjuda, Explorador:** "Chamar um adulto" em azul-noite.

**Faísca**

- **EdPensa:** a ideia vazia se chama "Minha ideia". Saiu "Ver a história", que só aparece com as cinco partes cheias. Entraram Refazer e o botão do adulto.
- **EdImportou:** "O desenho não entrou no jogo" e "Seu jogo continua aqui.", como no app.
- **EdDeite:** a janela saía cortada na tela do tablet.
- **PintaC e CarinhaC:** letra e abas maiores. Os instrumentos ficam em duas fileiras no celular.

## 3. Ficou, com o motivo

- **O modo "Blocos" sozinho no Construtor.** O app mostra um seletor com uma opção só. A tela não mostra, porque não há o que escolher.
- **Duas cores do Estúdio mais escuras que as do app.** O verde-água das áreas e o vermelho das Configurações, para a letra branca ficar legível.
- **Ouvir nas Carinhas até o Inventor.** No app só a Faísca e o Explorador têm; o padrão pede até o Inventor.
- **"Jogar meu mapa" na coluna do Pinta.** No app fica na barra, que já está cheia.
- **Telas do Molda mais altas no Inventor, no Arquiteto e no Visionário.** No app essa coluna rola. O desenho mostra tudo.
- **A foto do Estúdio na Faísca.** É a tela de hoje.
- **O que a conferência automática ainda acusa.** Cartões do Pensa e casas do mapa menores que 40 px (o quadro aparece reduzido e no app aproxima), cores de tinta e de arte, "Rodar" verde no Explorador e o nome "Ponte" de um modelo do Molda no Construtor.
- **No EdPor do Explorador, Cenários e "Tirar o Zappy" saem da frente enquanto a bandeja está aberta.** Hoje eles ficam embaixo e a coluna rola. Assim cabe tudo sem rolar.
- **A bandeja da Faísca é a de hoje, escura.** A janela Trazer continua clara, como as outras da Faísca.

## 4. Peça comum e dúvidas

**Peça comum**

- `faisca-uniformizacao-2026-12-24/gen/lib.mjs:92` (`janela`): a largura é sempre 880 px e corta em tela menor. Sugestão: no máximo a largura da tela menos 48.
- `gen/estudio-explorador.mjs` (`ladoJogo`): não cabe em 390 px. Ajustei por fora, na prancha do celular.
- **PensaAdulto da Faísca** (não é desta área): falta "Abrir o quadro livre", que existe no app (`pensa/src/board/faisca/FaiscaBoard.tsx:368`).
- O canvas do Inventor tem 2 vagas agora: uma foi para EdEstudioZappy.

**Dúvida para a Helena**

- **O Estúdio da Faísca.** O Explorador ganhou o desenho claro e a Faísca continua com o palco escuro. As duas faixas são vizinhas. Sugiro levar o desenho claro para a Faísca também, mas os vídeos dela já mostram o de hoje.
- **Planos com o Zappy, por dentro.** Do Construtor em diante, nenhuma tela mostra a conversa, a proposta e as missões. Decidir se entram neste desenho. No Explorador ficam fora.
- **A gaveta aberta em cima dos blocos.** Do Construtor em diante, a gaveta cobre parte da mesa. O desenho anda com a mesa para o lado; é uma mudança pequena no app.
- **"Ver mexer" no Pinta do Arquiteto e do Visionário.** O app tem o tocador e perdeu o botão. Parece um defeito, e o conserto vale mesmo sem o redesenho.
