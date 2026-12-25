# Laboratórios do Missão Saber nas atividades

Port do catálogo de `informach/informach-apps@e26917c48774e10cd3587b060056de831790f597`:
19 famílias, 379 modos, dois casos por investigação. Os modos cobrem contagem, frações,
proporção, medidas, geometria, transformações, caminhos, álgebra, sequências, números,
funções, combinatória, probabilidade, dados, lógica, orçamento, finanças, triângulos e sólidos.

## Fronteiras do módulo

- `index.ts`, `catalog.ts`, `schemas.ts`, `state-value.ts` e `client/`: superfície pública com
  configuração, controles, geometria e validação de estado. Não há rubricas, avaliadores ou
  catálogo de respostas nessa entrada. `client/registry.ts` valida qualquer montagem recebida;
  cada família recusa propriedades extras, números fora da faixa e dados de outro modo.
- `engine/`: matemática e avaliadores privados da fonte. Os 48 arquivos preservam o programa
  original; `capture-labs.ts --check` compara hashes de origem e código transpilado, permitindo
  somente diferenças de comentários, TypeScript e formatação.
- `client/inventor.ts` e `engine/inventor.ts`: casos próprios do Sistema Zero para a Matemática do
  Inventor. Entram do ano 8 em diante em quatro modos (`combinacoes-visuais`, `listar-sem-repetir`,
  `pistas-com-desenho` e `pistas-e-eliminacao`); até o ano 7 vale o caso da fonte. As mesmas pistas
  estão em `mat-construtor/inventor-intermediario/desenhos.js`, e `inventor-respostas.test.ts` do Kids
  confere que a tela e o servidor respondem igual.
- `client/visionario.ts` e `engine/visionario.ts`: casos próprios do Sistema Zero para a Matemática do
  Visionário (ensino médio). Aqui o caso é escolhido pelo ano exato, porque o acervo Missão Saber do
  Visionário usa os mesmos modos nos anos vizinhos e guarda o caso da fonte: ano 12 para as onze provas
  e para o segundo caso de `torres-de-hanoi`, `uniao-complemento-independencia` e
  `valor-esperado-e-risco`; ano 11 para o segundo caso de `auto-referencia`, `validade-falacias` e
  `verdade-mentira`. O segundo caso muda a condição ou a pergunta, e não só o número. Os ganchos ficam
  em `proofScene`, `truthValue`, `probabilityDefinition` e nos dois `registry.ts`. As mesmas cenas estão
  em `mat-construtor/visionario-avancado/mapa.js`, e `visionario-matematica.test.ts` do Kids confere que
  a tela e o servidor dizem o mesmo.
- `editorial.ts`: cria a definição com os dois casos, rubricas separadas e proveniência. Somente
  o Admin e os geradores usam essa entrada.
- `evaluate.ts`: avalia no servidor contra a definição da revisão fixada. Recebe estado e respostas,
  nunca um resultado declarado pelo aluno. Reflexão e argumentação ficam registradas para revisão;
  elas não se tornam notas automáticas.
- `source-contexts.json` e `manifests.ts`: conteúdo editorial privado, sem reexportação no barrel
  público. Conservam relações entre modos, missões, itens, famílias de problemas e habilidades.

O schema editorial inclui `solution`; a projeção `toLearnerActivityInteraction` entrega somente
o enunciado e a configuração. O player carrega cada família visual sob demanda. O teste de bundle
recusa referências a `engine/`, `evaluate.ts`, `editorial.ts` e ao snapshot de itens.

## Estado, conclusão e retomada

Uma interação `lab` mantém a montagem inicial e a do novo caso, previsão, observação, explicação,
respostas e momento atual. Os cinco momentos são **Prever, Experimentar, Observar, Explicar e
Novo caso**. Ir para outro momento não confere nem conclui a atividade.

Cada montagem aceita até 32.000 bytes de JSON finito, profundidade 12, 4.000 valores e 1.300
itens por lista (incluindo os 1.296 arranjos possíveis na configuração máxima de L12). O parser
concreto também valida o modo, suas propriedades e seus limites. Os textos somam no máximo
6.000 caracteres. O transporte de interações deve reservar espaço para as duas montagens e o
envelope de tentativa; as mesmas regras de identidade, autorização, CAS e operação idempotente
das atividades continuam sendo aplicadas pelo Members.

`isActivityLabAnswered` exige os registros dos dois casos e o momento final. A avaliação pode
retornar `not_yet` para uma montagem/resposta a revisar ou `recorded` para uma investigação
registrada. As rubricas ficam separadas em `review.rubric` e `review.transferRubric`. A política
da variante distingue registro de participação, acerto obrigatório e avaliação; salvar nunca
equivale a enviar. Os manifestos usam prática guiada e não criam evidência de domínio automático.

Em avaliação, `hideResults` conserva dados e controles e oculta medidas derivadas e dicas de
resolução. A retenção de feedback/rubricas continua no servidor até o encerramento. Esconder
resultados na tela não substitui a projeção sem solução.

## Autoria e arquivos

`ActivityLabEditor` permite escolher família, modo, ano de referência e ordem dos casos; editar
textos e rubricas de cada caso; e alterar as duas montagens iniciais com os controles reais do
aluno. A importação continua gerando rascunhos que podem ser editados no Admin.

O gerador prepara 379 atividades em cinco bibliotecas e dez partes, com até 50 atividades e
2 MiB por arquivo. O ano inicial vem das trilhas que realmente incluem as missões/retomadas da
fonte; não vem do primeiro ano tecnicamente aceito pelo parser. A faixa é uma sugestão editorial.
Todos os anos e vínculos originais ficam no índice, e o editor continua permitindo ajustes.

```bash
bun --no-env-file scripts/missao-saber/generate-labs.ts
bun --no-env-file scripts/missao-saber/generate-labs.ts --check
bun --no-env-file scripts/missao-saber/generate-labs.ts --activity=L01.agrupar-e-contar
bun --no-env-file scripts/missao-saber/capture-labs.ts --source=/caminho/informach-apps --check
```

Os arquivos ficam em `docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/laboratorios`.
O índice conserva todos os vínculos da fonte; o acompanhamento da atividade registra apenas a
habilidade principal escolhida e a identifica como prática guiada.

## Verificação

- `packages/core/tests/activity-labs.test.ts`: 8.314 contextos válidos, estados/limites,
  projeção pública, dois casos e distinção entre argumento registrado e acerto.
- `packages/core/tests/activity-labs-visionario.test.ts`: contas dos casos próprios refeitas por
  procura, textos das provas, rubrica só no servidor e caso da fonte intacto nos outros anos.
- `packages/core/tests/activity-labs-manifests.test.ts`: 379 modos, identidade, classificação,
  limites, arquivos e ciclo de materialização/exportação.
- `packages/admin/tests/activity-lab-editor.test.tsx`: autoria nativa, casos independentes,
  montagem inicial e leitura sem alteração.
- `packages/member-shell/tests/activity-lab-session.test.tsx`: cinco momentos, controles,
  desfazer, retomada e resultados ocultos.
- `packages/member-shell/tests/activity-labs-render.test.tsx`: 1.516 renderizações de todos os
  modos/casos, símbolos matemáticos e fronteira do bundle público.
- `packages/member-shell/tests/activity-labs-browser.mjs`: componentes, CSS e fontes Kids reais;
  19 famílias em 1440, 390 e 320 px, teclado, desfazer, ocultação e novo caso. É uma prova de UI;
  ela não substitui testes de autorização ou PostgreSQL.

Essas verificações focais não substituem o CI canônico completo exigido para mudanças amplas.
