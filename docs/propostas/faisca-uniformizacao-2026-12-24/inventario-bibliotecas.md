# Bibliotecas e atividades da Faísca: inventário (staging, HEAD 100446c740)

Só li código. Não rodei teste, servidor nem build, e não alterei nada. As alturas, cores e raios vêm das classes e do CSS, não de medição na tela.
Li `faisca-mapa.tsx`, `faisca-jogos.tsx` e a maior parte dos outros no commit `d52d05f8ec`. De lá até HEAD, em `community-kids/src`, `member-shell/src` e `community-kids/public`, só mudou `encaixe.tsx`. As linhas continuam valendo.

**Raízes dos caminhos (tudo absoluto):**
- `CK` = `packages\community-kids`
- `MS` = `packages\member-shell`
- `UI` = `packages\ui`
- `CORE` = `packages\core\src\activity-games`
- `F` = `CK\src\components\kids\faisca`
- `B` = `CK\src\app\(app)\bibliotecas`
- `AL` = `MS\src\components\activity-library`
- `G` = `AL\games`
- `PC` = `CK\public\computacao-faisca`

## Resumo
- São **9 bibliotecas e 100 atividades**, com **4 famílias visuais** diferentes:
  1. **Ilhas:** Matemática (3 níveis) e Finanças Básico. Usa `fg-*` e Tailwind.
  2. **Planos/decisões:** Finanças Intermediário e Avançado. Usa `fp-*` e `dec-*`.
  3. **Computação:** iframe com HTML e CSS próprios.
  4. **Genérico da plataforma:** `Button` do ui e texto pequeno. Aparece em erros, avisos, retomada, avaliações, ficha comum e `LibraryStep`.
- A referência da casa (`fx-botao`, `fx-ouvir`, `FaiscaCabecalho`) quase não aparece nessas telas.
- Os maiores buracos são quatro:
  - a página da biblioteca dentro da trilha (`LibraryStep`);
  - `/atividades`;
  - os avisos e erros dentro do jogo;
  - a Computação inteira.

---
## 1. Bibliotecas e navegação

### 1.1 As nove bibliotecas
Toda atividade tem 3 rodadas e vale 3 estrelas.

