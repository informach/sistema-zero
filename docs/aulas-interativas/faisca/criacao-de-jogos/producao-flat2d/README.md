# Criação de Jogos · Faísca · produção em flat 2D

São sete cursos curtos, com quatro vídeos cada: 28 clipes, 332 planos e pouco mais de 24 minutos (tempo estimado pela fala). Eles seguem o [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). A revisão que deu forma a esta versão está em [REVIEW.md](REVIEW.md).

| Ordem | Curso | A ideia | Vídeos | Tempo | Storyboard |
| --- | --- | --- | --- | --- | --- |
| 1 | Oi, Gato! | Uma coisa acontece primeiro, a outra depois | a01-p01 a p04 | 3 min 36 s | [abrir](oi-gato.storyboard.md) |
| 2 | Toca que eu pulo | Nada acontece até alguém tocar | a02-p01 a p04 | 3 min 33 s | [abrir](toca-que-eu-pulo.storyboard.md) |
| 3 | O caminho da estrela | Uma casa de cada vez, por mais de um caminho | a03-p01 a p04 | 3 min 26 s | [abrir](o-caminho-da-estrela.storyboard.md) |
| 4 | De novo, de novo! | O que está dentro do bloco se repete | a04-p01 a p04 | 3 min 38 s | [abrir](de-novo-de-novo.storyboard.md) |
| 5 | Acende e apaga | A luz está apagada ou acesa | a05-p01 a p04 | 3 min 32 s | [abrir](acende-e-apaga.storyboard.md) |
| 6 | Pega três estrelas! | Encostou, ganhou. Juntou três, acabou | a06-p01 a p04 | 3 min 28 s | [abrir](pega-tres-estrelas.storyboard.md) |
| 7 | Meu jogo na mesa 3D | Juntar o que já sabe | a07-p01 a p04 | 3 min 34 s | [abrir](meu-jogo-na-mesa-3d.storyboard.md) |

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

[Abrir o pacote editável no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p01-2026-12-23T15-32-49-344Z-9eee7b.zip) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p01.json)

São 55 segundos (1.644 quadros) em 1920 × 1080 a 30 fps, com a Helena e uma frase do Zappy. O clipe inclui 45 quadros de margem em cada ponta. Preserve as pausas: 3 s em 00:27,3 para a criança responder, 1 s em 00:32,6 com a meia e o tênis já no pé e 2 s em 00:51,3, no fim. Cada peça que a Helena veste fica no pé até tudo voltar para a ordem trocada. O volume é o mesmo dos outros cursos da Faísca (−18 LUFS). O vídeo termina com o gato parado e o anel na bandeira. O que o gato faz primeiro fica para a criança descobrir no jogo.

A arte própria sai de [`arte_oi_gato.py`](../../../../../scripts/cursos/estudio/arte_oi_gato.py): os três cartões, a meia por cima do tênis, a parede lisa do quarto e o jogo pronto, igual ao que a aula mostra. O pé, a meia e o tênis são os da Computação.

O jogo da atividade fica parado até a criança tocar na bandeira verde, nos sete cursos. Antes, ele começava sozinho e entregava a resposta. O [teste da aula](../../../../../packages/community-kids/e2e-scenes/project-play.spec.ts) confere os sete; para ver um deles, abra `/project-play?oi-gato` na prévia local do Kids.

### Oi, Gato! · parte 2 · O gato anda (a01-p02)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02-2026-12-23T16-14-57-414Z-135c71.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02-2026-12-23T16-14-57-414Z-135c71.pt-BR.vtt) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p02.json)

São 59 segundos (1.776 quadros), com a Helena. Preserve as pausas: 2 s em 00:11,6, depois de “Como a gente faz o gato andar?”, e 3 s em 00:41,5, antes de a criança tocar na bandeira verde. A mão mostra o Andar pela direita, sem tapar o Pular. O gato não anda na montagem: o resultado é da criança. A voz é a tomada `voz-870e572d04ff8a56f36b6e27`.

### Oi, Gato! · parte 3 · E depois, pula (a01-p03)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p03-2026-12-23T16-14-57-409Z-c7cb73.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p03-2026-12-23T16-14-57-409Z-c7cb73.pt-BR.vtt) · [Notas de câmera](aula-01.camera.json) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p03.json)

São 46 segundos (1.393 quadros), com a Helena. No convite “um passinho… e, depois, um pulo!”, ela anda com os dedos e depois pula, com os pés fora do chão. Ela pousa antes da pausa de 4 s em 00:09,9, que é a vez da criança. A outra pausa, de 3 s, fica em 00:31,7, depois de “o que o gato faz por último?”. A voz é a tomada `voz-bb65530533b8e56d8ed1e9ad`.

