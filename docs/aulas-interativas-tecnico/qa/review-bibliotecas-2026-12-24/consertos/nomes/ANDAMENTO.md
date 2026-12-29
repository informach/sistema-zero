# Nomes para a criança: andamento (25/12/2026)

Pedido aprovado ("sim"): nome da criança nas bibliotecas, com convite curto, e nome próprio nos jogos de Matemática
que hoje se chamam "Básico · Desafio 81" (2.067) ou "... novo encontro" (83).

## Feito
- Contrato `learner { title, invitation, label }` na biblioteca, coluna `learner` (migração 0352), criação, edição, importação,
  lista da criança, trilha e Admin (nome, convite e etiqueta). A lista também manda o `slug`.
- `packages/core/src/activity-library/learner-names.ts`: nomes e convites de todas as bibliotecas publicadas. Os geradores em
  TypeScript já saem com o nome; depois dos em Python, `nomes-das-bibliotecas.ts --gravar`.
- Os mapas mostram o nome da biblioteca. O nome não serve mais para reconhecer a biblioteca: isso é pelo `slug`.
- Os 2.150 jogos de Matemática têm nome próprio: listas e `aplicar.py` em
  `docs/aulas-interativas-tecnico/matematica-olimpica/producao/nomes/`.
- `activityLearnerTitle` (`activity-library/activity-title.ts`): nas listas, a criança e a família leem só o nome do jogo, sem
  "· Finanças do Inventor · Intermediário". O fim continua no título guardado, porque o mapa reconhece o nível por ele.
- Anos e número de questões dos simulados conferidos com os manifestos (a 2ª fase da OBMEP tem 6 questões em 18 itens).
- O nome "Primeiro Salário" do Visionário ficou no intermediário (é onde está o contracheque) e "Meu Dinheiro, Minhas Regras", no básico.

## Achado e resolvido no caminho
- 70 explicações do Realizador (Matemática) eram de perguntas antigas. O `aplicar.py` agora leva a resolução do banco para o jogo.
- 41 desenhos da página simples da atividade não batiam com a pergunta ou faltavam: `producao/nomes/desenhos.py`.
- Textos soltos ("Agora as tiras têm...") de Construtor, Inventor, Arquiteto e Visionário.
- As falas do Zappy (só texto) seguem os jogos: `producao/nomes/vozes.py`.

## Outros
- As bibliotecas "Missão Saber · acervo" (prática com alternativas genéricas) não estão publicadas na staging.
- A lista da staging (127 bibliotecas) está em `.cache/bib-staging-20261225.json`.

## Perguntas parecidas entre si (opcional trocar)
Visionário (`mo.visionario.`), 535 nomes OK:
- Quase iguais entre si: `extremos.advanced.1` e `.intermediate.1`; `espacial.basic.2` e `.intermediate.2`; `funcional.basic.4` e
  `algoritmos.intermediate.1`; `programa.basic.6` e `recorrencia.intermediate.2`; `gavetas.basic.2` e `.intermediate.3`.

Arquiteto (`mo.arquiteto.`), 472 nomes OK:
- Quase iguais entre si: `ciclo.advanced.1` e `.intermediate.1`; `gavetas.advanced.1` e `.intermediate.1`;
  `quadrados-magicos.advanced.1` e `gavetas.intermediate.4`; `combinatoria.advanced.1` a `.4`; `fracoes.advanced.3` e `.intermediate.1`.

Realizador (`mo.realizador.`), 495 nomes OK:
- Mesma pergunta em dois níveis: `extremos.basic.1` e `decimal.intermediate.1`; `divisao-euclidiana.basic.1` e `.intermediate.1`;
  `algoritmos.basic.1` e `.intermediate.1`; `conjuntos.intermediate.1` e `.advanced.1`.