| Biblioteca | Tema do mapa | Paradas / atividades | Dados |
|---|---|---|---|
| Matemática Básico | 3 ilhas (Contar, Formas, Pistas) + Desafio 3D, fundo `#bfe3f7` | 13 / 13 | `CORE\basico.ts:13,26` |
| Matemática Intermediário | ilhas, `#cdeedb` | 13 / 13 | `CORE\intermediario.ts:11,33` |
| Matemática Avançado | ilhas, `#e3dcfa` | 13 / 13 | `CORE\avancado.ts:14,20` |
| Ed. financeira Básico | Pagar, Escolher, Guardar, Planejar + Desafio da Faísca, `#fff0b8` | 9 / 9 | `CORE\financas.ts:8,19` |
| Ed. financeira Intermediário ("Moedinhas e escolhas") | mapa dos planos, `#e9eef5` | 9 / 17 | `CORE\financas-intermediario.ts:3` |
| Ed. financeira Avançado ("Moedinhas e planos") | mapa dos planos, `#e9eef5` | 9 / 17 | `CORE\financas-avancado.ts:4,23` |
| Computação Básico | mar com ilhas, `#bfe8fa` | 6 / 6 | `CK\src\components\kids\computacao\catalogo.ts:3` + `PC\roteiro.json` |
| Computação Intermediário | iframe próprio | 6 / 6 | `catalogo.ts:12` + `PC\intermediario\` |
| Computação Avançado | iframe próprio | 6 / 6 | `catalogo.ts:22` + `PC\avancado\` |

- **Como a tela reconhece a biblioteca:** pelos **títulos das atividades**, não pelo id. Matemática e Finanças usam `CORE\trilhas.ts:39`. Computação exige o conjunto exato de títulos.
- **De onde vêm os dados na tela:** `/api/bibliotecas`, `/api/bibliotecas/acervo/<id>` (páginas de 20), `/fichas/<atividade>/<revisão>` e `/tentativas`.
- Se cada biblioteca está publicada e licenciada no ambiente remoto: **não confirmado**.

**Títulos**
- **Matemática Básico:** Cada passarinho no seu ninho; O barquinho dos sapos; A balança das maçãs; O colar que se repete; Gira e encaixa; Zappy volta pra casa; Duas peças, um quadrado; Qual cobrinha é maior?; O que vem primeiro?; Quem é o monstrinho?; O que vai sair do saquinho?; Mostre do seu jeito; Quantos cubinhos?
- **Matemática Intermediário:** Duas minhocas para cada filhote; O ônibus da Debinha; A balança da melancia; O trem das figuras; A borboleta do espelho; Zappy passa pela maçã; A peça que sobra; Medir com dois blocos; A roda dos dias; Quem mora em cada casa?; Os dois saquinhos; Todas as roupas do Zappy; Quantos faltam para o cubão?
- **Matemática Avançado:** Ninguém fica de fora; O elevador da Debinha; As balanças do mercado; A figura que cresce; Quantos quadrados você vê?; O programa com defeito; Dá ou não dá?; A régua quebrada; Quantas noites faltam?; A pista que falta; As meias no escuro; Todas as bandeiras; Visto de cima
- **Finanças Básico:** Troca-troca; Mercadinho do piquenique; Preciso agora?; Duas barracas; Cofrinho da bola; Agora ou depois?; Cada moedinha num lugar; Lista do lanche; Desafio da Faísca
- **Finanças Intermediário:** Mercadinho; Duas para a viagem; Cartão e saldo; Chuva no parque; O suco e a entrega; Os pacotes; Quanto falta para a bola?; Guardar para depois; Dois destinos; Chega a tempo?; As duas caixas; O combinado; Para onde vai?; Sobe ou desce?; Na bolsa; Dois combinados; Meu plano para o parque (baú)
- **Finanças Avançado:** no publicado, o título vem com o sufixo "· Moedinhas e planos". Os 17 nomes estão em `CORE\financas-avancado.ts`; não os transcrevi.
- **Computação Básico:** Acenda o farol; Prepare a mesa; Onde guardar?; Está ligado?; Posso mostrar?; A festa do farol
- **Computação Intermediário:** A batida que volta; Luzes da festa; A campainha; Um som de dois jeitos; Pausa combinada; O recado viajou
- **Computação Avançado:** A ponte muda; Saídas do jardim; O sino da porta; Sinal de saída; Aviso à turma; Meu nome fica comigo

### 1.2 Passo a passo (Matemática e Finanças Básico)

| # | Tela | Onde | Textos | Botões |
|---|---|---|---|---|
| 0 | Lista de bibliotecas | `B\page.tsx:10-12` | — | `/bibliotecas` só redireciona para `/trilhas`. `LibrariesHome` e `LibrariesEntry` não são montados em lugar nenhum. **Hoje não há tela "Minhas bibliotecas" para a Faísca** |
| 1a | Biblioteca na trilha | `CK\src\app\(app)\trilhas\[id]\biblioteca\[libraryId]\page.tsx:66` → `CK\src\components\kids\band-tracks\library-step.tsx:16-143` | "Voltar à trilha {nome}", "Biblioteca inteira", "N atividades · N feitas", "Fechar e voltar à trilha" | Links de texto azul (min 44px, no alto e embaixo). Cartão `kids-carta` **roxo `#6b3fd1`**. Dentro, o mapa sem barra (`F\faisca-jogos.tsx:1103`). Sem Ouvir e sem Zappy |
| 1b | Mesma tela, biblioteca sem mapa | `library-step.tsx` | "Feita", "Começar", "Ainda não" | `fx-botao min-h-12 px-5 text-base`: o botão da casa encolhido para 48px |
| 1c | "Para fazer" (`/atividades`) | `CK\src\app\(app)\atividades\page.tsx:20-100` | "Para fazer" / "As atividades da escola, as sugestões da família e o que você começou." | `KidsBackButton showLabel`, sem `FaiscaCabecalho` e sem Ouvir. `PedidosFaisca` só é usado no Aprender (`CK\src\components\kids\para-fazer\para-fazer.tsx:389,553,649`) |
| 2 | Mapa inteiro por URL | `B\[libraryId]\library-activities.tsx:87,154-163` → `F\faisca-mapa.tsx:861,890` | Zappy: "Toque numa parada para brincar. Eu estou na N!" (`:117-146`). Legenda "Ilha 1 · Contar"… | Ver 1.3. **Não há botão "Começar"**: tocar na parada (`:396-504`) abre o jogo. O nome da parada só existe no aria |
| 3 | Abertura do jogo | `B\atividade\[activityId]\activity-sheet.tsx:376-408` → `F\faisca-jogos.tsx:598-796` | "Veja como joga", "Agora é a sua vez! Toque em Vamos!" | "Vamos!" / "Continuar o jogo" / "Abrindo...": amarelo, largura toda, 80/96px, raio 1.8rem, degrau 9px (`:569`). "Ver de novo" 44px, `text-sm` |
| 4 | Jogo | `B\tentativa\[attemptId]\attempt-player.tsx:244-260` → `AL\activity-player.tsx:505` → `G\faisca-game-stage.tsx:282-678` | A pergunta da rodada no balão | "Dica" âmbar, "Recomeçar" rosa, "Conferir" na cor da ilha, 80/96px, raio 1.6/2rem (`:606-669`) |
| 5 | Erro na resposta | `G\faisca-game-stage.tsx` | O retorno aparece no balão, borda âmbar | Não abre janela; a criança continua mexendo |
| 6 | Acerto | `G\faisca-game-chrome.tsx:231-367`, montado em `AL\activity-player.tsx:1059` | "Você ganhou uma estrela!" / "Você ganhou a última estrela!" | "Próxima rodada" / "Ver as estrelas" / "Guardando...": `fx-botao--g` amarelo com degrau 9px |
| 7 | Fim | `F\faisca-jogos.tsx:803-970` | "Você fez o jogo todo!", "Três rodadas, três estrelas.", "{feitas} de {total} paradas", "Você terminou a trilha inteira!" | Cartão amarelo "Próxima parada · N" (raio 1.9/2.1rem, 9px). "Voltar ao mapa" e "Jogar de novo" brancos, 64/72px, raio 1.4rem |

