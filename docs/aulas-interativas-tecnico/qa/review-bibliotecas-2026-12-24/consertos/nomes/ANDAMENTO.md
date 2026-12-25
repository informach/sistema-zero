# Nomes para a criança: andamento (25/12/2026)

Pedido aprovado ("sim"): nome da criança nas bibliotecas, com convite curto, e nome próprio nos jogos de Matemática
que hoje se chamam "Básico · Desafio 81" (2.067) ou "... novo encontro" (83).

## Feito, ainda sem teste nem conferência de tipos
- Contrato `learner { title, invitation, label }` na biblioteca, coluna `learner` (migração 0352), criação, edição,
  importação, lista da criança e trilha. A lista também manda o `slug`.
- `simulado-treino.ts`, `provas.ts` e `faisca-mapa.tsx` reconhecem a biblioteca pelo `slug`, não mais pelo nome.
- `packages/core/src/activity-library/learner-names.ts`: nomes e convites de todas as bibliotecas publicadas.
- `realizador-nomes.json`: 495 nomes (conferidor OK). As outras faixas saem dos agentes, em
  `scratchpad/nomes/<faixa>-nomes.json`; regras em `GUIA.md`, conferência em `conferir.py`.

## Falta
1. Exportar `learner-names` no índice de `activity-library`; script que grava `library.learner` nos manifestos e teste.
2. Admin: campos nome, convite e etiqueta em `library-detail.tsx` e `libraries-list.tsx`; rótulos da comparação.
3. Kids: etiqueta na lista e título de dentro dos mapas ("Mapa de atividades" vira o nome; em cima, "Matemática · 1 de 3").
   No mapa da Faísca e do Explorador, os três níveis também dizem Básico, Intermediário e Avançado.
4. `construtor/matematica`: reconhecer a partida pelo `id`, não pelo título (`niveis.ts`, `tentativas.ts`,
   `catalogo-basico.ts`, `simulado-treino.ts`); só depois trocar os títulos nos manifestos, nos JSON e nos `mapa.js`.
5. `mirim`, `obmep` e `canguru`: conferir no `learner-names.ts` o ano e o número de questões (a 2ª fase tem 6 questões em 18 itens).
6. O nome "Primeiro Salário" do Visionário ficou no intermediário (é onde está o contracheque) e "Meu Dinheiro, Minhas Regras", no básico.

## Erro achado no caminho: explicação de outra pergunta (Realizador, Matemática)
70 jogos têm `solution.explanation` de uma versão antiga. Três confirmados na fonte (`fracoes.advanced.2`,
`operacoes.advanced.1`, `ciclo.intermediate.2`); os outros 67, só comparando enunciado e explicação. Prefixo `mo.realizador.`:
- `.advanced`: decimal 2-4; igualdade 2-4; ciclo 1-4; fila 1; relogio 1-4; regua 1; contagem 2-4; caminhos 2-3; dados 2-4;
  operacoes 1-4; medidas-unidades 1; calendario 1; gavetas 2-4; fracoes 2-4; porcentagem 1; perimetro 1-4; conjuntos 2-4;
  trocas-posicionais 1; multiplicar-decompor 1; divisao-euclidiana 1; mdc 2-4; equacao 2-4; potencias 2-4; angulos 1;
  espacial 1; funcao 2-4; polinomio 2-4; combinatoria 2-4
- `.intermediate`: ciclo 2-4
Conferir o mesmo erro nas outras faixas.

## Outros
- As bibliotecas "Missão Saber · acervo" (prática com alternativas genéricas) não estão publicadas na staging.
- A lista da staging (127 bibliotecas) está em `.cache/bib-staging-20261225.json`.

## Observações dos agentes dos nomes (a conferir na tela)
Visionário (`mo.visionario.`), 535 nomes OK:
- `vistas.intermediate.3` começa com "Agora", solto quando aberto sozinho; `probabilidade.intermediate.4`: "se perde" vira "se perdem".
- Quase iguais entre si: `extremos.advanced.1` e `.intermediate.1`; `espacial.basic.2` e `.intermediate.2`; `funcional.basic.4` e
  `algoritmos.intermediate.1`; `programa.basic.6` e `recorrencia.intermediate.2`; `gavetas.basic.2` e `.intermediate.3`.

Arquiteto (`mo.arquiteto.`), 472 nomes OK:
- "Agora" solto: `mdc.advanced.1` (vem antes do jogo que apresenta as tiras) e `sistemas.advanced.1`.
- `cubos.basic.3`: a explicação diz "De 6 vai para 48" e o enunciado não dá medida (ver se está na figura).
- Quase iguais entre si: `ciclo.advanced.1` e `.intermediate.1`; `gavetas.advanced.1` e `.intermediate.1`;
  `quadrados-magicos.advanced.1` e `gavetas.intermediate.4`; `combinatoria.advanced.1` a `.4`; `fracoes.advanced.3` e `.intermediate.1`.

Realizador (`mo.realizador.`), 495 nomes OK:
- Mesma pergunta em dois níveis: `extremos.basic.1` e `decimal.intermediate.1`; `divisao-euclidiana.basic.1` e `.intermediate.1`;
  `algoritmos.basic.1` e `.intermediate.1`; `conjuntos.intermediate.1` e `.advanced.1`.
