# Criação de Jogos · Faísca · produção em flat 2D

Comece pelo [guia de produção e revisão](../../../../../scripts/cursos/estudio/REVISAO-DAS-AULAS.md). Entregue os vídeos em `Vídeos/Sistema Zero - Estudio SVG/Faísca/Criação de Jogos/NN - Nome do jogo/` e mantenha os editáveis no acervo privado.

São sete cursos curtos, com 36 clipes em 13 aulas, 480 planos e cerca de 36 minutos (tempo estimado pela fala). Eles seguem o [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). A revisão que deu forma a esta versão está em [REVIEW.md](REVIEW.md).

| Ordem | Curso | A ideia | Vídeos | Tempo | Storyboard |
| --- | --- | --- | --- | --- | --- |
| 1 | Oi, Gato! | Uma coisa acontece primeiro, a outra depois | a01-p01 a p04 | 3 min 59 s | [abrir](oi-gato.storyboard.md) |
| 2 | Toca que eu pulo | Nada acontece até alguém tocar | a02-p01 a p04 | 3 min 33 s | [abrir](toca-que-eu-pulo.storyboard.md) |
| 3 | O caminho da estrela | O caminho e a reação na chegada | a03-p01 a p05 | 2 min 44 s + 1 min 59 s | [abrir](o-caminho-da-estrela.storyboard.md) |
| 4 | De novo, de novo! | O que está dentro do bloco se repete | a04-p01 a p05 | 2 min 28 s + 1 min 49 s | [abrir](de-novo-de-novo.storyboard.md) |
| 5 | Acende e apaga | A luz está apagada ou acesa | a05-p01 a p05 | 2 min 52 s + 2 min 30 s | [abrir](acende-e-apaga.storyboard.md) |
| 6 | Pega três estrelas! | Encostou, ganhou. Juntou três, acabou | a06-p01 a p08 | 3 min 14 s + 3 min 08 s + 2 min 17 s | [abrir](pega-tres-estrelas.storyboard.md) |
| 7 | Meu jogo na mesa 3D | Juntar o que já sabe | a07-p01 a p05 | 3 min 05 s + 2 min 10 s | [abrir](meu-jogo-na-mesa-3d.storyboard.md) |

No estúdio de vídeo os sete formam um curso só, `criacao-de-jogos-faisca`, e cada curso tem um número de produção de 1 a 7. Os números 3, 4, 5 e 7 geram duas aulas para a criança; o 6 gera três. As falas para gravar estão em [vozes](../vozes/), uma por pessoa: Helena, Zappy, Dedé e Debinha.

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

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-criacao-de-jogos-faisca-a01-p03-2026-12-23T19-44-21-694Z-e0d109.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-criacao-de-jogos-faisca-a01-p03-2026-12-23T19-44-21-694Z-e0d109.pt-BR.vtt) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p03.json)

São 1.551 quadros. A voz é `voz-4bc886a4be4bba87fa0fa6eb`. Em 00:10,02 a fala para por 4 s, e a Helena repete o passinho e o pulo com a criança. Entre 00:32,58 e 00:35,58, a criança pensa com os dois blocos azuis sem destaque. Na resposta, só o Pular acende. A recapitulação parte do Andar já encaixado.

As duas partes têm 45 quadros de margem em cada ponta e o volume dos outros cursos (−18 LUFS). Elas são o modelo dos outros dezoito clipes que se passam no Estúdio.

### Oi, Gato! · parte 4 · O gato do seu jeito (a01-p04)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04-2026-12-23T16-39-27-735Z-c5edcd.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04-2026-12-23T16-39-27-735Z-c5edcd.pt-BR.vtt) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04.json)

O jogo começa com uma casa e um pulo. A Helena escolhe duas casas, toca na bandeira e conta cada passo. O menu reaparece para a criança fazer a própria escolha. Manter os cinco números visíveis, a pausa de 25,24 a 28,24 s e os dois toques de envio. A legenda revisada no acervo mantém o nome de cada botão na mesma linha.

São 1.750 quadros com a tomada `voz-e2c96bab0dcaafcce8e134e5`. Enviar meu projeto fica na barra de cima. A pergunta “Como foi montar o seu jogo?” é opcional. Com autorização e suporte, a criança toca em Falar, fala, toca em Parar e confere o texto. Mostrar também como enviar sem responder.

```powershell
python -B scripts/cursos/estudio/receita_oi_gato_final.py
bun scripts/cursos/estudio/producao.ts lote criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04 1
```