O "resumo" da Faísca é a tela 7. A rota `B\tentativa\[attemptId]\resumo` só serve ao Realizador.

### 1.3 Barra do mapa das ilhas (`F\faisca-mapa.tsx:621-737`)

| Peça | Medida |
|---|---|
| Voltar | quadrado branco 56px (raio 1.1rem) ou 68px (raio 1.4rem), sombra `0 6px 0 #8fb6cf`, ArrowLeft |
| Título | pílula: Matemática `#1b5cf3/#1343b8`; "Educação financeira" `#0d874b/#0a6e3c` |
| Níveis | Básico, Intermediário, Avançado; min 48/56px; ativo `#0f1a33` |
| Estrelas | pílula 56/60px |
| Ouvir | amarelo `#ffc02e`, sombra `0 6px 0 #b98100`, 56/68px |
| "Para o adulto" | não existe aqui |

### 1.4 O que muda em Finanças Intermediário e Avançado
- **Mapa** (`F\mapa-dos-planos.tsx`):
  - Tocar na parada só **seleciona**; um painel ao lado mostra os jogos (`:206-298`).
  - O botão principal `.fp-next` é **azul** `#1b5cf3/#1343b8`, raio 1.35rem, cerca de 73px, com ArrowRight. Textos: "Vamos!", "Continuar", "Jogar de novo", "Abrir o baú".
  - Outros textos: "Escolha uma atividade para brincar.", "Seu caminho", "Desafio final", "Parada N · Rodada M", "{total} de 48".
  - O baú fica **bloqueado**: "Complete uma rodada em cada parada para abrir o baú.", "Faltam estas paradas" (números de 44px).
  - "Ver o caminho" é texto sem cara de botão.
  - O título usa outro verde (`#0b7a54/#005639`) e a grafia "Educação **F**inanceira".
- **Jogo:** o palco é `fp-stage`, com ícone em cima da palavra no rodapé: "Pista", "Reiniciar", "Ver como" e "Pronto!" azul (`MS\src\styles\faisca-planos.css:471-521`).
- **Avançado, no acerto:** "Rodada N completa!", "Sua ideia", "Como você descobriu? Pode mostrar com o dedo.", "Ver minha jogada" (`G\faisca-game-chrome.tsx:255-309`).

### 1.5 Computação (iframe; hospedeiro em `CK\src\components\kids\computacao\mapa.tsx:53-467`)

