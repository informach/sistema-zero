# Interações da biblioteca

Módulo puro para atividades de ordenação, caminhos na malha e padrões. A biblioteca conserva o
conteúdo na revisão publicada; o Members recupera essa revisão e confere a resposta no servidor.
Não há autenticação, banco, relógio, código do aluno executado ou dependência de outro aplicativo.

## Entradas

- `@sistemazero/core/activity-interactions`: schemas, tipos, projeção da criança, estado inicial,
  validação de estado e traçado visual de um caminho. Não importa o catálogo privado.
- `@sistemazero/core/activity-interactions/evaluate`: `evaluateActivityInteraction(definition, state)`.
  Retorna `{ result: 'passed' | 'not_yet', feedback, summary }`. Recebe a definição fixada pelo
  servidor, nunca configuração ou solução enviadas pelo cliente. A autoria usa `activityPatternTerm`
  para recalcular os exemplos pela mesma regra.
- `@sistemazero/core/activity-interactions/pilot`: nove propostas editoriais do Missão Saber,
  com soluções privadas, objetivo, faixa recomendada, dicas e orientações. Importar apenas na
  autoria/servidor. `createMissaoSaberDraft(id, newId)` prepara o rascunho completo com variantes
  Família e Profissional. Esse módulo não publica conteúdo nem concede acesso.

`toLearnerActivityInteraction` projeta uma lista explícita de campos e retira `solution` e
`provenance`. `parseActivityInteractionState` admite uma resposta incompleta para salvar; recusa
campos extras, ids desconhecidos, passos duplicados, comandos não liberados e cargas excessivas.
A sequência que esbarra pode ser salva: no envio para conferência recebe `not_yet`, com indicação
do ponto a revisar. A edição da configuração pertence ao conteúdo editorial, não ao estado.

Limites: até oito cartões, sessenta comandos, uma malha de até 11 × 11 casas, quarenta bloqueios,
oito exemplos de padrão e resposta de até oitenta caracteres. O mapa precisa ter rota possível
com os comandos e o limite declarados. Dependências cíclicas de cartões e exemplos que contradizem
a regra do padrão são recusados na autoria. A ordenação por precedência aceita ordens equivalentes.

Não há cronômetro, classificação, prêmio por velocidade ou inferência de diagnóstico. A resposta
correta registra a resolução desta tarefa. No piloto, a reflexão é uma conversa opcional nas
orientações dos adultos, acompanhada de um convite de criação. Não há classificação automática
da explicação por comprimento, palavras-chave ou simples preenchimento.

## Proveniência e adaptações

Origem: `informach/informach-apps`, branch `main`, commit
`452dc1c4644c39fc21a70f7d888966c7e4bc1b79`.

| Código de origem em `apps/missao-saber/` | Reuso neste módulo |
| --- | --- |
| `src/features/learning/engine.ts`, `orderingAnswer` e `orderingConflict` | Permutação, dependências e feedback de ordenação em `evaluate.ts` |
| `src/features/labs/runtime/elementary/routes.ts`, `traceRoute`, `shortestRoute`, `samePoint` | Traçado e busca limitada em `grid.ts` |
| `src/features/labs/runtime/algebra/sequences.ts`, `sequenceTerm` | Ciclo, quadrados e máquina de instruções em `pattern.ts` |
| `src/features/content/skills/orientacao-espacial.ts`, `padroes-iniciais.ts` e `caminhos.ts` | Enunciados e dependências das três ordenações em `pilot.ts` |

Os ids de ordenação vêm de `skill-factory.ts`: a missão 3 usa a ordenação autoral e seu item é
`<habilidade>-3-9`. `caminhos-3-9` vem da missão versão 2; as outras duas vêm da versão 1. As
experiências de laboratório da origem são versão 1. Cada atividade mantém o caminho, o id, a
versão original e a versão da adaptação separadamente.

Adaptações: retiro o ano escolar do motor; os limites e os comandos ficam na configuração;
o estado não pode trocar o mapa nem a regra; os quatro comandos cardinais são o escopo deste
primeiro lote. O traçado informa onde esbarrou sem descartar os comandos. Os padrões usam regra
explícita, exemplos coerentes e um caso novo; respostas numéricas são inteiros, sem `eval`.
Os mapas e os números do piloto foram curados para Explorador, Construtor e Inventor. A faixa
recomenda a atividade e não funciona como diagnóstico ou restrição de acesso.
Os níveis são recortes editoriais explícitos por conceito, separados das idades sugeridas. O aviso
de importação pede revisão pedagógica; nenhuma referência BNCC é criada sem curadoria.

O piloto não porta o executor de cinco etapas inteiro, o banco de olimpíadas, o motor de domínio,
as rotas de login, a cobrança, as tabelas ou os repositórios de persistência do Missão Saber.
Não há import entre aplicativos nem mudança no produto de origem.

## Autoria no Admin

`activity-interaction-editor.tsx` usa os componentes e tokens existentes do Sistema Zero. O editor
oferece os nove modelos e campos para enunciado, dicas e devolutiva; cartões e dependências;
coordenadas, bloqueios, comandos e objetivo do percurso; e parâmetros, figuras e exemplos de
padrões. Não há campo de JSON livre. Os exemplos numéricos acompanham a regra do motor. Ao mudar
uma regra, o autor revisa também os textos; a configuração inválida aparece no formulário e é
recusada pelo contrato de salvamento/publicação.

Nesta versão, o conjunto de alternativas de figuras vem do modelo escolhido: seus nomes e símbolos
são editáveis, assim como o bloco de repetição. Acrescentar ou remover alternativas não faz parte
do editor inicial. Os limites gerais dos schemas continuam valendo para o conteúdo.

## Verificação

`packages/core/tests/activity-interactions.test.ts` verifica configurações impossíveis, ciclos,
limites, estados adulterados, retomada incompleta, ordens equivalentes, caminhos bloqueados e
ótimos, regras de padrões, a projeção sem solução e a proveniência do piloto. As suítes de
integração do Members verificam autoridade, revisão fixada, concorrência e persistência.
`packages/admin/tests/activity-interaction-editor.test.tsx` verifica a troca dos nove modelos,
dependências, edição do mapa, recusa de rota impossível, recálculo de exemplos e campos somente leitura.