### Toca que eu pulo · a aula inteira (a02-p01 a p04)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-2-2026-12-23T21-56-14-644Z-0fe77d.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-2-2026-12-23T21-56-14-644Z-0fe77d.pt-BR.vtt) · [Notas de câmera](aula-02.camera.json) · [Receita](../../../../../scripts/cursos/estudio/receita_toca_que_eu_pulo.py)

É um MP4 só, com 6.211 quadros (03:27,03), e 3 s entre uma parte e outra: 45 quadros no fim de cada parte e 45 no começo da seguinte. Na plataforma entra um vídeo por parte, e os quatro ficam guardados no pacote.

| Parte | Começa em | Quadros | Voz da Helena | Pausas para a criança (tempo da parte) |
| --- | --- | --- | --- | --- |
| 1 · Estátua! | 00:00,00 | 1.216 | `voz-547b24544154a48598a5993d` | 3 s em 00:20,11 |
| 2 · Tocou, pulou | 00:40,53 | 1.796 | `voz-d42f68ab2e454bc735eb40eb` | 2 s em 00:13,93 e 3 s em 00:40,59 |
| 3 · Tocou, fez um som | 01:40,40 | 1.411 | `voz-234940a06230e38221b4f579` | 3 s em 00:08,42 e 3 s em 00:30,07 |
| 4 · A resposta é sua | 02:27,43 | 1.788 | `voz-0641458fdf003e5e3aa9ec75` | 4 s em 00:07,62 e 3 s em 00:37,43 |

O Dedé fala na parte 1 (`fala-dede-toca-1`) e o Zappy na parte 4 (`fala-zappy-toca-1`). A parte 1 termina na pergunta “O que será que ele faz?”, sem pausa própria: a troca de parte já dá o tempo de pensar.

A arte própria sai de [`arte_toca_que_eu_pulo.py`](../../../../../scripts/cursos/estudio/arte_toca_que_eu_pulo.py): os blocos Som e Carinha, os dois menus e os contornos. O som da palma dentro do jogo é o efeito `palma-do-jogo`; `palma` é só para quem bate palma em cena. Na parte 3, a Helena bate as duas palmas de novo com a criança. Na parte 4, ela espera curiosa, mostra a surpresa e depois faz feliz, triste, brava e surpresa ao lado do menu, cada uma na sua palavra. Cada filme aceita até 2.000 objetos SVG, e um Estúdio inteiro usa centenas: a parte 4 usa a mesma tela em mais de uma explicação.

```bash
python -B scripts/cursos/estudio/receita_toca_que_eu_pulo.py          # ou só uma parte: ... 3
bun scripts/cursos/estudio/producao.ts montar criacao-de-jogos-faisca/criacao-de-jogos-faisca-a02-p01
bun scripts/cursos/estudio/producao.ts filme criacao-de-jogos-faisca/criacao-de-jogos-faisca-a02-p01
bun scripts/cursos/estudio/unidade.ts unir criacao-de-jogos-faisca 2   # as quatro partes num MP4
```

Feche o roteiro e rode o gerador antes de filmar: mudar uma linha dele pede os quatro filmes de novo.

### O caminho da estrela · duas aulas (a03-p01 a p05)

Cada aula tem seu manifesto, MP4 e pacote EdiAula. Os códigos das partes seguem a ordem do curso inteiro. O número 3 dos arquivos é o índice do curso no catálogo de produção. Para revisar uma parte, abra o ZIP no EdiAula e use **Editar no EdiSVG**.

Aula 1 começa com o exemplo da Debinha e o jogo para observar. No editor, só o cenário e os personagens vêm prontos. A criança cria Começar e compara um e dois passos no mesmo Andar. Um segundo Andar muda a direção. A chegada ainda é silenciosa.

Aula 2 retoma o caminho na mesma cadeia de projeto. O exemplo de entrada sem histórico contém apenas o caminho da primeira aula. A criança monta Encostar com gato e estrela, acrescenta Som e depois Carinha. Só o último trecho mostra o envio. O recado é opcional.

