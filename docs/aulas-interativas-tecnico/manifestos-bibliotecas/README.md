# Manifestos de bibliotecas e atividades

Um manifesto reúne o conteúdo editorial de uma biblioteca ou de uma atividade em um arquivo JSON.
Ele serve para preparar rascunhos no Admin, levar uma coleção para outro ambiente e trazer uma nova
versão da mesma atividade. Depois da importação, o conteúdo continua editável no editor normal.

Esta pasta, `docs/aulas-interativas-tecnico/manifestos-bibliotecas/`, reúne os manifestos de bibliotecas.
O acervo canônico fica em `expansao-missao-saber/`. Os recortes de compatibilidade ficam em
`bibliotecas/`; os de uma única atividade ficam em `atividades/`.

O V1 contempla os desafios interativos de organizar passos, construir caminhos e investigar
padrões, com instruções, dicas, soluções editoriais e orientações para os adultos. Reflexões podem
acompanhar os desafios. Projetos e anexos exigem um formato portátil próprio e são recusados
explicitamente nesta versão.

## Acervo unificado e recortes de compatibilidade

Os nove conteúdos do antigo piloto integram as bibliotecas do acervo da mesma faixa.
Não são três bibliotecas adicionais. Para importar o conjunto completo, use o
[guia do acervo unificado](expansao-missao-saber/README.md).

Os três arquivos abaixo foram preservados como recortes de compatibilidade: cada um tem três
atividades, mas o cabeçalho usa a mesma origem e chave da biblioteca canônica correspondente.
Importar o recorte e a parte completa reconhece as mesmas atividades, sem acrescentar cópias.
Os arquivos individuais também conservam a origem e a chave de cada atividade.

| Biblioteca canônica | Recorte de compatibilidade |
| --- | --- |
| Missão Saber · Explorador | [missao-saber-explorador.json](../../aulas-interativas/explorador/bibliotecas/missao-saber/missao-saber-explorador.json) |
| Missão Saber · Construtor | [missao-saber-construtor.json](../../aulas-interativas/construtor/bibliotecas/missao-saber/missao-saber-construtor.json) |
| Missão Saber · Inventor | [missao-saber-inventor.json](../../aulas-interativas/inventor/bibliotecas/missao-saber/missao-saber-inventor.json) |

| Faixa recomendada | Atividade individual |
| --- | --- |
| Explorador | [Como explicar um caminho](../../aulas-interativas/explorador/bibliotecas/missao-saber/atividades/missao-saber-explorador-explicar-caminho.json) |
| Explorador | [Dê as instruções](../../aulas-interativas/explorador/bibliotecas/missao-saber/atividades/missao-saber-explorador-de-as-instrucoes.json) |
| Explorador | [O bloco que se repete](../../aulas-interativas/explorador/bibliotecas/missao-saber/atividades/missao-saber-explorador-bloco-repete.json) |
| Construtor | [Descobrir e conferir a regra](../../aulas-interativas/construtor/bibliotecas/missao-saber/atividades/missao-saber-construtor-conferir-regra.json) |
| Construtor | [Tentar, voltar e encontrar](../../aulas-interativas/construtor/bibliotecas/missao-saber/atividades/missao-saber-construtor-tentar-voltar.json) |
| Construtor | [Figuras que crescem](../../aulas-interativas/construtor/bibliotecas/missao-saber/atividades/missao-saber-construtor-figuras-crescem.json) |
| Inventor | [Contar caminhos com passos independentes](../../aulas-interativas/inventor/bibliotecas/missao-saber/atividades/missao-saber-inventor-passos-independentes.json) |
| Inventor | [Desvie do bloqueio](../../aulas-interativas/inventor/bibliotecas/missao-saber/atividades/missao-saber-inventor-desvie-bloqueio.json) |
| Inventor | [Máquina de instruções](../../aulas-interativas/inventor/bibliotecas/missao-saber/atividades/missao-saber-inventor-maquina-instrucoes.json) |

Faixa e referência curricular são pontos de partida para revisão pedagógica. O campo histórico
`levels` representa anos/referências curriculares. A dificuldade usa `pedagogicalClassifications`,
com faixa, tema, básico/intermediário/avançado e estado editorial próprios. O acervo tem
[classificação editorial completa](expansao-missao-saber/CLASSIFICACAO-COMPLETA.md), com códigos
BNCC sustentados por evidências por etapa e registro explícito dos casos sem vínculo direto.
Esses vínculos são parciais; não comprovam domínio nem aprovação de publicação. A política
curricular da biblioteca de destino continua sendo conferida na publicação.

