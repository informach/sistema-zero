# Plano de implementação dos construtores de regras do SDK

> Para execução nesta sessão: usar `executing-plans`, concluir e revisar cada item antes do seguinte. O escopo integral das MP-30 à MP-38 permanece no plano principal.

**Objetivo:** dar ao compilador e ao SDK a mesma construção portátil dos nós declarativos, preservando os bytes das regras e os diagnósticos de JavaScript e Python.

**Arquitetura:** Core constrói somente dados. O compilador mantém a análise estática, os limites de código, a montagem do artefato, a validação das regras e o mapa de fonte. O SDK consome o mesmo construtor; construir um nó nunca executa física, envia uma ação ou concede autoridade.

**Tecnologias:** TypeScript, testes Bun, compilador Babel e analisador CPython 3.14.2 já existentes.

**Especificação:** [contratos, seção 5.1](2026-11-29-multiplayer-completo/00-contratos-e-decisoes.md), [MP-21/22](2026-11-29-multiplayer-completo/03-servidor-borda-e-recuperacao.md) e [plano do canal](2026-12-04-multiplayer-ponte-execucao.md).

## Restrições

- Manter os 31 IDs e os nomes autorais existentes.
- Regras continuam dados estruturados; nunca avaliar uma função autoral no servidor.
- `maxIterations` de `for_each_player` continua exatamente 4.
- Preservar todos os campos recebidos; campos desconhecidos continuam sendo recusados pela validação do artefato, sem descarte silencioso.
- Erros de forma retornam ao compilador com a localização original da chamada.
- Nenhuma alteração de formato do projeto, kernel, permissão de rede, catálogo, banco ou ativação comercial.
- Conferências globais e builds pesados usam CI quando a memória local está abaixo de 4 GiB.

## 1. Construtor portátil

**Arquivos:** criar `packages/core/src/multiplayer/rule-builders.ts` e `rule-builders.test.ts`; exportar por `packages/core/src/multiplayer/index.ts`.

**Interface:** `buildMultiplayerRuleNode(operation:string, argument:unknown):Readonly<Record<string,unknown>>`. Erro tipado `MultiplayerRuleBuilderError`, com as mensagens atuais do compilador.

- [x] Criar e rodar testes que recusem chamadas de apresentação, objetos com `kind` próprio, argumentos extras das expressões vazias e laços com limite diferente de quatro.
- [x] Implementar a construção pura abaixo, preservando a política de cada operação:

```ts
// Objetos vazios obrigatórios:
my_player       => {kind:'player',source:'actor',iteratorId:null}
player_count    => {kind:'player-count'}
current_player  => {kind:'player',source:'current-turn',iteratorId:null}
is_my_turn      => {kind:'my-turn'}
start_round     => {kind:'round',operation:'start'}
end_round       => {kind:'round',operation:'end'}

// Objetos estruturados, sem `kind` autoral:
is_connected        => {kind:'connected',...argument}
shared_value        => {kind:'global',...argument}
team_score          => {kind:'team-score',...argument}
bind_player         => {kind:'bind-player',...argument}
spawn_shared        => {kind:'spawn',...argument}
set_shared          => {kind:'set-global',...argument}
set_team            => {kind:'set-team',...argument}
set_team_score      => {kind:'set-score',...argument}
confirm_point       => {kind:'score',...argument}
use_player_controls => {kind:'control',...argument}
pass_turn           => {kind:'turn',...argument}
declare_winner      => {kind:'result',...argument}

// Laço: aceitar maxIterations ausente ou 4; recusar qualquer outro valor.
for_each_player => {kind:'for-players',...argument,maxIterations:4}
```

- [x] Conferir que a entrada não foi alterada e que `ownerPolicy`, referências, `axes`, `jump` e corpos aninhados são preservados. A validação completa continua em `validateRules`.
- [x] Rodar `bun --no-env-file test src/multiplayer/rule-builders.test.ts` no pacote Core, conferir formatação e revisar o diff.

## 2. Compilador usa a mesma construção

**Arquivo:** `packages/studio/src/official-extensions/multiplayer/compiler/lower-ir.ts`.

**Interfaces:** consumir `buildMultiplayerRuleNode` e manter `lowerBuilder(method:string,argument:unknown,call:StaticCall):unknown`. `operationName` continua normalizando os nomes já aprovados.

- [x] Substituir o switch duplicado por uma chamada ao Core. Converter somente `MultiplayerRuleBuilderError` em `CompilerProblem`, preservando `call.location`; outros erros continuam propagando.

```ts
try {
  return buildMultiplayerRuleNode(method, argument)
} catch (error) {
  if (error instanceof MultiplayerRuleBuilderError)
    throw new CompilerProblem(error.message, call.location)
  throw error
}
```

- [x] Rodar `compiler/compiler.test.ts` sozinho, com CPython 3.14.2 e o kernel qualificado. O teste existente dos 31 blocos compara as duas linguagens e cobre os 19 construtores; os casos de aliases e os diagnósticos continuam obrigatórios.
- [x] Rodar os testes da MP-29 de builders, ida e volta e negativas, além dos testes Python da MP-30 e mapa de fonte. Comparar os bytes canônicos de regras dos cenários existentes.
- [x] Rodar os tipos completos de Core e Estúdio em runners independentes, com um compilador por runner. Conferir os geradores oficiais afetados e regenerar somente os que acusarem diferença.
- [x] Registrar as evidências, revisar a fronteira Core/Studio e comitar este lote. A implementação da fachada e dos vínculos de apresentação segue a MP-21/22; a extensão só poderá ser liberada depois dos aceites integrados do plano principal.

## Conferência do plano

O lote tem uma entrega independente: o mesmo código puro constrói os dados usados nas duas linguagens e no SDK. Não cria uma segunda implementação de regras, um executor Python alternativo ou um caminho de admissão. A prova principal combina os testes de restrição do Core com o compilador real e seus mapas de fonte. O catálogo e a liberação pública permanecem nos gates já previstos.

Evidência do lote: [qualificação dos construtores](../../../qa/multiplayer/MP-21-construtores-de-regra-20261204.md). Isso aceita este lote de construção de dados; o SDK completo e as MP-30 à MP-38 continuam sujeitos aos gates do plano principal.
