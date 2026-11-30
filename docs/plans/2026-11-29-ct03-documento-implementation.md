# CT03 — primeira tarefa: documento completo da aula

**Objetivo:** admitir um documento de aula com raiz explícita e fechamento nativo inteiro, preparando o leitor antes da ativação do escritor.

**Desenho:** [CT03](2026-11-29-ct03-pinta-aulas-design.md). Esta tarefa não ativa editor, nuvem, conteúdo nem entrega em produção. A integração completa segue as quatro bordas do desenho. Execução em linha nesta sessão; testes exclusivamente no GitHub.

## Arquivos

- Criar packages/pinta/src/assets/lesson.ts: envelope pequeno e admissão por codecs existentes.
- Criar packages/pinta/src/assets/lesson.test.ts: provas de raiz, regiões/regras/projeções, integridade e recusa inteira.
- Alterar packages/pinta/src/assets/purity.test.ts: incluir a nova entrada no guarda de grafo sem React/estado.
- Alterar packages/pinta/package.json: subpath puro ./assets/lesson.
- Criar .github/workflows/ct03-qualification.yml: qualificação remota desta candidata, sem deploy.

## Contratos

O escritor writePintaLessonDocument(root: PintaWorkshopAsset, catalog: readonly PintaWorkshopAsset[]) retorna Promise<{ok:true,json:string}|{ok:false,reason:LessonDocumentIssue}>. O leitor readPintaLessonDocument(json:string) retorna Promise<{ok:true,root:PintaWorkshopAsset,assets:PintaWorkshopAsset[],nativeVersion:number}|{ok:false,reason:LessonDocumentIssue}>. LessonDocumentIssue é invalid, unsupported, too-large ou missing-dependency. O envelope tem exatamente format=pinta-lesson, version=1, rootId e gallery. gallery conserva o arquivo canônico da oficina.

## Passos

- [x] Escrever contraprova do leitor antigo, usando automapFixture e prepareMapRegions; o leitor legado deve recusar o mapa regional e o novo deve conservar a raiz e o livro.
- [x] Escrever prova em que a folha está primeiro no arquivo e tem updatedAt maior que o mapa; rootId continua selecionando o mapa.
- [x] Exercitar as fixtures congeladas de projeção nativa 9, com igualdade dos dados reabertos.
- [x] Exercitar raiz ausente, ID duplicado, dependência removida, desenho extra fora do fechamento, versão futura, campo desconhecido e teto do arquivo; nenhuma recusa devolve um subconjunto.
- [x] Implementar somente a casca, reutilizando workshopAssetBundleToJson, readPintaWorkshopBackup e collectAssetBundle. O arquivo nativo mantém 32 MiB; o envelope acrescenta no máximo 1024 bytes de cabeçalho.
- [x] Incluir a entrada no teste de pureza do grafo e exportá-la pelo subpath de dados.
- [x] Executar no GitHub: bun --no-env-file test ./packages/pinta/src/assets/lesson.test.ts ./packages/pinta/src/assets/purity.test.ts; depois bun run --cwd packages/pinta typecheck e Biome dos arquivos alterados. O workflow conserva logs e patch pequeno de formatação.
- [x] Aplicar eventual patch do runner, requalificar a mesma tarefa e registrar o resultado. Só então seguir para a raiz transacional.

A promoção dessa base de leitura exige revisão do percurso completo antes de declarar compatibilidade de rollback. A fila CT03 não conclui por esse módulo isolado.

Qualificação concluída em [46328571394](https://github.com/informach/sistema-zero/actions/runs/46328571394), fonte feec812df: 11 testes, tipos e Biome aprovados. A primeira rodada 46328349128 aprovou testes/tipos e forneceu o patch exato de formatação aplicado. Não houve implantação CT03.
