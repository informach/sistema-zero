# Acende e apaga

Trilha **Criação de Jogos · Faísca**, item 6. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Apaga e acende a lâmpada e faz o gato responder à luz |
| A ideia | Dois estados: a luz está apagada ou está acesa. |
| Blocos novos | Acender, Ao acender |
| Referência | EI03CO06, EI03CO07 |
| Como observar (do guia) | Diz ou mostra o que acontece no escuro e o que acontece no claro |
| Longe da tela | Com a luz do quarto, façam uma coisa no claro e outra no escuro. |
| BNCC (marcações do curso) | EI03CO06, EI03CO07 |
| Competências socioemocionais | Rever uma decisão |
| Palco | 2D |

## Duas aulas em cinco partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. No escuro e no claro | `criacao-de-jogos-faisca-a05-p01` | Toque na bandeira verde. Depois, toque na lâmpada e olhe o gato. |
| 2. Começa no escuro | `criacao-de-jogos-faisca-a05-p02` | Montar o Começar e pôr embaixo dele a lâmpada apagada. |
| 3. O toque acende | `criacao-de-jogos-faisca-a05-p03` | Ligar o toque na lâmpada à luz acesa. |
| 4. O gato espera a luz | `criacao-de-jogos-faisca-a05-p04` | Escolher o gato e fazer ele pular quando a luz acende. |
| 5. A carinha no claro | `criacao-de-jogos-faisca-a05-p05` | Escolher a carinha do gato no claro e enviar o jogo. |

Aula 1 · A luz da lâmpada (partes 1 a 3). Aula 2 · O gato acorda no claro (partes 4 e 5). A primeira aula começa com a mesa vazia. As outras continuam o mesmo projeto; se a criança não tiver o dela, ele já vem como a aula anterior terminou. Só a última parte pede envio. Cada parte termina com um resultado no palco.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`, `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_cara, sz_cv_luz, sz_cv_pular, sz_frame_cv_acender, sz_frame_cv_comecar, sz_frame_cv_tocar).
- `acende-e-apaga-inicio.szproject.json` e `acende-e-apaga.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/acende-e-apaga.md) e [storyboard](../producao-flat2d/acende-e-apaga.storyboard.md) dos 5 vídeos.

## Para publicar

- Produzir os 5 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.
