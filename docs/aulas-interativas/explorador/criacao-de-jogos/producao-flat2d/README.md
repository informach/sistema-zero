# Criação de Jogos · Explorador · produção em flat 2D

Os oito roteiros foram reescritos em 24/12/2026, com tudo explicado passo a passo. **Os vídeos de O robô explorador e da aula 1 de Cadê o pássaro? são anteriores a essa revisão e precisam ser regravados.** O resto da trilha espera a gravação. Aqui está tudo o que ela pede: 51 clipes em 1173 planos, com o tempo estimado pela fala. Comece pelo [guia de produção e revisão](../../../../../scripts/cursos/estudio/REVISAO-DAS-AULAS.md) e pelo [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

| Ordem | Curso | A ideia | Vídeos | Tempo estimado | Storyboard |
| --- | --- | --- | --- | --- | --- |
| 1 | O robô explorador | Um programa é uma lista de ordens. O robô faz uma por vez, de cima para baixo. | 5 | 12 min 31 s | [storyboard](o-robo-explorador.storyboard.md) |
| 2 | Cadê o pássaro? | Cada personagem tem o seu programa. O toque em um não mexe no outro. | 6 | 13 min 42 s | [storyboard](cade-o-passaro.storyboard.md) |
| 3 | O peixe vai e volta | O que está dentro do Repetir acontece de novo. O que está fora acontece uma vez. | 6 | 12 min 44 s | [storyboard](o-peixe-vai-e-volta.storyboard.md) |
| 4 | Guarda-estrelas | O placar guarda um número. Cada regra do jogo muda esse número. | 7 | 14 min 00 s | [storyboard](guarda-estrelas.storyboard.md) |
| 5 | Decola, foguete! | O programa pode fazer uma pergunta. Se a resposta é sim, ele faz o que está dentro. | 7 | 15 min 02 s | [storyboard](decola-foguete.storyboard.md) |
| 6 | O resgate do sapo | Um personagem pode avisar o outro. Uma história grande é feita de pedaços pequenos. | 8 | 16 min 57 s | [storyboard](o-resgate-do-sapo.storyboard.md) |
| 7 | O foguete na mesa 3D | Na mesa 3D existe a altura. Para pousar, o foguete desce o mesmo tanto que subiu. | 6 | 13 min 36 s | [storyboard](o-foguete-na-mesa-3d.storyboard.md) |
| 8 | Meu jogo de explorador | Um jogo tem personagem, uma regra e um final. Para melhorar, mude uma coisa e teste. | 6 | 12 min 47 s | [storyboard](meu-jogo-de-explorador.storyboard.md) |
| | **Total** | | **51** | **111 min 19 s** | |

No estúdio de vídeo os oito formam um curso só, `criacao-de-jogos-explorador`, com o número de produção na ordem da tabela. Entregue um MP4 por aula, com 3 s entre as partes.

## O que vale em todos os vídeos

- **Abertura:** a Helena se apresenta, o Zappy fala uma frase com a voz dele e o jogo pronto roda na tela. A abertura só promete o que o jogo daquele curso faz.
- **Mesa vazia:** nenhum bloco vem pronto. O palco mostra como está antes e como fica depois de cada bloco.
- **Gavetas à vista:** no Estúdio do Explorador elas ficam na coluna da esquerda, com a figura e o nome embaixo, sempre no mesmo lugar. A fala diz a cor e a figura da gaveta e, depois, o desenho e o nome do bloco.
- **A receita de cada bloco:** onde ele mora, como é, o que faz e o que mudou na mesa, com um gesto por frase e no máximo um bloco nunca visto por parte. Está nas [Diretrizes](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md#a-receita-para-explicar-um-bloco-direção-de-24122026).
- **Direção:** a fala, a seta e o movimento dizem a mesma coisa. Quem demonstra dá um passo, para, e só então dá o próximo.
- **Mudar alguém de lugar** pede o jogo parado: primeiro Começo, o botão azul, depois o dedo no personagem.
- **Ritmo:** a fala segue normal, e a aula vai com calma. Depois de cada passo a fala para (*Tempo de ver*): a mão chega devagar, toca, e o resultado fica na tela antes do próximo passo. Abrir a gaveta e tocar no bloco são dois passos. Nunca mostre o passo seguinte com o anterior ainda acontecendo.
- **Pausas:** a pergunta termina, vem o silêncio, e só depois a resposta aparece. Na pausa de brincar, os personagens fazem o gesto junto com a criança.
- **Botões:** Verificar projeto fica à direita na faixa Objetivos do projeto, embaixo do editor. Enviar meu projeto fica na barra de cima, ao lado de Reduzir. Eles nunca aparecem soltos.
- **Quiz:** não tem vídeo. A página faz a pergunta, com o programa desenhado e uma figura por resposta.

## Personagens

- **Helena:** a professora, com o crachá à vista.
- **Zappy:** voz própria, uma frase por aparição. A Helena responde pelo nome.
- **Dedé:** moletom azul-marinho com estrela, jeans, tênis vermelho e óculos. Em O robô explorador ele tem 12 anos (`dede-inventor`): camisa vermelha aberta sobre camiseta azul-marinho.
- **Debinha:** blusa rosa de manga comprida, jardineira jeans, presilha rosa e tênis branco de cadarço rosa.
- As crianças são cerca de 8% mais altas que na Faísca. Quem fala é a Helena; o Dedé ou a Debinha diz uma frase curta, no máximo uma vez por aula.

## Tela

1920 × 1080, 30 fps. Tudo o que importa fica entre x 84 e 1836 e entre y 92 e 1008.

## O Estúdio vai mudar de desenho

O design system da plataforma (24/12/2026, `docs/propostas/padrao-plataforma-2026-12-24`) prevê outra tela para o Estúdio do Explorador. **Confira se ela já está pronta no app antes de gravar voz ou vídeo.** Os roteiros descrevem a tela pela cor, pelo desenho e pelo lugar, então a voz também muda. O que a proposta mostra de diferente:

| Hoje, nos roteiros | Na proposta |
| --- | --- |
| Rodar: botão verde com a bandeira, em cima do jogo | Botão azul com a bandeira e a palavra, embaixo do jogo |
| Começo: botão azul com a setinha que volta | Botão branco, com a palavra azul |
| Gaveta Mover: uma seta | Quatro setas em cruz |
| Bloco Andar: duas pegadas | Só a palavra, a seta e o número |
| Bloco do som: Som, com o alto-falante | Tocar, com a nota musical |
| Verificar projeto: botão azul | Botão verde |

Quando a tela nova estiver no app: capture de novo as peças, acerte essas frases nos oito cursos, regrave só as partes que mudaram e siga para o vídeo.

## Antes de gravar cada curso

Repita esta conferência a cada curso, mesmo que ele já tenha passado antes. Ajuste o que precisar na fonte **antes** da voz e do vídeo. Os critérios (artes, jogo, passo a passo, didática, simplicidade e ritmo) estão nas [Diretrizes](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md#conferir-tudo-antes-de-gravar-e-o-ritmo-do-vídeo-direção-de-24122026).

1. Leia o roteiro inteiro com o jogo aberto. O jogo pronto da primeira parte faz o que a aula ensina: mesmos lugares, direções e números.
2. Rode os três testes da seção Conferir só com o curso da vez e olhe as fotos: a trilha, os toques no Estúdio e o jogo pronto no player.
3. Faça no player cada parte, o quiz (uma resposta errada e a certa), o desafio extra e o envio.
4. Tire das falas e dos recados o que ensina a operar a ferramenta, como expandir o Estúdio ou arrastar a mesa. Isso fica nos tutoriais "Como fazer". O vídeo já abre no Estúdio grande.

## Como gravar o próximo curso

A gravação de O robô explorador é o modelo **técnico** (arte, câmera e mão); as falas e o exemplo do Dedé seguem o roteiro novo. Todos os comandos partem da raiz.

1. Tela do editor: suba o player com `PORT=5209 bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts`. Depois, `captura-explorador.mjs` extrai as gavetas, os blocos, os menus, o palco e as janelas, e `arte_explorador.py` grava as peças SVG e as medidas (`explorador-medidas.json`).
2. Grave as falas de [vozes](../vozes/) e alinhe cada tomada com `alinha.py`, com um corte em cada pausa e com `--soltar`, que devolve à palavra o som que o alinhador marcou como silêncio (sem ele a boca fecha antes da hora). Confira o "Oi!" do começo: se ele sair com menos de 0,2 s, corte a tomada logo depois dele.
3. Receita: parta de `receita_robo_explorador.py`, com a arte só daquele curso em um arquivo próprio, como `arte_robo_explorador.py`. Em `receita_cade_passaro.py` está o modelo do ritmo com calma: cada passo espera o tempo de ver, e a câmera e a mão só andam nele com `junto`. O EdiSVG aceita até 2.000 objetos por projeto e 4.000 vértices por traçado.
4. Monte e renderize com `producao.ts`. Una com `bun scripts/cursos/estudio/entregar-cena-viva.ts <curso> <aula>`, que junta só os vídeos daquela aula e pula as partes que são quiz. Reveja o MP4 com `cortes.py` e `revisar-camera.ts`.
5. Escreva o teste dos toques, como em `robo-explorador-producao.test.ts` e `cade-passaro-producao.test.ts`: cada toque cai dentro do controle que a fala cita.

## Conferir

```bash
bun docs/aulas-interativas-tecnico/qa/gerar-faixa-explorador-cena-viva.ts     # regrava tudo e confere as falas
bun test docs/aulas-interativas-tecnico/qa/faixa-explorador-cena-viva.test.ts
bun test docs/aulas-interativas-tecnico/qa/falas-explorador/receita-dos-blocos.test.ts     # a receita de cada bloco
```

O teste dos toques monta cada parte no Estúdio de verdade, só com o que a fala manda, e confere os objetivos. Divida em dois grupos de quatro cursos para levar cerca de um minuto cada:

```bash
bun run --cwd packages/studio dev -- --port 5193 --host 127.0.0.1 --strictPort
bun scripts/cursos/estudio/conferir-passos-explorador.ts o-robo-explorador cade-o-passaro
```

O terceiro joga o jogo pronto no player da aula, com os toques que a primeira parte manda, e guarda as fotos:

```bash
PORT=5209 bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts
node scripts/cursos/estudio/conferir-jogos-prontos.mjs o-robo-explorador cade-o-passaro
```
