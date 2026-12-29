# Acervo autoral do Missão Saber no Sistema Zero

Este diretório contém os manifestos gerados para importar no Admin, o índice de cobertura e as
referências das trilhas olímpicas. A fonte é `informach/informach-apps`, revisão
`e26917c48774e10cd3587b060056de831790f597`, em `apps/missao-saber/src/features/content`.

O conversor mantém o conteúdo autoral, as figuras, as soluções privadas, as dicas, as devolutivas
específicas e a identidade das famílias de problemas. Ele cria rascunhos editáveis. A aprovação
pedagógica e a publicação continuam usando o fluxo editorial do Sistema Zero; os hashes de revisão
da origem não são usados como aprovação automática da adaptação.

Em 24/12/2026 as 336 questões dos bancos reservados foram revistas neste repositório e deixaram de ser
iguais às da fonte: os enunciados ganharam situação, cada alternativa errada diz o engano que leva a
ela, as dicas mostram o próximo passo e os simulados têm cinco alternativas. Uma nova captura da
fonte traria o texto antigo de volta; o cuidado está em `packages/core/src/missao-saber/README.md`.

## O que foi convertido

| Conteúdo da fonte | Atividades | Itens originais |
| --- | ---: | ---: |
| Missões | 291 | 2.624 |
| Retomadas | 116 | 348 |
| Bancos reservados de diagnóstico e simulado | 28 | 336 |
| Total do catálogo de itens | 435 | 3.308 |
| Investigações abertas | 58 | 174 novos passos de registro, preservando os três passos de cada investigação |

As 493 atividades da captura foram reunidas com os nove recortes do antigo piloto, conservando
as identidades e as regras de conclusão de cada origem. São **502 atividades**, distribuídas em **10 bibliotecas** e **18 arquivos de manifesto**. Há cinco
bibliotecas de prática e cinco bibliotecas de avaliação reservada, uma de cada grupo por faixa.
As 116 propostas de apoio em casa aparecem nos guias familiares das habilidades correspondentes.
As 14 trilhas mantêm 432 referências a missões, sem converter essas referências em cópias de
atividades nem em novas evidências de aprendizagem.

| Faixa sugerida | Missões | Retomadas | Investigações | Bancos reservados |
| --- | ---: | ---: | ---: | ---: |
| Explorador | 25 | 10 | 5 | 2 |
| Construtor | 40 | 16 | 8 | 4 |
| Inventor | 61 | 24 | 12 | 6 |
| Arquiteto | 70 | 28 | 14 | 8 |
| Visionário | 95 | 38 | 19 | 8 |

Faixa sugerida usa o ano central superior dos anos de referência de cada habilidade. Todos os anos
originais permanecem nos metadados, inclusive 10–12 para os três anos do Ensino Médio. O Ensino
Médio fica em Visionário, de 15 a 17 anos. Esta captura não possui conteúdo específico suficiente
para gerar bibliotecas Faísca ou Realizador. A classificação é editorial e ajustável; ela não decide
acesso e não é diagnóstico. A [curadoria completa](../CLASSIFICACAO-COMPLETA.md) acrescenta
dificuldade dentro da faixa e códigos BNCC com evidências por etapa, sem derivá-los dos anos.

## Arquivos e importação

- `bibliotecas/`: prática, retomada, investigação e recortes do antigo piloto. As missões da
  expansão usam envio válido; os recortes preservam sua política original, sem reescrever o histórico.
- `avaliacoes-reservadas/`: bancos de diagnóstico e simulado; política de avaliação com devolutiva
  após o encerramento.
- `indice.json`: inventário, chaves, caminhos, hashes canônicos, separação dos bancos e decisões de
  adaptação. É um índice editorial, não um manifesto de biblioteca.
- `trilhas.json`: ordem das missões e referências às retomadas, investigações e avaliações de cada
  trilha. É uma descrição de percurso, não um manifesto de curso.

Cada arquivo importável respeita os limites de **50 atividades e 2 MiB**. Bibliotecas maiores
ocupam mais de uma parte. Todas as partes da mesma biblioteca usam a mesma origem e a mesma
chave: importar a parte seguinte acrescenta suas atividades à biblioteca criada anteriormente.
Reimportar uma parte reconhece as mesmas atividades. Atividades já existentes que não aparecem
naquela parte são preservadas, e conflitos com edição manual passam pela prévia do Admin.

