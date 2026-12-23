# Criação de Jogos · Faísca · produção em flat 2D

São sete cursos curtos, com quatro vídeos cada: 28 clipes, 235 planos e pouco mais de 24 minutos (tempo estimado pela fala). Eles seguem o [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). A revisão que deu forma a esta versão está em [REVIEW.md](REVIEW.md).

| Ordem | Curso | A ideia | Vídeos | Tempo | Storyboard |
| --- | --- | --- | --- | --- | --- |
| 1 | Oi, Gato! | Uma coisa acontece primeiro, a outra depois | a01-p01 a p04 | 3 min 36 s | [abrir](oi-gato.storyboard.md) |
| 2 | Toca que eu pulo | Nada acontece até alguém tocar | a02-p01 a p04 | 3 min 25 s | [abrir](toca-que-eu-pulo.storyboard.md) |
| 3 | O caminho da estrela | Uma casa de cada vez, por mais de um caminho | a03-p01 a p04 | 3 min 27 s | [abrir](o-caminho-da-estrela.storyboard.md) |
| 4 | De novo, de novo! | O que está dentro do bloco se repete | a04-p01 a p04 | 3 min 33 s | [abrir](de-novo-de-novo.storyboard.md) |
| 5 | Acende e apaga | A luz está apagada ou acesa | a05-p01 a p04 | 3 min 23 s | [abrir](acende-e-apaga.storyboard.md) |
| 6 | Pega três estrelas! | Encostou, ganhou. Juntou três, acabou | a06-p01 a p04 | 3 min 16 s | [abrir](pega-tres-estrelas.storyboard.md) |
| 7 | Meu jogo na mesa 3D | Juntar o que já sabe | a07-p01 a p04 | 3 min 22 s | [abrir](meu-jogo-na-mesa-3d.storyboard.md) |

No estúdio de vídeo os sete formam um curso só, `criacao-de-jogos-faisca`, e cada um é uma aula de 1 a 7. As falas para gravar estão em [vozes](../vozes/), uma por pessoa: Helena, Zappy, Dedé e Debinha.

## O Estúdio dentro do vídeo

Os vídeos de montagem mostram a mesma tela que a criança usa. Ela não é uma gravação: cada parte foi extraída do editor aberto e virou desenho em SVG, com as letras em curva. A gaveta abre, o bloco sai dela, encaixa, e o jogo roda no palco.

- **Peças:** `art/aulas/estudio/faisca-cv-*.svg`. Cada aula tem a tela de fundo, o palco, as gavetas abertas, os blocos, os menus e o selo Parado ou Rodando. Os personagens, os cenários, a mão, os contornos e o botão Verificar projeto servem a todas.
- **Posições:** `scripts/cursos/estudio/cena-viva-medidas.json`, medidas no próprio editor. Nenhuma posição é estimada a olho.
- **Receita:** `scripts/cursos/estudio/receita_cena_viva.py`. A classe `Tela` põe a tela no quadro, `casa(coluna, linha)` acha o lugar do personagem no palco e `mao(...)` leva a mão até cada toque.

Quando o editor mudar de aparência, extraia as peças de novo:

```bash
bun run --cwd packages/studio dev -- --port 5193 --host 127.0.0.1 --strictPort
node scripts/cursos/estudio/captura-cena-viva.mjs .cache/estudio-aulas/cena-viva.json   # ou só uma aula: ... oi-gato
python scripts/cursos/estudio/arte_cena_viva.py
```

## Vídeos prontos

### Oi, Gato! · parte 1 · Primeiro e depois (a01-p01)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p01-2026-12-23T16-39-14-057Z-8d1503.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p01-2026-12-23T16-39-14-057Z-8d1503.pt-BR.vtt) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p01.json)

São 1.704 quadros em 1920 × 1080, 30 fps. A Helena apresenta o gatinho na praia e convida a escolher quantos passos ele dá. A tomada é `voz-7c42f0c7b83a16636a05428e`, com a fala do Zappy em separado. Pausas de 3 s em 00:29,23, 1 s em 00:34,51 e 2 s em 00:53,31. A sequência completa fica para a criança descobrir no jogo pronto.