| Tela | Onde | Textos e botões |
|---|---|---|
| Mapa | `PC\jogos.js:468-510` | "Computação", selo "Faísca • Básico", "N / 18". O nome da parada é **visível** no mapa. Convite `islandPlay`: "Vamos brincar?", "Próxima parada", "Continuar", "Todas as estrelas!" |
| Abertura | `PC\ilhas.js:312-333` | Pôster com fala do Zappy, "Assim é o jogo" e lista numerada. "Vamos!" / "Continuar o jogo" / "Jogar de novo": `btn primary big` na cor do tema, com Play |
| Jogo | `PC\jogos.js:699-752` | Tocar no Zappy repete a pergunta. "Dica" **amarela** (`sunny`), "Recomeçar" rosa `#fb6680`, "Conferir" na cor do tema (só em `plan` e `switch`) |
| Acerto | `PC\jogos.js:705-707` | **Sem janela**: a estrela surge no painel e o rodapé vira "Próxima rodada" / "Ver as estrelas" |
| Fim | `PC\jogos.js:755-765` | "Você fez o jogo todo!", "Três rodadas, três estrelas.", "Próxima parada · N" (não é amarelo), "Voltar ao mapa", "Jogar de novo" |
| Adulto | `PC\jogos.js:505-512` | `<dialog>` com "Para o adulto" e fechar de 40px |

- CSS do Básico (`PC\style.css`):
  - `.btn`: 62px, raio 21px, degrau 6px, 20px (`:127-141`)
  - `.back`: 62px (`:150`)
  - `.sunny`: `#ffc02e/#b98100` (`:205`)
  - `.big`: 76px, raio 25px, degrau 7px (`:531`)
  - `.actions .btn`: 74px
  - `.panel`: raio 34px
  - `dialog`: raio 28px
- Não li a fundo o CSS e o `jogos.js` do Intermediário e do Avançado: iguais ao Básico **não confirmado**.
- **O menu da plataforma continua visível durante o jogo.** A tela cheia só liga no Explorador (`mapa.tsx:88-96`).

---
## 2. Tipos de atividade

**As três molduras nativas**
- **A, padrão** (`GameStage`): barra com sair, nome, "Rodadas" em estrelas, "Para o adulto" e Ouvir amarelo. Balão com Zappy e outro Ouvir (contorno, 44px). Rodapé "Dica" e "Recomeçar". Acerto em janela; erro no balão.
- **B, planos** (`G\plano-stage.tsx:30-239`): a mesma barra, com rodadas em **números 1-2-3**. Ouvir sem moldura. "Pista", "Reiniciar", "Ver como", "Pronto!".
- **C, decisões** (`G\decisao-stage.tsx:356-537`): como a B, com "Quero prever", "Minha ideia", "Experimentar", "Testar no brinquedo", "Voltar ao cartão".

O despacho está em `G\faisca-game-fields.tsx:30-189`. Quem tem Conferir é decidido em `CORE\decides.ts:23-60`. **Sem Conferir, o último toque já responde.**

