# Acende e apaga

Trilha **Criação de Jogos · Faísca**, item 6. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Acende a lâmpada com um toque e faz o gato responder à luz |
| A ideia | Dois estados: a luz está apagada ou está acesa. |
| Blocos novos | Acender, Ao acender |
| Referência | EI03CO06, EI03CO07 |
| Como observar (do guia) | Diz ou mostra o que acontece no escuro e o que acontece no claro |
| Longe da tela | Com a luz do quarto, façam uma coisa no claro e outra no escuro. |
| BNCC (marcações do curso) | EI03CO06, EI03CO07 |
| Competências socioemocionais | Rever uma decisão |
| Palco | 2D |

## As quatro partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. No escuro e no claro | `criacao-de-jogos-faisca-a05-p01` | Toque na bandeira verde. Depois, toque na lâmpada e olhe o gato. |
| 2. A lâmpada acende | `criacao-de-jogos-faisca-a05-p02` | Ligar o toque na lâmpada à luz. |
| 3. O gato espera a luz | `criacao-de-jogos-faisca-a05-p03` | Fazer o gato pular quando a luz acende. |
| 4. No claro, do seu jeito | `criacao-de-jogos-faisca-a05-p04` | Escolher mais uma coisa que o gato faz no claro e enviar o jogo. |

O projeto é o mesmo nas partes 2, 3 e 4. Cada parte termina com um resultado no palco.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_cara, sz_cv_luz, sz_cv_pular, sz_frame_cv_acender, sz_frame_cv_comecar, sz_frame_cv_tocar).
- `acende-e-apaga-inicio.szproject.json` e `acende-e-apaga.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/acende-e-apaga.md) e [storyboard](../producao-flat2d/acende-e-apaga.storyboard.md) dos quatro vídeos.

## Para publicar

- Produzir os quatro vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.
