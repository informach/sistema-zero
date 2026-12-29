# Meu jogo na mesa 3D

Trilha **Criação de Jogos · Faísca**, item 8. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Monta um jogo na mesa 3D com o que aprendeu nas outras aulas |
| A ideia | Juntar o que já sabe: quando começa, quando encosta e quando toca. |
| Blocos novos | nenhum: os mesmos blocos, na mesa |
| Referência | Construção 3D com câmera preparada |
| Como observar (do guia) | Usa perto, longe e em cima para contar onde o gato está |
| Longe da tela | Ponham três brinquedos na mesa e digam qual está perto e qual está longe. |
| BNCC (marcações do curso) | EI03CO04, EF01MA12 |
| Competências socioemocionais | Rever uma decisão |
| Palco | 3D |

## Duas aulas em cinco partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Perto, longe e em cima | `criacao-de-jogos-faisca-a07-p01` | Toque na bandeira verde. Depois, toque no gato. Ele chegou perto da estrela? |
| 2. O gato chega à estrela | `criacao-de-jogos-faisca-a07-p02` | Montar o Começar e um Andar de duas casas até a estrela. |
| 3. Encostou, ganhou | `criacao-de-jogos-faisca-a07-p03` | Fazer o gato ganhar a estrela, com um som, quando encosta nela. |
| 4. O pulo na mesa | `criacao-de-jogos-faisca-a07-p04` | Ligar o toque no gato ao pulo. |
| 5. O jogo é seu | `criacao-de-jogos-faisca-a07-p05` | Mudar uma coisa no jogo e enviar. |

Aula 1 · O gato ganha a estrela (partes 1 a 3). Aula 2 · O jogo do seu jeito (partes 4 e 5). A primeira aula começa com a mesa vazia. As outras continuam o mesmo projeto; se a criança não tiver o dela, ele já vem como a aula anterior terminou. Só a última parte pede envio. Cada parte termina com um resultado no palco.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`, `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_cara, sz_cv_estrela, sz_cv_pular, sz_cv_som, sz_frame_cv_comecar, sz_frame_cv_encostar, sz_frame_cv_tocar).
- `meu-jogo-na-mesa-3d-inicio.szproject.json` e `meu-jogo-na-mesa-3d.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/meu-jogo-na-mesa-3d.md) e [storyboard](../producao-flat2d/meu-jogo-na-mesa-3d.storyboard.md) dos 5 vídeos.

## Para publicar

- Produzir os 5 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.