| Tipo | O que a criança faz | Componente | Conferir | Moldura |
|---|---|---|---|---|
| ninhos | reparte bichos e comida | `G\counting-games.tsx:523` | só no tema `filhotes` | A |
| barquinho | põe e tira passageiros | `G\counting-games.tsx:531` | não | A |
| balanca | equilibra os pratos | `G\counting-games.tsx:540` | sim | A |
| colar | continua a sequência | `G\counting-games.tsx:544` | sim, menos no trem | A |
| encaixe | gira e encaixa a peça | `G\shape-games.tsx:97` | não | A |
| caminho | monta o caminho do Zappy | `G\shape-games.tsx:223` | não | A |
| montagem | junta peças numa figura | `G\shape-games.tsx:441` | sim | A |
| medir | compara ou mede com blocos | `G\shape-games.tsx:746` | só com `fill` | A |
| sequencia | ordena as cenas | `G\story-games.tsx:25` | sim | A |
| pistas | acha o personagem pelas pistas | `G\story-games.tsx:199` | não | A |
| sorteio | diz se vai sair; no Básico, "Com certeza", "Pode ser", "Não tem como" | `G\story-games.tsx:282`, `G\saquinho.tsx:95` | não | A |
| desenho | mostra a quantidade desenhando | `G\drawing-game.tsx:77` | não | A |
| cubos3d | gira e conta cubos | `G\cubes-game.tsx:28` | só com `view` | A |
| espelho | completa o outro lado | `G\mirror-game.tsx:18` | sim | A |
| roda | gira a roda dos dias ("Voltar um dia") | `G\week-wheel-game.tsx:21` | não | A |
| casas | descobre quem mora onde | `G\houses-game.tsx:207` | sim | A |
| combinacoes | acha todas as combinações ("Tirar foto" violeta) | `G\combinations-game.tsx:243` | sim | A |
| Avançado: malha, molduras, dominos, regua, noites e as variantes das anteriores | figura que cresce, quadrados, peças de dominó, régua, contagem de noites | `G\av-jogos.tsx:44` → `av-jogos-a/b/c.tsx` e `av-a-*`, `av-b-*`, `av-c-*` | em malha, sim | A + kit `G\faisca-av-kit.tsx` ("Guardar", "Achei todos") |
| mercado | paga com moedinhas | `G\money-games.tsx:86` | não | A |
| mochila | separa o que precisa agora | `G\money-games.tsx:306` | não | A |
| cofrinho | guarda ou compra ("Comprar hoje") | `G\money-games.tsx:426` | não | A |
| potes | divide moedas por destino | `G\money-games.tsx:558` | sim | A |
| planejamento | monta um plano e testa | `G\plano-game.tsx:380` | "Pronto!" | B |
| decisoes | prevê, testa e decide | `G\decisao-stage.tsx:161,356`, `G\decisao-mesa.tsx` | "Pronto!" | C |
| Cartão de desafio (A a E), dentro de A, B e C | escolhe a alternativa | `G\faisca-card.tsx:26` | não | cartões violeta, Ouvir próprio |
| Computação (probe, plan, battery, table, sort, find, switch, choice) | testa pilhas, arruma, guarda, liga, decide | `PC\jogos.js` | só plan e switch | iframe |

Rodada de "criar" ou "achar todos" não tem Conferir: usa "Guardar" ou "Achei todos".

---
## 3. Janelas e estados