A arte própria sai de [`arte_oi_gato.py`](../../../../../scripts/cursos/estudio/arte_oi_gato.py): a meia por cima do tênis, a parede lisa do quarto e o jogo pronto, igual ao que a aula mostra. O pé, a meia e o tênis são os da Computação.

O jogo da atividade fica parado até a criança tocar na bandeira verde, nos sete cursos. Antes, ele começava sozinho e entregava a resposta. O [teste da aula](../../../../../packages/community-kids/e2e-scenes/project-play.spec.ts) confere os sete; para ver um deles, abra `/project-play?oi-gato` na prévia local do Kids.

### Oi, Gato! · parte 2 · O gato anda (a01-p02)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02-2026-12-23T16-39-19-734Z-41a294.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02-2026-12-23T16-39-19-734Z-41a294.pt-BR.vtt) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02.json)

São 1.776 quadros. A voz é `voz-870e572d04ff8a56f36b6e27`. Há 2 s para responder em 00:11,58 e 3 s em 00:41,52. Após a previsão, a mão toca a bandeira tracejada, abre a gaveta azul, toca as pegadas e a bandeira verde e vai até a faixa de objetivos.

### Oi, Gato! · parte 3 · E depois, pula (a01-p03)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p03-2026-12-23T16-39-23-475Z-95136f.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p03-2026-12-23T16-39-23-475Z-95136f.pt-BR.vtt) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p03.json)

São 1.551 quadros. A voz é `voz-4bc886a4be4bba87fa0fa6eb`. A Helena espera 4 s em 00:10,02 para a brincadeira corporal. Entre 00:32,58 e 00:35,58, a criança pensa com os dois blocos azuis sem destaque. Na resposta, só o Pular acende. A recapitulação parte do Andar já encaixado.

As duas partes têm 45 quadros de margem em cada ponta e o volume dos outros cursos (−18 LUFS). Elas são o modelo dos outros dezoito clipes que se passam no Estúdio.

### Oi, Gato! · parte 4 · O gato do seu jeito (a01-p04)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04-2026-12-23T16-39-27-735Z-c5edcd.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04-2026-12-23T16-39-27-735Z-c5edcd.pt-BR.vtt) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04.json)

O jogo começa com uma casa e um pulo. A Helena escolhe duas casas, toca na bandeira e conta cada passo. O menu reaparece para a criança fazer a própria escolha. Manter os cinco números visíveis, a pausa de 25,24 a 28,24 s e os dois toques de envio. A legenda revisada no acervo mantém o nome de cada botão na mesma linha.

São 1.750 quadros com a tomada `voz-e2c96bab0dcaafcce8e134e5`. Enviar meu projeto fica na barra de cima. A pergunta “Como foi montar o seu jogo?” é opcional. Com autorização e suporte, a criança toca em Falar, fala, toca em Parar e confere o texto. Mostrar também como enviar sem responder.

```powershell
python -B scripts/cursos/estudio/receita_oi_gato_final.py
bun scripts/cursos/estudio/producao.ts lote criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04 1
```

## Ensaio antes da voz

O ensaio monta o clipe com o tempo estimado da fala. O filme dele é mudo e serve para conferir desenho, gesto e câmera antes de gastar uma gravação.

```bash
python scripts/cursos/estudio/receita_cena_viva.py
bun scripts/cursos/estudio/producao.ts ensaio criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02 1
bun scripts/cursos/estudio/producao.ts filme-mudo criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02 1
```

## Regras dos vídeos de montagem