**Aula 1 · O caminho do gato** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-3-2026-12-23T19-43-43-994Z-9f9462.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-3-2026-12-23T19-43-43-994Z-9f9462.pt-BR.vtt) · [Manifesto](../o-caminho-da-estrela/aula-1.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 1 | 00:00.000 | 0 | `voz-8842ffda80ff86645f7b95b1` |
| 2 | 00:38.833 | 1165 | `voz-e44117c034a2cd0cb7b3b7d2` |
| 3 | 01:40.900 | 3027 | `voz-383f88963a3abbf8881d8dc6` |

**Aula 2 · A festa da chegada** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-3-2026-12-23T18-53-16-957Z-70f789.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-3-2026-12-23T18-53-16-957Z-70f789.pt-BR.vtt) · [Manifesto](../o-caminho-da-estrela/aula-2.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 4 | 00:00.000 | 0 | `voz-204a5f0afb0e1f5f6690511d` |
| 5 | 01:01.700 | 1851 | `voz-622aed00baf130802d1e5b48` |

Na parte 1, a Debinha espera com cara de curiosa e faz “e agora?” com as mãos, sem apontar o caminho. Na parte 2, a mão mostra o que é apontar e sai antes da pergunta. A fala da Debinha usa `fala-debinha-estrela-1`. Há 45 quadros de margem de cada lado da troca de parte. Os tempos de corte começam do zero em cada MP4. Confira as [notas de câmera](aula-03.camera.json) ao ajustar as falas.

Para reproduzir, atualize o repositório privado de produção e rode na raiz do Sistema Zero. A última linha separa os dois pacotes pelos manifestos. Para montar só uma aula, acrescente 1 ou 2 ao final dela.

```bash
python -B scripts/cursos/estudio/insumos.py
python -B scripts/cursos/estudio/receita_estrela.py
bun test docs/aulas-interativas-tecnico/qa/o-caminho-da-estrela-producao.test.ts
bun scripts/cursos/estudio/unidade.ts lote criacao-de-jogos-faisca 3
bun scripts/cursos/estudio/entregar-cena-viva.ts o-caminho-da-estrela
```

### De novo, de novo! · duas aulas (a04-p01 a p05)

A mesa começa vazia, só com o sapo no palco. Na aula 1, a criança põe Começar, Repetir e Pular, vê dois pulos e troca o número. Na aula 2, ela retoma o jogo, põe o Sino e descobre que ele ficou do lado de fora do Repetir: o sino toca uma vez só, no fim. Depois, leva o bloco com o dedo para dentro e envia o jogo.

**Aula 1 · O sapo pula de novo** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-4-2026-12-23T21-54-09-433Z-4e6e0c.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-4-2026-12-23T21-54-09-433Z-4e6e0c.pt-BR.vtt) · [Manifesto](../de-novo-de-novo/aula-1.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 1 | 00:00.000 | 0 | `voz-d9c24786bb00d91912b1f81f` |
| 2 | 00:38.633 | 1159 | `voz-f2a879cf4ec325427363d3f7` |
| 3 | 01:48.033 | 3241 | `voz-f5941d96e98c6fc96149a37f` |

**Aula 2 · A música da dança** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-4-2026-12-23T21-55-11-616Z-eaf699.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-4-2026-12-23T21-55-11-616Z-eaf699.pt-BR.vtt) · [Manifesto](../de-novo-de-novo/aula-2.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 4 | 00:00.000 | 0 | `voz-ac989e7d2fb551af9014bac0` |
| 5 | 00:52.667 | 1580 | `voz-ecbb51b3fb6eedbf1df49f93` |

Depois do “Valendo!”, o Dedé e a Helena levantam os braços três vezes com a criança, com 1, 2 e 3 na tela, e o Dedé termina cansado. Ele fala na parte 1 (`fala-dede-de-novo-1`) e o Zappy, na parte 5 (`fala-zappy-de-novo-1`). Há 45 quadros de margem de cada lado da troca de parte. As indicações por fala estão nas [notas de câmera](aula-04.camera.json).

```bash
python -B scripts/cursos/estudio/receita_de_novo_de_novo.py          # ou só uma parte: ... 3
bun test docs/aulas-interativas-tecnico/qa/de-novo-de-novo-producao.test.ts
bun scripts/cursos/estudio/unidade.ts lote criacao-de-jogos-faisca 4
bun scripts/cursos/estudio/entregar-cena-viva.ts de-novo-de-novo
```

### Acende e apaga · duas aulas (a05-p01 a p05)

**Aula 1 · A luz da lâmpada** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-5-2026-12-23T19-41-35-058Z-50e924.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-5-2026-12-23T19-41-35-058Z-50e924.pt-BR.vtt) · [Manifesto](../acende-e-apaga/aula-1.manifesto.json)

A Debinha procura o chinelo. A criança tem quatro segundos para encontrar a resposta antes do destaque. No jogo pronto, a bandeira apaga a luz e o toque na lâmpada faz o gato pular. Ao montar, a criança programa primeiro a lâmpada. O gato só ganha seu grupo de blocos na aula seguinte.

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 1 | 00:00.000 | 0 | `voz-9b3f8fddfcb615e60fcd1464` |
| 2 | 00:49.767 | 1493 | `voz-4d4bc8adf45286eac65a88a4` |
| 3 | 01:58.633 | 3559 | `voz-a0e39e05a70e8a7882f72e74` |