As duas partes têm 45 quadros de margem em cada ponta e o volume dos outros cursos (−18 LUFS). Elas são o modelo dos outros dezoito clipes que se passam no Estúdio.

### Oi, Gato! · parte 4 · O gato do seu jeito (a01-p04)

[Pacote editável](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04-2026-12-23T16-10-53-172Z-bf4d71.zip) · [Legendas](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04-2026-12-23T16-10-53-172Z-bf4d71.pt-BR.vtt) · [Receita](../../../../../art/aulas/receitas/criacao-de-jogos-faisca/criacao-de-jogos-faisca-a01-p04.json)

O jogo começa com uma casa e um pulo. A Helena escolhe duas casas, toca na bandeira e conta cada passo. O menu reaparece para a criança fazer a própria escolha. Manter os cinco números visíveis, a pausa de 25,37 a 28,37 s e os dois toques de envio. A legenda revisada no acervo mantém o nome de cada botão na mesma linha.

O clipe tem 1.340 quadros a 30 fps, com 45 quadros de margem por ponta e áudio a −18,4 LUFS. Para reproduzir a versão com voz, restaurar a tomada alinhada `voz-dd6e3078b399343588b378eb` do acervo privado. A receita da parte 4 pode ser gerada separadamente das demais.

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

1. **Só prometer o que o curso faz.** A abertura anuncia o jogo daquela aula, com as ações que a criança vai montar. Nada de outro curso.
2. **A pergunta vem antes do resultado.** A Helena monta, pergunta o que vai acontecer e espera. O resultado só aparece depois, na vez da criança.
3. **Na vez da criança, cada instrução tem um sinal.** A mão toca o controle na palavra que manda tocar: primeiro aqui, depois ali. Um destaque por vez, até o botão do fim. A Helena nunca fala os passos com a tela parada.
4. **O botão fica no lugar dele.** Verificar projeto está à direita na faixa Objetivos do projeto, embaixo do editor. Enviar meu projeto está na barra superior, ao lado de Reduzir, e abre a janela com a pergunta opcional “Como foi montar o seu jogo?”, o botão Falar (com autorização da família) e Enviar. O jogo vai mesmo com a caixinha vazia. A câmera pode aproximar; o botão nunca aparece solto.
5. **O que a fala manda fazer funciona na tela.** Antes de gravar a voz, rode o teste dos passos (veja Conferir). Ele toca no Estúdio de verdade e usa a régua do Verificar projeto.
6. **O toque é o gesto principal.** Um toque na gaveta, outro no bloco, e ele encaixa sozinho. A mão só arrasta em De novo, de novo!: na parte 2, o Pular entra no Repetir (e também entra com um toque), e na parte 4, o sino.
7. **A mão chega antes da palavra que nomeia** e toca junto dela. Se os toques não couberem na frase, a montagem abre um silêncio; o gesto não acelera. Depois sai de cima, para o bloco encaixado ficar à vista.
8. **A tela começa inteira**, a câmera aproxima para o gesto e volta para o palco na hora da pergunta.
9. **Uma pergunta por vez, e a resposta depois da pausa.** Nada entra entre a pergunta e a pausa: outra ordem ali parece ser a resposta. O gesto da criança vai dentro do pedido (“Aponta para onde ele precisa ir!”). Se existe uma resposta certa, a Helena diz qual é depois da pausa, com o destaque na tela. Na tomada de voz, confira se a pergunta soa como pergunta.
10. **Quem está escondido some num corte** (`firme` na composição), mesmo quando a câmera anda devagar.

As regras 1 a 5 e a 9 vieram da revisão de Oi, Gato! em 23/12/2026. Problema achado num vídeo é conferido em todos os outros.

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

Peças para desenhar junto do clipe que as usa: os quadrados no chão do quintal e a linha do trajeto (a03-p01 e a03-p04), o interruptor, a lâmpada do teto e o chinelo (a05-p01) e a estrela de papel e a caixa com três lugares (a06-p01).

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
bun test docs/aulas-interativas-tecnico/qa/faixa-faisca-cena-viva.test.ts
```

O teste dos passos leva cerca de um minuto e guarda uma foto de cada parte em `.cache/estudio-aulas/passos-cena-viva`:

```bash
bun run --cwd packages/studio dev -- --port 5193 --host 127.0.0.1 --strictPort
bun scripts/cursos/estudio/conferir-passos-cena-viva.ts            # ou só um curso: ... acende-e-apaga
```

Os manifestos novos usam a conferência "embaixo de um Quando". Importe-os no Admin depois que essa versão da plataforma estiver no ar.