## Como usar

1. Escolha uma parte do acervo canônico ou uma atividade individual. Se o antigo piloto já foi
   importado, confira a consolidação antes de importar em outro destino; a prévia bloqueia cópias
   dos mesmos recortes em bibliotecas diferentes.
2. Abra a importação de manifestos nas bibliotecas do Admin. Uma atividade individual precisa de
   uma biblioteca de destino; o arquivo completo também pode preparar uma nova biblioteca.
3. Leia a prévia: ela mostra o que será criado, atualizado, mantido e o que conflita com uma
   edição já existente. Compare o conteúdo quando houver conflito e escolha explicitamente entre
   manter a edição atual e aplicar o conteúdo do arquivo, conforme as ações disponíveis.
4. Aplique a importação. Abra os rascunhos para revisar enunciados, apoio, objetivos, ficha e guias.
5. Continue pelo fluxo de prévia, revisão editorial e publicação da plataforma.

Os arquivos não carregam aprovação, estado de publicação, identidade de revisor, licenças ou
permissões. A importação prepara rascunhos: as revisões publicadas e as tentativas que as utilizam
continuam seguindo os contratos de publicação e histórico. Ausência de uma atividade no arquivo
não pede sua exclusão da biblioteca de destino.

Soluções e orientações privadas fazem parte desses arquivos de autoria. A projeção destinada à
criança continua sendo produzida pelos contratos do player, depois da publicação.

## Duas formas do envelope V1

Os arquivos ligados nas tabelas trazem exemplos válidos com todo o conteúdo, sem campos abreviados.

| Campo | Biblioteca | Atividade individual |
| --- | --- | --- |
| `schemaVersion` | `1` | `1` |
| `kind` | `library` | `activity` |
| `sourceNamespace` | Origem estável da coleção | Origem estável da atividade |
| `key` | Chave estável da coleção | Chave estável da atividade |
| `contentVersion` | Versão editorial inteira positiva | Versão editorial inteira positiva |
| `library` | `slug`, `title`, `description`, `curriculumFramework` | Ausente |
| `activities` | Entradas com origem, chave, versão e conteúdo próprios | Ausente |
| `content` | Em cada entrada de `activities` | Conteúdo completo da atividade |

As bibliotecas canônicas usam `informach.missao-saber.acervo`; os nove recortes conservam
`informach.missao-saber` nas entradas. A identidade de cada atividade é o par
`sourceNamespace + key`, dentro da biblioteca de destino. Uma biblioteca pode conter atividades de
origens diferentes; por isso cada entrada conserva seu namespace, mesmo quando ele coincide com o
do cabeçalho.

O `key` da biblioteca identifica o pacote portátil. O UUID da biblioteca de destino é informado
separadamente ao Admin. O slug comercial de uma biblioteca existente é imutável; uma divergência
precisa aparecer na prévia e não pode ser resolvida mudando esse slug.

Para conteúdo criado manualmente na plataforma, a exportação pode usar `sistema-zero.manual` com
chaves como `library-<uuid>`, `activity-<uuid>` e `<tipo>-<uuid>`. Isso produz uma identidade estável
sem criar registros durante a leitura de exportação. A importação em outro destino resolve seus
próprios UUIDs; um UUID mencionado na chave não concede autorização nem acesso.

## Chaves internas e referências

O conteúdo portátil acompanha `ActivityDraftContent`. Os campos de identidade mudam de forma:

| No rascunho | No manifesto |
| --- | --- |
| `objectives[].id` | `objectives[].key` |
| `criteria[].id` | `criteria[].key` |
| `variants[].id` | `variants[].key` |
| `variants[].steps[].id` | `variants[].steps[].key` |
| `criterionIds` nos objetivos e etapas | `criterionKeys` |

As chaves são legíveis e estáveis: `objetivo-principal`, `resolver-desafio`, `familia`,
`profissional` e `resolver`, por exemplo. Uma etapa pode usar `resolver` em duas variantes, porque
sua identidade inclui a variante. Objetivos, critérios e variantes têm chaves únicas nas suas
respectivas listas; todas as referências precisam apontar para critérios existentes.