| Estado | Onde | O que mostra | Look |
|---|---|---|---|
| Carregando mapa ou atividade | `CK\src\components\kids\faixa\esperas.tsx:216-278` | "Abrindo o mapa", "Abrindo a atividade"; aos 8s, "Está demorando um pouco." com "Tentar de novo" e "Chamar um adulto" | Faísca, com Ouvir |
| Lista não veio | `library-activities.tsx`, `F\faisca-estados.tsx:79,123` | "As atividades não vieram agora" | Faísca |
| Vazio | `F\faisca-estados.tsx:158` | "Ainda não tem atividade aqui." | Faísca |
| Ver mais | `F\faisca-estados.tsx:243` | "Ver mais" | Faísca (verde) |
| Atividade não abriu | `activity-sheet.tsx:68-70,203-211` | "A atividade não abriu", "Esta atividade mudou.", "Esta atividade não abre agora." | Cabeçalho genérico |
| Falha ao começar | `activity-sheet.tsx` | "Não deu para começar agora." | Texto cru, sem Ouvir |
| Mapa sem internet | `F\faisca-mapa.tsx:854` | **Nada**: mapa com zero estrelas | Falha calada |
| Próxima parada falhou | `F\faisca-jogos.tsx:1071` | **Nada**: o cartão some | Falha calada |
| Sem internet no jogo | `AL\activity-player-api.tsx:261`; `AL\activity-player.tsx:277,577-584` | "Sem conexão. Tente de novo.", "Não deu para falar com a atividade agora. Tente de novo." | Genérico, `text-sm` |
| Resposta não guardou | `AL\activity-interactive-workspace.tsx:226,348-356` | "Não deu para guardar agora. Sua resposta continua aqui; tente de novo." | Genérico, `Button` redondo |
| Conflito entre telas | `activity-interactive-workspace.tsx:220,290-304`; `activity-player.tsx:593-614` | "O andamento mudou em outra tela. Atualize para continuar. Se mudou a resposta aqui, use a opção de carregar a resposta guardada no desafio.", "Atualizar andamento", "Carregar resposta guardada" | Genérico, texto longo, sem Ouvir |
| Versão nova | `activity-player.tsx:567-571` | "Esta atividade ganhou uma versão nova. Você continua nesta, com tudo o que já fez." | Genérico |
| Pausado | `activity-player.tsx:585-592` | "Retomar o jogo" | Genérico |
| Rodada já feita, revisitada | `activity-player.tsx:757-767` | "Próxima rodada" | `Button` redondo, diferente do amarelo do acerto |
| Sair no meio | `G\faisca-game-chrome.tsx:370-420`, montada em `activity-player.tsx:1077` | "Quer parar agora? O jogo fica guardado.", "Continuar jogando", "Parar e guardar" | Faísca, **sem Ouvir** |
| Sair no meio, Computação | `PC\ilhas.js:282` | Volta ao mapa sem perguntar | — |
| Para o adulto | `G\faisca-game-chrome.tsx:423-464` (montada em `activity-player.tsx:1084`); `F\mapa-dos-planos.tsx:302-318`; `PC\jogos.js:505` | Gaveta com a ficha do adulto | 3 desenhos |
| Demonstração | `F\demonstracao-do-jogo.tsx:49,133-147` | "Veja como joga", "Ver de novo" | Janela escura `#0f1a33` |
| Demonstração, planos | `G\plano-game.tsx:533-615` | "Veja como", "Pausar", "Continuar", "Ver de novo", "Ouvir demonstração" | Própria |
| Demonstração, decisões | `DemoDecisao`, linhas 81-159 (arquivo **não confirmado**) | "Assistir", "Pausar", "Ver de novo", setas | Própria |
| Dica | `G\faisca-game-stage.tsx:606-669` | A dica vai para o balão | "Dica" ou "Pista" |
| Retirado | `F\faisca-jogos.tsx:667-672` | "Esta versão foi substituída. Quem já começou continua; para começar, abra o jogo de novo pela biblioteca." | Texto longo e pequeno, sem Ouvir |
| Bloqueado (licença) | `F\faisca-jogos.tsx:701` | "Este jogo não está liberado para você agora." | **Sem botão e sem Ouvir** |
| Bloqueado (baú) | `F\mapa-dos-planos.tsx:206-298` | "Faltam estas paradas" | Só nos planos |
| Computação não abriu | `CK\src\components\kids\computacao\mapa.tsx:447` | A Faísca vê "Esta tela não abriu" (falta `faiscaTitulo`) | Faísca genérico |
| Computação não salvou | `PC\ilhas.js:396-400`; `PC\jogos.js:730-740` | "Não consegui guardar a estrela. Vamos tentar de novo?", "Tentar salvar de novo" | iframe |
| Avaliações | `B\[libraryId]\avaliacoes\page.tsx`; `AL\activity-assessment-list.tsx:60-92` | "Diagnósticos e simulados", "Responda no seu ritmo. Você vê a devolutiva depois de encerrar.", "Ver mais avaliações" | Todo genérico, sem Ouvir. Não achei simulado da Faísca no código; publicado: **não confirmado** |
| Atividade que não é jogo | `activity-sheet.tsx:410-490`; `attempt-player.tsx:261-273`; `activity-player.tsx` | "O que você vai fazer", "Como você quer fazer", "Começar", etapas Construir, Conferir, Jogar, Fechar, "Pausar", "Ainda falta" (`:1008`), "Concluir atividade" (`:1032`), "Recomeçar do zero" | Todo genérico. Se há alguma publicada para a Faísca: **não confirmado** |
| Lista sem mapa | `library-activities.tsx:164-258` | "Atividades" / "Cada atividade tem construir, testar, jogar e contar como foi.", "Ver a atividade" | Genérico |