**Aula 2 · O gato acorda no claro** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-5-2026-12-23T21-45-17-318Z-298065.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-5-2026-12-23T21-45-17-318Z-298065.pt-BR.vtt) · [Manifesto](../acende-e-apaga/aula-2.manifesto.json)

A Helena abre o vídeo em plano médio. A retomada mostra o gato parado. A criança seleciona o gato abaixo do palco, monta Ao acender e Pular, testa e acrescenta Carinha. O envio aparece na última parte.

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 4 | 00:00.000 | 0 | `voz-2d54f0648f025fa8676e89a5` |
| 5 | 01:12.700 | 2181 | `voz-96ae1dbcb307e22ad8798d52` |

As participações usam `fala-debinha-luz-1` e `fala-zappy-luz-1`. Preserve 45 quadros de cada lado de cada corte. Confira as [notas de câmera](aula-05.camera.json) e o [storyboard](acende-e-apaga.storyboard.md) depois de ajustar a fala.

**Atuação para as próximas aulas**

- Escolha a expressão pelo que cada personagem sabe e sente naquele momento. Na receita, combine o gesto das mãos com `cara-curiosa`, `cara-preocupada`, `cara-surpresa`, `cara-feliz`, `cara-triste`, `cara-brava` ou `cara-cansada`. Confira o início, a troca e a saída no rosto em plano próximo. Durante o diálogo, preserve a boca da fala e deixe olhos e sobrancelhas sustentarem a intenção.
- Na pausa de imitação, marque `junto` na direção e `junto=True` nas ações. A Debinha abre os olhos e arredonda a boca, depois abre um sorrisão e pula com a criança. Na pergunta de escolha, tire o destaque das opções e deixe tempo livre. A demonstração das quatro caras é uma ilustração junto ao menu. No palco, o jogo mostra o selo roxo da opção escolhida.
- Ao revisar outra gravação, confira o tempo das palavras curtas. Na parte 3, “Acendeu!” começa em 45,84 s e termina em 46,46 s no clipe. A marcação corrigida acompanha a tomada do acervo.

Para reproduzir em outra máquina, sincronize o acervo privado de produção e rode na raiz do Sistema Zero.

```bash
python -B scripts/cursos/estudio/insumos.py
python -B scripts/cursos/estudio/receita_acende_e_apaga.py
bun test docs/aulas-interativas-tecnico/qa/acende-e-apaga-producao.test.ts
bun scripts/cursos/estudio/unidade.ts lote criacao-de-jogos-faisca 5
bun scripts/cursos/estudio/entregar-cena-viva.ts acende-e-apaga
```

### Pega três estrelas! · três aulas (a06-p01 a p08)

A mesma estrela foge a cada encontro. As três estrelas do alto contam pontos. No quintal, a Debinha guarda três estrelas de papel enquanto o Dedé espera sua vez. A voz dela está em `fala-debinha-tres-1`. A pergunta do Zappy sobre a praia está em `fala-zappy-tres-1`.