1. **Confira a promessa da abertura no projeto final.** Só anuncie o que a criança vai fazer neste curso. Faça uma pergunta por vez. Dê tempo para pensar, sem outro comando nem destaque da resposta. Só então mostre o resultado.
2. **O toque é o gesto principal.** Um toque na gaveta, outro no bloco, e ele encaixa sozinho. A mão só arrasta em De novo, de novo!: na parte 2, o Pular entra no Repetir, e na parte 4, o sino.
3. **A mão chega antes da palavra que nomeia** e toca junto dela. Depois sai de cima, para o bloco encaixado ficar à vista.
4. **A tela começa inteira**, a câmera aproxima para o gesto e volta para o palco na hora da pergunta.
5. **Recapitule cada toque no momento da fala.** Reproduza a atividade com mouse e toque, a partir da mesa que a criança recebe. Mostre a gaveta aberta, a peça certa, o encaixe e o teste na bandeira. Não repita peças que já vieram da parte anterior.
6. **Quem está escondido some num corte** (`firme` na composição), mesmo quando a câmera anda devagar.
7. **Use o editor dentro da tela da aula.** Confira StudioBlockView e SectionProjectCheck no player Kids. No Estúdio expandido, Verificar projeto fica à direita na faixa Objetivos do projeto abaixo do editor. Enviar meu projeto só aparece na parte de entrega, na barra superior após Reduzir. Fora do modo expandido, procure Expandir e confira as quebras de linha. Aproxime a região com seus vizinhos e mantenha o botão no lugar. Use `arte_barra_estudio.py` e `Tela.foco`. Ajuste as medidas e a contagem de objetivos para cada parte.
8. **Valide a entrega com e sem voz.** A pergunta sobre a brincadeira é opcional. Não prometa microfone para toda conta. Teste a voz em Preciso de ajuda e em Enviar meu projeto. Confira se é possível revisar a transcrição antes de enviar. A legenda e o desenho devem distinguir Enviar meu projeto do Enviar da janela.

## Acervo

| No storyboard | Arte |
| --- | --- |
| Tudo do Estúdio: gavetas, blocos, menus, palcos, personagens, fantasma, `mao-crianca`, `bandeira-verde`, `placar-de-estrelas`, `botao-verificar` | `faisca-cv-*` |
| `quarto-claro`, `quarto-escuro` | `faisca-fin-quarto`, `faisca-fin-quarto-noite` |
| `quintal` | `faisca-voo-jardim` |
| `sala-de-dancar` | `faisca-toque-sala` |
| `mesa-de-brinquedos`, `mesa` | `faisca-mat-sala`, `faisca-mat-trilha-mesa` |
| `pe`, `meia`, `tenis` | `faisca-ordem-pe`, `faisca-ordem-meia`, `faisca-ordem-tenis` |
| `lampada`, `bola`, `livro`, `copo`, `ursinho`, `tablet` | `faisca-lampada`, `faisca-bola`, `faisca-livro`, `faisca-ordem-copo`, `urso-mel`, `faisca-tablet` |

Peças para desenhar junto do clipe que as usa: os quadrados no chão do quintal e a linha do trajeto (a03-p01 e a03-p04), o interruptor, a lâmpada do teto e o chinelo (a05-p01), a estrela de papel e a caixa com três lugares (a06-p01) e os cartões dos jogos (a07-p04).

## "Conheça a aula"

O bloco ensina a usar a página no momento em que a criança encontra cada coisa pela primeira vez. Não existe curso separado para isso.

| Tema | Onde entra | O que a criança acabou de encontrar |
| --- | --- | --- |
| O vídeo | Oi, Gato!, parte 1 | O primeiro vídeo da trilha |
| O Estúdio | Oi, Gato!, parte 2 | A primeira montagem |
| O jogo | Toca que eu pulo, parte 1 | Uma brincadeira de tocar |
| Os botões | O caminho da estrela, parte 2 | Tentar de novo e desfazer |

## Conferir

```bash
python docs/aulas-interativas/faisca/criacao-de-jogos/producao-flat2d/conferir.py
bun docs/aulas-interativas-tecnico/qa/gerar-faixa-faisca-cena-viva.ts     # storyboards, manifestos, roteiros e vozes
bun test docs/aulas-interativas-tecnico/qa/faixa-faisca-cena-viva.test.ts docs/aulas-interativas-tecnico/qa/oi-gato-producao.test.ts
```

Os manifestos novos usam a conferência "embaixo de um Quando". Importe-os no Admin depois que essa versão da plataforma estiver no ar.