Títulos e enunciados podem mudar mantendo as mesmas chaves. Mudar uma chave significa apresentar
uma nova identidade à reconciliação da importação. `contentVersion` indica uma edição do conteúdo;
não concede aprovação, acesso ou permissão para substituir uma edição manual.

O arquivo guarda uma definição completa da atividade, incluindo listas vazias e referências nulas
quando aplicáveis. Não é um patch parcial: remover um item de uma lista da atividade é uma alteração
do conteúdo proposto para aquele rascunho.

## Limites e recusas

| Limite | Valor |
| --- | --- |
| Arquivo de manifesto | 2 MiB em UTF-8 |
| Atividades em uma biblioteca | 50 |
| Comando de importação | Tamanho do manifesto + 64 KiB para metadados e decisões |
| Conteúdo materializado de uma atividade | 1 MiB menos 4 KiB reservados para o salvamento normal |
| Namespace ou chave | Até 100 caracteres |
| Objetivos, critérios, variantes, etapas por variante | 20, 40, 24 e 64 |

O tamanho da atividade é conferido depois de considerar a substituição das chaves por UUIDs. Isso
evita importar um rascunho que depois excederia o limite do editor. Texto acentuado é contado em
bytes UTF-8; quantidade de caracteres e tamanho do arquivo não são a mesma medida.

O V1 aceita variantes `interactive`, formato `solve`, etapas interativas ou de reflexão, guias
inline e ficha pedagógica. Base de projeto, solução em arquivo, documentos, anexos e configurações
do Estúdio geram uma recusa com o caminho do campo. A exportação preserva tudo o que é suportado e
não descarta campos incompatíveis para aparentar sucesso.

Descrições e outros campos em elaboração podem continuar incompletos, conforme o contrato de
rascunho. Isso não dispensa o diagnóstico de publicação nem a revisão editorial.

## Contratos para implementação

Importação pelo subpath `@sistemazero/core/activity-manifests`:

- `ActivityManifestSchema`: valida o envelope e o conteúdo portátil.
- `parseActivityManifestJson(text)`: confere o limite do arquivo antes de analisar o JSON.
- `materializeActivityManifestContent(content, resolveId)`: cria o conteúdo do rascunho com IDs
  fornecidos pelo resolvedor do serviço; o resolvedor reaproveita o mapa persistido da importação.
- `exportActivityManifestContent(rawDraft, resolveKey)`: valida o conteúdo e substitui IDs pelas
  chaves do resolvedor. Conteúdo incompatível lança `ActivityManifestPortabilityError`, com
  `code: ACTIVITY_MANIFEST_NOT_PORTABLE` e problemas por caminho.
- `canonicalActivityManifestValue(value)`: serializa chaves em ordem estável para os hashes do
  serviço. O chamador escolhe se compara conteúdo, manifesto ou a prévia inteira.

Os resolvedores recebem `kind` (`objective`, `criterion`, `variant` ou `step`) e a chave ou ID.
Etapas também recebem `variantKey` ou `variantId`. `activityManifestNodePath` produz caminhos sem
ambiguidade, como `criterion:resolver-desafio` e `step:familia:resolver`.

`PreviewActivityManifestCommandSchema` recebe `manifest` e `targetLibraryId`. O apply acrescenta
`operationId`, `expectedFingerprint` e decisões explícitas em `resolutions`, identificadas por
`kind + sourceNamespace + key`. As visões de preview/apply são estritas; autorização,
reconhecimento de importações anteriores, concorrência e persistência pertencem ao serviço Members.

## Gerar e conferir os exemplos

Os arquivos desta pasta vêm dos nove modelos curados em
`packages/core/src/activity-interactions/pilot.ts` e da fábrica de rascunhos correspondente.
`packages/core/src/activity-manifests/pilot.ts` transforma os rascunhos usando chaves legíveis.
O gerador aplica os schemas reais e o formatter Biome antes de escrever cada JSON.

Na raiz do repositório, com Bun 1.3.11 e as dependências instaladas:

```bash
bun run --cwd packages/core gen:activity-manifests
bun run --cwd packages/core check:activity-manifests
```

O modo `--check` compara os arquivos gerados sem gravá-los. Os testes
`activity-manifests.test.ts` e `activity-manifests-generated.test.ts` cobrem conversão ida/volta,
referências, fontes diferentes, limites, conteúdo incompatível e coerência dos doze arquivos com
o catálogo. A geração não chama serviços, não usa banco e não publica conteúdo.
