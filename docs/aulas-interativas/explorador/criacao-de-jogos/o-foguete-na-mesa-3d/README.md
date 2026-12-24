# O foguete na mesa 3D

Trilha **Criação de Jogos · Explorador**, item 7 de 8. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | Monta um voo na mesa 3D que sobe, atravessa e pousa |
| A ideia | Na mesa 3D existe a altura. Para pousar, o foguete desce o mesmo tanto que subiu. |
| Blocos novos | as setas de subir e descer, frente e trás; Ganhar estrela; Voltar ao começo |
| Novo para quem veio da Faísca | A altura. Na mesa da Faísca, os personagens andavam só no chão. |
| Desafio extra (opcional) | O toque no foguete leva ele de volta ao começo. |
| Referência | Guia do Explorador: posição e direção, 3D com apoio, regra e encerramento |
| Como observar | a criança usa as palavras em cima, embaixo, frente e trás para explicar o voo |
| Longe da tela | Ponham uma caixa na mesa e façam um brinquedo voar por cima dela. Contem quantas mãos ele sobe e desce. |
| BNCC (marcações do curso) | EF03MA12, EF02MA12, EF02CO02 |
| Competências socioemocionais | Persistir diante do erro, Pedir ajuda |
| Palco | 3D |

## Aula 1 · O voo

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Para cima também é caminho | `criacao-de-jogos-explorador-a07-p01` | Toque em Rodar. Por onde o foguete passa para chegar à estrela? |
| 2. Sobe! | `criacao-de-jogos-explorador-a07-p02` | Fazer o foguete subir duas alturas. |
| 3. Por cima do cachorro | `criacao-de-jogos-explorador-a07-p03` | Voar para o lado até ficar em cima da estrela. |
| 4. O pouso | `criacao-de-jogos-explorador-a07-p04` | Descer até encostar na estrela. |

## Aula 2 · A missão completa

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Encostou, ganhou | `criacao-de-jogos-explorador-a07-p05` | Ganhar a estrela, tocar um som e terminar o jogo. |
| 2. A missão do seu jeito | `criacao-de-jogos-explorador-a07-p06` | Mudar a estrela de lugar, consertar o voo e enviar. |

A mesa começa vazia: só os personagens e o cenário vêm prontos. A segunda aula continua o mesmo projeto; se a criança não tiver o dela, ele vem como a primeira terminou. Só a última parte pede o envio do jogo.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json` e `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_estrela, sz_cv_fim, sz_cv_som, sz_cv_voltar, sz_frame_cv_comecar, sz_frame_cv_encostar, sz_frame_cv_tocar).
- `o-foguete-na-mesa-3d-inicio.szproject.json` e `o-foguete-na-mesa-3d.szproject.json`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/o-foguete-na-mesa-3d.md) e [storyboard](../producao-flat2d/o-foguete-na-mesa-3d.storyboard.md) dos 6 vídeos.

## Para publicar

- Produzir os 6 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts` com `--trilha docs/aulas-interativas/explorador/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.