**Aula 1 · O gato corre e pula** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-6-2026-12-23T21-45-27-476Z-6070a8.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-6-2026-12-23T21-45-27-476Z-6070a8.pt-BR.vtt) · [Manifesto](../pega-tres-estrelas/aula-1.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 1 | 00:00.000 | 0 | `voz-6bc065acb2f375e76ba4bee3` |
| 2 | 00:50.233 | 1507 | `voz-33aa4571feca0b4acca33845` |
| 3 | 02:07.167 | 3815 | `voz-c06fcb3786ece6783aebebce` |

**Aula 2 · Encostou, ganhou** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-6-2026-12-23T22-19-52-618Z-63eacc.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-6-2026-12-23T22-19-52-618Z-63eacc.pt-BR.vtt) · [Manifesto](../pega-tres-estrelas/aula-2.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 4 | 00:00.000 | 0 | `voz-75506c354d70dddff99bbe3b` |
| 5 | 01:14.467 | 2234 | `voz-bdad07198525afa75ce9516a` |
| 6 | 02:16.033 | 4081 | `voz-b6a3aa58d1fb50879943b281` |

**Aula 3 · A festa das três estrelas** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-6-2026-12-23T20-16-22-642Z-d87fa7.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-6-2026-12-23T20-16-22-642Z-d87fa7.pt-BR.vtt) · [Manifesto](../pega-tres-estrelas/aula-3.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 7 | 00:00.000 | 0 | `voz-d8428b0ed72beeeab83f0c6e` |
| 8 | 01:17.767 | 2333 | `voz-399ca565a727ec06148be570` |

Os quadros contam a partir de zero em cada MP4. As partes têm 45 quadros de margem de cada lado. Veja as [notas de câmera](aula-06.camera.json) e o [roteiro](../roteiros/pega-tres-estrelas.md).

- Na primeira aula, deixe o tempo da pergunta antes de guardar a terceira estrela. Mostre onde Pular cai com um toque. Teste o pulo único e acompanhe a peça com o dedo até encaixar embaixo de Andar, dentro de Repetir.
- Na segunda, destaque primeiro a estrela abaixo do palco. Os três encontros movem a estrela, depois passam a valer pontos e por último ganham som. Na pausa de imitação, a Helena faz três palmas com a criança.
- Na terceira, volte ao gato e teste a festa com um ponto antes de mudar para três. Escolher a praia marca a miniatura. O palco muda ao tocar na bandeira. Confira o envio na barra superior e a confirmação na janela.

Para remontar em outra estação, sincronize o acervo privado, confira os dez áudios e rode na raiz do Sistema Zero.

```bash
python -B scripts/cursos/estudio/insumos.py
python -B scripts/cursos/estudio/receita_pega_tres.py
bun test docs/aulas-interativas-tecnico/qa/pega-tres-estrelas-producao.test.ts
bun scripts/cursos/estudio/unidade.ts lote criacao-de-jogos-faisca 6
bun scripts/cursos/estudio/entregar-cena-viva.ts pega-tres-estrelas
```

### Meu jogo na mesa 3D · duas aulas (a07-p01 a p05)

O gato e a estrela passam para uma mesa 3D, e a criança junta o que já sabe: começar, encostar e tocar. Na aula 1, ela compara perto e longe, conta as casas até a estrela, leva o gato e faz a chegada valer um ponto com palma. Na aula 2, liga o toque ao pulo, muda uma coisa e envia o jogo. A pergunta do Zappy está em `fala-zappy-mesa-1`.

**Aula 1 · O gato ganha a estrela** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-7-2026-12-23T23-24-44-510Z-f1ad31.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-7-2026-12-23T23-24-44-510Z-f1ad31.pt-BR.vtt) · [Manifesto](../meu-jogo-na-mesa-3d/aula-1.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 1 | 00:00.000 | 0 | `voz-d7a34ee830baebc2821f8d12` |
| 2 | 01:00.400 | 1812 | `voz-3139e05472009ead137462ab` |
| 3 | 02:05.467 | 3764 | `voz-025273ef3a5f6c9c26385316` |

**Aula 2 · O jogo do seu jeito** · [Editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-7-2026-12-24T00-07-26-031Z-937c3e.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-aula-7-2026-12-24T00-07-26-031Z-937c3e.pt-BR.vtt) · [Manifesto](../meu-jogo-na-mesa-3d/aula-2.manifesto.json)

| Parte | Início no MP4 | Quadro a 30 fps | Voz da Helena |
| --- | --- | --- | --- |
| 4 | 00:00.000 | 0 | `voz-9ede7290b1d3d4c9f2285dd5` |
| 5 | 01:03.567 | 1907 | `voz-5cf3550d821c8e12e36c6895` |

Os quadros contam a partir de zero em cada MP4. As partes têm 45 quadros de margem de cada lado. Veja as [notas de câmera](aula-07.camera.json) e o [roteiro](../roteiros/meu-jogo-na-mesa-3d.md).

- A mesa de brinquedos e a mesa do jogo saem de [`arte_mesa_3d.py`](../../../../../scripts/cursos/estudio/arte_mesa_3d.py). O chão e as casas usam as medidas do palco de verdade.
- O gato e a estrela são desenhados a partir dos modelos 3D da mesa por [`desenhar.sh`](../../../../../packages/studio/arte/cena-viva-mesa/README.md), com três poses para andar, três para pular e o rosto feliz. Mudou o modelo? Refaça os desenhos e as cinco partes.
- O gato troca de pose a cada meia casa e para ao lado da estrela, como no Estúdio. A estrela chega um pouco para o lado.
- Na parte 1, o jogo pronto roda inteiro antes da montagem: bandeira, três casas, estrela no placar, palma e pulo. A fala espera duas vezes, em 00:50,4 e 00:55,3. Depois, o jogo volta ao começo para a criança. No jogo pronto, a estrela fica a três casas, e o Andar mostra 3.
- Na parte 2, o primeiro teste anda uma casa e para antes da estrela. Só depois a criança troca o número. O gato chega e o placar continua vazio, porque ganhar é assunto da parte 3.
- Na parte 5, o gato pula e sorri com o rosto dele, sem balão. Depois, o sino é escolhido, toca na chegada, e só então a mesa volta ao jogo da criança, com a palma e sem a Carinha.
- A última frase da parte 1 foi trocada sem regravar o resto, com [`emendar_fala.py`](../../../../../scripts/cursos/estudio/emendar_fala.py). O pacote privado guarda a tomada pronta e a frase nova.
- As cinco tomadas têm as marcas de palavra corrigidas pelo som em `VOZES`. Ao trocar uma gravação, confira de novo.
- Um filme aceita até 2.000 objetos SVG. "Objeto SVG inválido ou ID duplicado" quer dizer que passou disso. A receita usa uma mesa e um conjunto de blocos para a parte inteira (`persistir` e `mesmo_gato`).

```bash
python -B scripts/cursos/estudio/insumos.py
python -B scripts/cursos/estudio/receita_mesa_3d.py          # ou só uma parte: ... 3
bun test docs/aulas-interativas-tecnico/qa/meu-jogo-na-mesa-3d-producao.test.ts
bun scripts/cursos/estudio/unidade.ts lote criacao-de-jogos-faisca 7
bun scripts/cursos/estudio/entregar-cena-viva.ts meu-jogo-na-mesa-3d
```

## Ensaio antes da voz

O ensaio monta o clipe com o tempo estimado da fala. O filme dele é mudo e serve para conferir desenho, gesto e câmera antes de gastar uma gravação.

```bash
python scripts/cursos/estudio/receita_cena_viva.py
bun scripts/cursos/estudio/producao.ts ensaio criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02 1
bun scripts/cursos/estudio/producao.ts filme-mudo criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02 1
```

## Regras dos vídeos de montagem

Quando a aula começar com uma saudação, mostrar quem fala desde o primeiro quadro. Enquadrar a professora no centro em plano médio e ocultar a mesa, os blocos e os personagens do jogo durante o aceno. Depois, abrir para o plano conjunto. Conferir o primeiro quadro, o instante do “Oi!” e a troca de plano no MP4 pronto. As camadas da frente podem cobrir a professora mesmo com a câmera apontada para ela.

Na pasta de entrega, manter apenas a versão atual de cada MP4 e a legenda correspondente. Guardar versões substituídas e suas revisões fora da lista de entrega.

1. **Só prometer o que o curso faz.** A abertura anuncia o jogo daquela aula, com as ações que a criança vai montar. Nada de outro curso. Compare com o projeto final.
2. **A pergunta vem antes do resultado.** A Helena monta, pergunta o que vai acontecer e espera. O resultado só aparece depois, na vez da criança.
3. **Na vez da criança, cada instrução tem um sinal.** A mão toca o controle na palavra que manda tocar: primeiro aqui, depois ali. Um destaque por vez, até o botão do fim. Comece pela mesa que a criança recebe naquela parte: não repita peças que já vieram da anterior. A Helena nunca fala os passos com a tela parada.
4. **O botão fica no lugar dele, dentro da tela da aula.** Com o Estúdio expandido, Verificar projeto está à direita na faixa Objetivos do projeto, embaixo do editor. Enviar meu projeto só existe na parte de entrega, na barra superior, ao lado de Reduzir. A câmera pode aproximar, com os vizinhos à vista; o botão nunca aparece solto. Use `arte_barra_estudio.py` e `Tela.foco`, e ajuste as medidas e a contagem de objetivos para cada parte.
5. **O que a fala manda fazer funciona na tela.** Antes de gravar a voz, rode o teste dos passos (veja Conferir). Ele toca no Estúdio de verdade e usa a régua do Verificar projeto.
6. **O toque é o gesto principal.** Um toque na gaveta, outro no bloco, e ele encaixa sozinho. Mostre o arraste quando o destino exige esse gesto. Em De novo, de novo!, o Pular entra no Repetir na parte 2 e o sino é levado para dentro na parte 5. Em Pega três estrelas!, mostre o salto que ficou fora e a correção dentro do Repetir.
7. **A mão chega antes da palavra que nomeia** e toca junto dela. Se os toques não couberem na frase, a montagem abre um silêncio; o gesto não acelera. Depois sai de cima, para o bloco encaixado ficar à vista.
8. **A tela começa inteira**, a câmera aproxima para o gesto e volta para o palco na hora da pergunta.
9. **Uma pergunta por vez, e a resposta depois da pausa.** Nada entra entre a pergunta e a pausa: outra ordem ali parece ser a resposta. O gesto da criança vai dentro do pedido (“Aponta para onde ele precisa ir!”). Se existe uma resposta certa, a Helena diz qual é depois da pausa, com o destaque na tela. Se a pergunta fecha o vídeo, a troca de parte já é a pausa. Na tomada de voz, confira se a pergunta soa como pergunta.
10. **O envio funciona com e sem voz.** A janela pergunta “Como foi montar o seu jogo?”, e a resposta é opcional. O botão Falar só existe com autorização da família: não prometa o microfone. A legenda e o desenho distinguem Enviar meu projeto do Enviar da janela.
11. **Quem está escondido some num corte** (`firme` na composição), mesmo quando a câmera anda devagar.
12. **Nada vem pronto na mesa.** O projeto inicial tem só o cenário e os personagens. A criança põe cada bloco, incluindo o Começar, e o vídeo explica cada um antes de usar. Jogo maior vira mais aulas, e a aula seguinte continua o mesmo projeto.
13. **Número no lugar de bloco repetido.** Para andar duas casas, um Andar com o 2. Primeiro, o jogo roda com o número que veio; depois, a criança troca e compara.
14. **Falou do palco, mostra o palco.** “Dois!” aparece com o sapo pulando duas vezes, não só com o número no bloco.
15. **A segunda peça do Repetir é levada com o dedo.** Tocada na gaveta, ela fica do lado de fora. O vídeo mostra isso e ensina o gesto.
16. **Antes de abrir a gaveta, a criança toca no grupo certo.** A peça nova entra embaixo do último bloco tocado.

17. **A pausa é da fala, e nem sempre da animação.** O Dedé, a Debinha e a Helena brincam com a criança. O gesto pedido acontece junto, no mesmo ritmo e com o som na batida:

    | Situação | O que os personagens fazem |
    | --- | --- |
    | Bater palmas | Batem junto, com o som na batida. |
    | Levantar os braços | Fazem o movimento junto com a criança. |
    | Dançar ou repetir um gesto | Acompanham no mesmo ritmo. |
    | Contar objetos | Apontam e destacam cada objeto na vez dele. |
    | Descobrir uma resposta | Esperam com cara de expectativa, sem olhar, apontar ou destacar a resposta. |
    | Realizar uma atividade | Mostram com clareza o gesto necessário. |

    A pausa de brincar leva `junto` no storyboard. Na de descobrir, o personagem pode fazer cara de curioso, nunca apontar.
18. **O rosto acompanha a história.** Quem fala de carinha faz a carinha. Surpresa, preocupação, cansaço, tristeza e braveza aparecem quando a cena pede; o sorriso não é a única cara. As expressões estão no README do Estúdio SVG.

19. **Confira cada ação em movimento.** Na apresentação, nas retomadas, nos erros e no desafio, acompanhe o palco do início ao fim da ação. Confira o estado do jogo, a quantidade de contatos, o placar e o momento de cada som. O exemplo do sapo mostra a diferença entre um sino no fim e um sino por pulo.
20. **Ouça a entrada e a saída de cada voz e todas as pausas.** Compare a tomada original, a voz isolada, a mistura e o MP4. Verifique se há sílabas repetidas, palavras cortadas ou bipes estranhos. Registre os ajustes na receita da parte e reabra o pacote em outra pasta.

As regras 1 a 5 e a 9 vieram da revisão de Oi, Gato! em 23/12/2026; a 17 e a 18, da revisão dos cursos 2, 3 e 4 no mesmo dia. Problema achado num vídeo é conferido em todos os outros.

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

Peças para desenhar junto do clipe que as usa: os quadrados no chão do quintal e a linha do trajeto (a03-p01), o interruptor, a lâmpada do teto e o chinelo (a05-p01) e as três estrelas de papel e a caixa com um coração (a06-p01).

## Entrada da aula e acesso à atividade

Comece cada parte diretamente pelo vídeo. Deixe o bloco “Conheça a aula” fora dos manifestos enquanto a apresentação estiver em revisão. Preserve a orientação do Zappy e a atividade da parte.

No Admin, marque o curso como Faísca, ligue **Trancar a atividade até o vídeo ser visto** e mantenha a liberação de uma aula por vez. Na primeira visita, tanto o jogo pronto quanto o Estúdio esperam 95% do vídeo da própria parte. Cada novo vídeo tem sua espera, mesmo quando a criança continua o mesmo projeto.

Dê a última instrução antes dos 5% finais, pois a atividade pode abrir nesse intervalo. Mostre os passos no vídeo e convide a criança a assistir primeiro. Ela poderá rever a demonstração enquanto faz. Confira com um perfil de aluno se o Zappy aparece com a opção de ouvir, se a ferramenta abre sem perder o projeto e se a parte concluída continua livre quando a criança volta. A prévia editorial permanece aberta.

## Pontos para conferir ao remontar os vídeos

Use os minutos da edição de 23/12/2026 como referência. Após trocar uma tomada ou mover uma pausa, localize a frase pelas legendas e marque o novo tempo no MP4.

| Curso e aula | Trecho | O que ver e ouvir |
| --- | --- | --- |
| 02 · Toca que eu pulo | 00:14 e 02:56 | Ouvir o Dedé e depois a pergunta do Zappy, com a última sílaba de “um” uma única vez. |
| 04 · O sapo pula de novo | 00:06, 00:32 e 00:40 | Escutar o Dedé, ver o sapo sair do chão e pousar em cada repetição, inclusive no primeiro exemplo. |
| 04 · O sapo pula de novo | 02:23 a 02:27 | Entre “Funcionou?” e “Toque em Verificar projeto”, ouvir uma pausa sem bip. O clique acompanha o toque na interface. |
| 04 · A música da dança | 00:29 a 00:39 | Esperar a resposta, ouvir “Olha o palco!” inteira, contar três pulos e ouvir um sino no fim. |
| 04 · A música da dança | 00:54 a 01:00 e 01:12 | O sino termina, o Zappy faz a pergunta sozinho e a Helena responde. Dentro do Repetir, conferir o som em cada pouso. |
| 05 · O gato acorda no claro | 01:14 a 01:18 | Depois de “Olha só!” do Zappy, verificar se a transição para a Helena ficou limpa. |
| 06 · O gato corre e pula | 00:15, 00:37 e 02:48 | A Debinha inicia “Hoje quem começa sou eu!” sozinha. Acompanhar os encontros no palco, depois os três passos com três pulos. |
| 06 · Encostou, ganhou | 00:44 a 00:53 | Deixe a pergunta terminar. Confira se a voz silencia de 00:46,82 a 00:49,82 e se “Olha o palco!” começa com a palavra inteira depois da espera. O toque na bandeira acompanha a fala seguinte. |
| 06 · Encostou, ganhou | 00:15, 01:55, 02:17 e 02:41 | Comparar a estrela fugindo sem ponto, o placar mudando, a rodada sem som e a rodada com palmas. O estado acompanha o jogo. |
| 06 · A festa das três estrelas | 00:38, 00:54 e 01:38 | Conferir o erro de fazer a festa no primeiro ponto, a correção para três e a pergunta do Zappy na troca de cenário. |
| 07 · O gato ganha a estrela | 00:34, 00:50, 01:36, 01:47 e 02:41 | Fazer perto e longe com os braços. Ver o jogo pronto rodar inteiro e voltar ao começo. Ver o gato parar uma casa antes, depois chegar sem ponto e, na parte 3, chegar com ponto e palma. |
| 07 · O jogo do seu jeito | 00:12, 00:40, 00:47, 01:31 e 01:52 | Tocar no gato sem resposta, ver os dois pulos inteiros, pular junto, ouvir “sorriu” inteiro, depois o Zappy sozinho, e o sino depois do ponto. |

## Conferir

```bash
python docs/aulas-interativas/faisca/criacao-de-jogos/producao-flat2d/conferir.py
bun docs/aulas-interativas-tecnico/qa/gerar-faixa-faisca-cena-viva.ts     # storyboards, manifestos, roteiros e vozes
bun test docs/aulas-interativas-tecnico/qa/faixa-faisca-cena-viva.test.ts docs/aulas-interativas-tecnico/qa/oi-gato-producao.test.ts docs/aulas-interativas-tecnico/qa/toca-que-eu-pulo-producao.test.ts docs/aulas-interativas-tecnico/qa/o-caminho-da-estrela-producao.test.ts docs/aulas-interativas-tecnico/qa/de-novo-de-novo-producao.test.ts docs/aulas-interativas-tecnico/qa/pega-tres-estrelas-producao.test.ts docs/aulas-interativas-tecnico/qa/meu-jogo-na-mesa-3d-producao.test.ts
```

O teste dos passos leva cerca de dois minutos com os sete cursos (dá para dividir por curso) e guarda uma foto de cada parte em `.cache/estudio-aulas/passos-cena-viva`. Ele também acusa se um grupo de blocos sair do lugar quando a criança toca em outro bloco da gaveta:

```bash
bun run --cwd packages/studio dev -- --port 5193 --host 127.0.0.1 --strictPort
bun scripts/cursos/estudio/conferir-passos-cena-viva.ts            # ou só um curso: ... acende-e-apaga
```

Os manifestos novos usam a conferência "embaixo de um Quando". Importe-os no Admin depois que essa versão da plataforma estiver no ar.