O tablet da escola (`CK\src\app\escola\(tablet)\atividades\`) tem telas próprias. Não as detalhei.

---
## 4. Incoerências

**Referência da casa**
- `UI\src\styles\faixa-faisca.css`:
  - `.fx-botao` (`:228`): 68px, raio 1.375rem, degrau 6px
  - `--g` (`:257`): 84px, raio 1.625rem
  - `--amarelo` (`:275`), `--branco` (`:287`)
  - `.fx-ouvir` (`:296`): pílula branca, 52px, texto azul
- `CK\src\app\faisca.css:34`: `.fx-hero`, raio 2.25rem, degrau 8px
- `F\faisca-parts.tsx`: `FaiscaCabecalho` (`:47`) e `FaiscaBotao` (`:229`)

### 4.1 Mesma função, botões diferentes

| Função | Variantes encontradas |
|---|---|
| Voltar / sair | Branco 56/68, 6px `#8fb6cf` (mapa); 56/68, 5px na cor da ilha (jogo); 5px `ilha-escura` (fim); raio 1.35rem, `#9fd8b8` (planos); link azul em cima e embaixo (`LibraryStep`); `KidsBackButton` com texto (ficha, lista, `/atividades`); 62px, raio 21px (Computação) |
| Ouvir | Quadrado amarelo (mapa, jogo, fim); branco na abertura (`faisca-game-chrome.tsx:223`); pílula `fx-ouvir`; contorno 44px (`MS\src\components\zappy-ouvir-button.tsx:89-135`); ícone azul solto (planos); amarelo com palavra (Computação). **No jogo há dois "Ouvir" ao mesmo tempo** |
| Começar / seguir | Amarelo 9px ("Vamos!", "Próxima rodada", "Próxima parada"); azul `fp-next`; cor do tema (Computação); `Button` redondo (genérico); `fx-botao` de 48px (`LibraryStep`) |
| Conferir | "Conferir" na cor da ilha (A); "Pronto!" azul (B, C); "Conferir" na cor do tema (Computação) |
| Dica | "Dica" âmbar; "Pista" branca; "Dica" amarela |
| Recomeçar | "Recomeçar" rosa claro; "Reiniciar" branco; "Recomeçar" rosa forte `#fb6680` |
| Demonstração | "Veja como joga" / "Veja como" / "Ver como" / "Assistir". Computação usa lista "Assim é o jogo", sem demonstração |
| Tentar de novo | `TentarDeNovo` azul grande (`F\faisca-estados.tsx:55`) e `Button` redondo ou contorno (genérico) |
| Acerto da rodada | Janela (A, B, C) ou troca do rodapé (Computação) |

### 4.2 Cor, forma, ícones
- **Amarelo com dois sentidos:** ação principal nas ilhas; Ouvir e Dica na Computação.
- **Finanças com dois verdes e duas grafias:** `#0d874b` com "Educação financeira" e `#0b7a54` com "Educação Financeira".
- **Biblioteca roxa** (`#6b3fd1`) só no `LibraryStep`.
- **Raios:** 1.1, 1.35, 1.375, 1.4, 1.6, 1.8, 1.9, 2 e 2.1rem; 21, 25, 28 e 34px; e `rounded-full` (`GameButton`, `G\faisca-game-kit.tsx:220`).
- **Degraus:** 3, 5, 6, 7, 8 e 9px.
- **Estrela vazia:** `#c9d3e3`, `#9fb3c8`, slate-300, `#58c88c`, dourado tracejado, `#e2ebf6`.
- **Rodadas:** estrelas (A, Computação) ou números 1-2-3 (B, C).
- **Balões:** `fx-balao`, borda 4px com 3 tons, borda azul 3px (`fp-ask`), balão do mapa, `.speech` e `.bubble`.
- **Foco do teclado:** tinta escura 4px; `#1343b8` (planos); `#7856db` (decisões).
- **Ícones:** lucide, SVG próprio no mapa, arte desenhada nos planos e outro conjunto na Computação.

### 4.3 Alvos pequenos (até 48px, para 5 e 6 anos)
- "Ver de novo": 44px (`F\demonstracao-do-jogo.tsx`)
- `small` dos planos: 44px (`G\plano-game.tsx:20`)
- Números do baú: 44px
- Ouvir dos balões e cartões: 44px
- Links do `LibraryStep`: 44px
- "Começar" do `LibraryStep`: 48px
- Fechar do diálogo da Computação: 40px

### 4.4 Texto sem Ouvir
- Janela de sair
- Jogo retirado e jogo bloqueado
- Todos os avisos e erros dentro do jogo
- `LibraryStep` e `/atividades`
- Lista comum, ficha comum e avaliações
- Nome da parada no mapa das ilhas: invisível para a criança; só a Computação o escreve

### 4.5 Navegação (parecem defeitos, não só visual)
1. **O voltar do mapa dos planos ignora a origem.** `F\mapa-dos-planos.tsx:131` vai sempre a `/bibliotecas`, que redireciona para `/trilhas`.
2. **O fim do jogo perde a origem `de`** ao abrir a próxima parada (`F\faisca-jogos.tsx:1088`).
3. **"Voltar às bibliotecas"** é o texto padrão (`F\faisca-mapa.tsx:896`), mas essa lista não existe mais.
4. **Mesmo gesto, efeito diferente:** tocar na parada abre o jogo nas ilhas e na Computação, mas só seleciona nos planos.
5. **Entrada diferente:** na trilha, Matemática e Finanças abrem num cartão com o mapa embutido; Computação abre o mapa inteiro.
6. **Mapa sem internet mostra zero estrelas**, como se a criança não tivesse jogado.

### 4.6 Prioridade sugerida (opinião minha)
1. Um só conjunto: Voltar, Ouvir, ação principal, Conferir, Dica e Recomeçar, com um nome, uma cor e um ícone cada.
2. `LibraryStep` e `/atividades` com `FaiscaCabecalho` e Ouvir.
3. Avisos e erros do jogo num cartão com Zappy, Ouvir e botão grande.
4. Moldura B/C alinhada à A.
5. Computação com as mesmas medidas e o jogo em tela cheia.

---
## 5. Como fotografar sem subir o Next
Não rodei nenhum destes comandos.

**Matemática e Finanças: componentes e CSS reais, API simulada.** Na pasta `CK`:

`bun tests/visual/serve-activity-interactive-preview.ts` (porta 4328, ou `ACTIVITY_PREVIEW_PORT`). Monta o pacote ao subir; suba de novo depois de editar.

| Tela | Endereço em `http://127.0.0.1:4328/` |
|---|---|
| Jogo | `?jogo=N&rodada=1..3&nivel=intermediario\|avancado\|financas-basico\|financas-intermediario\|financas-avancado` (sem `nivel`, Matemática Básico) |
| Abertura | `?tela=abertura&jogo=N&nivel=…` |
| Mapa | `?tela=trilha&nivel=…&feitas=N` |

Parâmetros em `CK\tests\visual\activity-interactive-preview.tsx:37-58,301-306`. Um endereço direto para a tela de fim: **não confirmado**.

**Com essa prévia no ar (também em `CK`):**

| Comando | O que faz |
|---|---|
| `node tests/visual/varrer-aberturas.mjs --so=basico:9 --fotos=<pasta> --largura=1280x800` | Aberturas |
| `node tests/visual/varrer-atividades.mjs --so=<nivel>:<jogo> --fotos=<pasta>` | Jogos em 1366×768, 1024×768 e 390×844 |
| `node tests/visual/arrastar-atividades.mjs --so=<nivel> [--toque] [--parte=1/2]` | Arraste, não é para foto |
| `tests/visual/capture-activity-interactive.ts` | Capturas em `CK\tmp\activity-interactive-captures`; usa `ACTIVITY_CHROMIUM_PATH`; comando exato **não confirmado** |

**Independentes (em `CK`):**

| Comando | Cobre |
|---|---|
| `node tests/faisca-visual-browser.mjs [rota...]` | Início, Aprender, curso, Criar, espaço, aula e estados. **Nenhuma biblioteca ou atividade.** Bom para fotografar a referência da casa |
| `node tests/esperas-browser.mjs --fotos` | Esperas e falhas, inclusive mapa e atividade |
| `node tests/explorador-bibliotecas-browser.mjs --fotos` | Só Explorador, mas monta também a Computação em iframe. **Melhor modelo para copiar** |
| `node tests/activity-player-browser.mjs` | Player genérico, que não é jogo |
| `node tests/escola-atividades-browser.mjs` e `node tests/escola-atividade-browser.mjs` | Tablet da escola |

**Lacunas, sem prova pronta hoje:** Computação da Faísca, `LibraryStep` na trilha, `/atividades` na Faísca, avaliações, e os avisos de conflito, versão nova e pausa dentro do jogo.

Pasta das fotos do `esperas` e do `faisca-visual`: `.cache/fase1-familias/` (`esperas` e `faisca-visual`).

---
## 6. Não confirmado
- Publicação e licença remota de cada biblioteca.
- Existência de avaliação ou atividade que não seja jogo publicada para a Faísca.
- CSS e telas de jogo da Computação Intermediário e Avançado.
- Medidas reais na tela: nada foi renderizado.
