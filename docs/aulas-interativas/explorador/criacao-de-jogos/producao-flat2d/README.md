# Criação de Jogos · Explorador · produção em flat 2D

Nenhum vídeo foi gravado. Aqui está tudo o que a gravação pede: 48 clipes em 650 planos, com o tempo estimado pela fala. Comece pelo [guia de produção e revisão](../../../../../scripts/cursos/estudio/REVISAO-DAS-AULAS.md) e pelo [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

| Ordem | Curso | A ideia | Vídeos | Tempo estimado | Storyboard |
| --- | --- | --- | --- | --- | --- |
| 1 | O robô explorador | Um programa é uma lista de ordens. O robô faz uma por vez, de cima para baixo. | 5 | 4 min 02 s | [storyboard](o-robo-explorador.storyboard.md) |
| 2 | Cadê o pássaro? | Cada personagem tem o seu programa. O toque em um não mexe no outro. | 6 | 4 min 24 s | [storyboard](cade-o-passaro.storyboard.md) |
| 3 | O peixe vai e volta | O que está dentro do Repetir acontece de novo. O que está fora acontece uma vez. | 6 | 4 min 29 s | [storyboard](o-peixe-vai-e-volta.storyboard.md) |
| 4 | Guarda-estrelas | O placar guarda um número. Cada regra do jogo muda esse número. | 6 | 4 min 27 s | [storyboard](guarda-estrelas.storyboard.md) |
| 5 | Decola, foguete! | O programa pode fazer uma pergunta. Se a resposta é sim, ele faz o que está dentro. | 7 | 5 min 06 s | [storyboard](decola-foguete.storyboard.md) |
| 6 | O resgate do sapo | Um personagem pode avisar o outro. Uma história grande é feita de pedaços pequenos. | 6 | 4 min 46 s | [storyboard](o-resgate-do-sapo.storyboard.md) |
| 7 | O foguete na mesa 3D | Na mesa 3D existe a altura. Para pousar, o foguete desce o mesmo tanto que subiu. | 6 | 4 min 18 s | [storyboard](o-foguete-na-mesa-3d.storyboard.md) |
| 8 | Meu jogo de explorador | Um jogo tem personagem, uma regra e um final. Para melhorar, mude uma coisa e teste. | 6 | 4 min 30 s | [storyboard](meu-jogo-de-explorador.storyboard.md) |
| | **Total** | | **48** | **36 min 02 s** | |

No estúdio de vídeo os oito formam um curso só, `criacao-de-jogos-explorador`, com o número de produção na ordem da tabela. Entregue um MP4 por aula, com 3 s entre as partes.

## O que vale em todos os vídeos

- **Abertura:** a Helena se apresenta, o Zappy fala uma frase com a voz dele e o jogo pronto roda na tela. A abertura só promete o que o jogo daquele curso faz.
- **Mesa vazia:** nenhum bloco vem pronto. O palco mostra como está antes e como fica depois de cada bloco.
- **Gavetas à vista:** no Estúdio do Explorador elas ficam na coluna da esquerda, com a figura e o nome embaixo, sempre no mesmo lugar. A fala diz a cor ou o nome da gaveta e, depois, o bloco.
- **Mudar alguém de lugar** pede o jogo parado: primeiro Começo, o botão azul, depois o dedo no personagem.
- **Pausas:** a pergunta termina, vem o silêncio, e só depois a resposta aparece. Na pausa de brincar, os personagens fazem o gesto junto com a criança.
- **Botões:** Verificar projeto fica à direita na faixa Objetivos do projeto, embaixo do editor. Enviar meu projeto fica na barra de cima, ao lado de Reduzir. Eles nunca aparecem soltos.
- **Quiz:** não tem vídeo. A página faz a pergunta, com o programa desenhado e uma figura por resposta.

## Personagens

- **Helena:** a professora, com o crachá à vista.
- **Zappy:** voz própria, uma frase por aparição. A Helena responde pelo nome.
- **Dedé:** moletom azul-marinho com estrela, jeans, tênis vermelho e óculos.
- **Debinha:** blusa rosa de manga comprida, jardineira jeans, presilha rosa e tênis branco de cadarço rosa.
- As crianças são cerca de 8% mais altas que na Faísca. Quem fala é a Helena; o Dedé ou a Debinha diz uma frase curta, no máximo uma vez por aula.

## Tela

1920 × 1080, 30 fps. Tudo o que importa fica entre x 84 e 1836 e entre y 92 e 1008.

## O que falta para gravar

1. Extrair do editor aberto a tela do Explorador: as gavetas com o nome embaixo, os blocos, os menus, o palco e a faixa de objetivos (o caminho está em `scripts/cursos/estudio/captura-cena-viva.mjs`, hoje só com os cursos da Faísca).
2. Gravar as falas de [vozes](../vozes/).
3. Montar as receitas a partir dos storyboards e revisar cada aula inteira.

## Conferir

```bash
bun docs/aulas-interativas-tecnico/qa/gerar-faixa-explorador-cena-viva.ts     # regrava tudo e confere as falas
bun test docs/aulas-interativas-tecnico/qa/faixa-explorador-cena-viva.test.ts
```

O teste dos toques monta cada parte no Estúdio de verdade, só com o que a fala manda, e confere os objetivos. Divida em dois grupos de quatro cursos para levar cerca de um minuto cada:

```bash
bun run --cwd packages/studio dev -- --port 5193 --host 127.0.0.1 --strictPort
bun scripts/cursos/estudio/conferir-passos-explorador.ts o-robo-explorador cade-o-passaro
```
