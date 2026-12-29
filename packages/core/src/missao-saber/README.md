# Conversão editorial do Missão Saber

Este módulo é privado de autoria e geração. Os JSONs em `snapshot/` contêm o catálogo autoral com
soluções e **não devem ser importados por componentes de aluno**. Nenhum arquivo está no barrel
público do Core, e o conversor recebe o snapshot como argumento; o carregamento de arquivos fica
somente em `scripts/missao-saber/`.

- `source/`: contratos puros da revisão de origem, sem Next.js, banco ou serviços.
- `snapshot.ts`: contrato da captura, origem fixada e conferência das revisões e identidades.
- `markings.ts`: classificação inicial por área e faixa sugerida, sem autorização ou BNCC inferida.
- `classification-data/`: 896 revisões editoriais explícitas, com dificuldade por faixa/tema,
  códigos BNCC, evidências por etapa e hash do conteúdo examinado; inclui 336 questões reservadas.
- `pedagogical-review.ts`: valida o catálogo e consulta namespace + key, sem inferir marcações
  para conteúdo desconhecido. `reviewed` não significa validação empírica nem aprovação de publicação.
- `converter.ts`: transformação determinística em manifestos nativos, investigações abertas,
  índices e referências das trilhas. Não publica nem cria aprovação editorial.
- `snapshot/index.json`: metadados, ledger de revisão original e hashes das 59 partes.

As identidades são da fonte, sem UUIDs do destino. A substituição `:` → `.` é injetiva porque
as identidades aceitas da fonte não contêm ponto; a conversão rejeita o restante em vez de limpar
caracteres e permitir colisões. As variantes e etapas usam chaves estáveis, para o importador
reaproveitar os UUIDs de uma importação anterior.

O teste `packages/core/tests/missao-saber-converter.test.ts` percorre os 3.308 itens, confere a
equivalência das soluções e das devolutivas, o resultado de justificativa, a separação dos bancos,
os limites, a cobertura e o ciclo de importação/exportação. A documentação de uso e os arquivos
gerados ficam em `docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo/`.

`scripts/missao-saber/generate-review-queue.ts` compara a curadoria com todos os manifestos
canônicos. `generate-classification-tables.ts` produz as tabelas de atividades, vínculos, questões
e descrições das habilidades. Os hashes esperados da curadoria não são atualizados pelos
geradores: mudar o conteúdo exige nova leitura editorial, preservando a revisão anterior no Git.

## Revisão local dos bancos de avaliação (24/12/2026)

As 336 questões de `snapshot/assessment-banks.json` foram reescritas aqui: situação nos enunciados,
um engano próprio em cada alternativa errada, dicas de ação e cinco alternativas nos simulados. Elas
não são mais iguais à revisão de origem. **Rodar `capture.ts` de novo traria o texto antigo de
volta**: antes de uma nova captura, preserve este arquivo.

Ao mudar uma questão de um banco:

1. altere `assessment-banks.json` e some 1 ao `version` do banco. O `contentVersion` da atividade
   sai desse número, e o importador do Admin só trata o arquivo como mais novo se ele subir;
2. grave com `writeMissaoSaberSnapshot`, com o `sourceReview.itemDigests` do item recalculado;
3. releia as racionais do banco em `classification-data/avaliacoes.json` e só então atualize o
   `reviewedContentSha256`;
4. rode `generate.ts`, `generate-review-queue.ts` e `generate-classification-tables.ts`.