Importe os arquivos de `bibliotecas/` para criar a prática. Os arquivos de
`avaliacoes-reservadas/` são separados para manter o material de diagnóstico e simulado fora dos
percursos de treino. A política de avaliação deve permanecer ativa: ela guarda a devolutiva para o
encerramento e permite distinguir uma primeira exposição de uma repetição usada como prática.

Uma atividade também pode ser gerada sozinha, por sua identidade da fonte:

```bash
bun --no-env-file scripts/missao-saber/generate.ts --activity=fracoes-formatos
```

O resultado fica em `atividades/fracoes-formatos.json`. Para um banco, use a identidade completa,
por exemplo a chave de diagnóstico listada em `indice.json`. Depois de importar, a atividade pode
ser editada e exportada normalmente pelo Admin.

## O que o conversor preserva

Os 3.308 itens da fonte têm quatro formas de resposta: 1.752 escolhas, 1.206 respostas numéricas,
175 ordenações e 175 justificativas. Os números conservam tolerância, formas aceitas, unidade e
leituras equivocadas; a ordenação mantém os oito casos de precedência parcial. As nove figuras
(oito gráficos e uma comparação de planificações) continuam estruturadas, com suas descrições.

Cada etapa mantém `skillKey`, `problemFamilyKey`, `purpose`, `domain` e `sourceItemId`. A família de
problemas é uma identidade editorial, sem relação com a família ou residência de um usuário.
Cada atividade mantém seus pré-requisitos, etapa de aprendizagem, anos sugeridos e referências
de trilha. A proveniência de cada interação guarda repositório, revisão, item, versão de origem e
versão de adaptação.

As justificativas recebem o resultado `recorded`; quantidade de caracteres não se transforma em
correção. As 58 investigações preservam os três passos e a rubrica da fonte, sem adicionar uma
solução-modelo inexistente. As pontuações textuais das rubricas permanecem como referência de
autoavaliação e não são calculadas automaticamente.

A numeração interna `Questão N` dos bancos é retirada da apresentação, como no player da fonte.
A exploração em barras da missão `fracoes-formatos` permanece integralmente no snapshot e nas
instruções iniciais; as ferramentas visuais têm sua própria integração no player do Sistema Zero.

Os manifestos têm duas variantes, em família e com mediação profissional, usando os mesmos
formatos nativos do Sistema Zero. Os dados editoriais incluem soluções, mas a projeção do player
entrega somente os campos públicos da interação e aplica a política de devolutiva da atividade.

## Regeneração e conferência

```bash
# Reproduz os manifestos a partir do snapshot já versionado, sem depender do outro repositório.
bun --no-env-file scripts/missao-saber/generate.ts

# Confere os bytes formatados dos manifestos, do índice e das trilhas.
bun --no-env-file scripts/missao-saber/generate.ts --check

# Confere cobertura, identidades, soluções, bancos reservados e exportação/importação.
bun --no-env-file test packages/core/tests/missao-saber-converter.test.ts
```

O snapshot editorial está em `packages/core/src/missao-saber/snapshot/`, dividido por habilidade,
com hashes de arquivo no índice. Uma nova captura exige checkout limpo da revisão fixada:

```bash
bun --no-env-file scripts/missao-saber/capture.ts --source=/caminho/do/informach-apps --check
```

Desde a revisão de 24/12/2026 dos bancos reservados, esse `--check` acusa diferença em
`assessment-banks.json`, e isso é esperado: a versão certa dos bancos é a daqui.

O modo sem `--check` regenera a captura e apagaria a revisão dos bancos. O script só carrega módulos autorais puros; não lê banco,
sessões de estudantes, credenciais nem serviços da aplicação. O snapshot e o conversor não fazem
parte do bundle do player.

Para a captura, `contentVersion` usa `versãoDaFonte × 100 + versãoDaAdaptação + revisãoEditorial`.
A adaptação usa `1` e a classificação completa usa revisão editorial `2`: entradas de origem v1
ficam em `103`, e de origem v2 em `203`. Piloto, laboratórios e peças usam `3`. A versão de origem
continua explícita na proveniência; estes incrementos representam os novos metadados de curadoria.
Mudanças futuras na transformação exigem aumentar a versão de adaptação e conferir novamente o
acervo; a versão de origem continua explícita na proveniência. Os hashes originais são conferidos
antes de converter, e uma lacuna, alteração não revisada ou mistura de famílias reservadas impede
a geração.
