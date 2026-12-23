# Validação dos manifestos V1

Verificação local em 08/12/2026, sobre a implementação que depende da PR #335. Esta prova
qualifica a mudança de código; não representa uma implantação nem uma importação editorial em
staging ou produção.

## Resultados executados

| Área | Resultado | O que foi conferido |
| --- | --- | --- |
| Core | 13 testes, 196 verificações; aprovados | Os nove modelos atravessam exportação/materialização com UUIDs diferentes; referências, chaves, fontes mistas, limites e recusas de conteúdo não portátil |
| Arquivos piloto | 12 JSONs válidos e coerentes com o gerador | Três bibliotecas completas e nove atividades individuais, conferidas contra os schemas e o catálogo |
| BFF Admin | 9 cenários novos em processo isolado; regressão existente aprovada | Entrada e saída estritas, destino e identidade do lote, operação, corpo limitado mesmo sem Content-Length, exportação, erros normalizados e cache privado |
| Interface Admin | 11 cenários DOM, 57 verificações; aprovados | Arquivo/colagem, biblioteca/atividade, escolhas explícitas, repetição, prévia vencida, comparação omitida, resposta atrasada, leitura sem escrita e exportação |
| Download | Teste de fronteira aprovado | Um arquivo válido com 1.131.232 bytes compactos e 2.127.232 bytes indentados é baixado compacto e aceito novamente pelo importador |
| Gateway | 90 testes, 890 verificações; aprovados | Rotas novas e configuração real, papéis, conta ativa, limite compartilhado, ausência de retry automático e bloqueio ao Kids |
| Members HTTP e cobertura | 131 testes, 518 verificações; aprovados | Rotas novas, autoria existente e classificação das tabelas na exclusão/junção |
| PostgreSQL — manifestos | 15 testes, 83 verificações; aprovados, sem casos ignorados | Aplicação real, replay, conflitos, preservação editorial, rollback, concorrência e exportação |
| PostgreSQL — regressão | 11 testes; aprovados | Autoria P1-10 e trava de entrega |
| Biome CI completo | 24.451 arquivos conferidos, exit 0 | Comando normal de CI do monorepo, sem modificar arquivos |
| Diff | Aprovado | `git diff --check` e versão staged sem erros de whitespace |

O comando combinado do BFF e da regressão de bibliotecas apresentou 13 testes pais e 107
verificações. O teste pai de manifestos executa seus nove cenários em outro processo, para não
contaminar os mocks das demais suítes. Os números dessa tabela não devem ser somados como uma
contagem única de testes independentes.

## Prova com PostgreSQL

O banco descartável executou migrations oficiais duas vezes. A migration
`0312_activity_manifests` acrescenta somente as duas tabelas de vínculos editoriais. O snapshot
gerado não altera nem remove tabelas existentes.

Foram observados, em SQL real:

- Preview e exportação sem gravação.
- Criação de biblioteca completa e rascunhos normalmente editáveis.
- Repetição concorrente da mesma operação com um único resultado.
- Reimportação igual sem novas atividades ou incremento indevido de versão.
- Mudanças manuais exigindo decisão explícita; itens ausentes preservados.
- Invalidação da prévia por mudança nos metadados, rascunhos, vínculos ou item ausente do arquivo.
- Falha provocada no segundo item revertendo biblioteca, primeiro rascunho, vínculos e ledger.
- Exportação manual e retorno à mesma atividade, incluindo UUIDs legados aceitos pelo contrato.
- Critérios, variantes e etapas acrescentados pelo editor conservando seus IDs ao reimportar.
- Revisão publicada e tentativa infantil fixada permanecendo iguais após atualização do rascunho.
- Importador reconhecido como autor, impedindo aprovação da própria alteração.
- Biblioteca arquivada bloqueada e rascunho arquivado preservado.
- Conteúdo não portátil recusando a exportação inteira, com identificação da atividade.
- Criação concorrente por origens diferentes com o mesmo slug: rollback e nova conferência,
  sem retornar um erro SQL bruto.
- Três conteúdos atuais de aproximadamente 760 KiB respeitando o orçamento de comparação;
  a omissão aparece explicitamente e não altera o fingerprint.

O PostgreSQL foi encerrado e os bancos descartáveis foram removidos ao fim da prova.

## Visual e uso no navegador

Chromium executou o `ActivityLibrariesClient` real, com o CSS e as fontes canônicas do Admin.
O transporte da prova visual é simulado; persistência e autorização são exercitadas nas suítes
de banco, HTTP e BFF descritas acima.

Foram conferidos 1440, 390 e 320 pixels de largura, sem rolagem horizontal, alvos de escolha de
pelo menos 44 pixels, uso por teclado, aplicação única, abertura do editor normal e download.
As capturas preservadas são:

- [Desktop com conflitos escolhidos](visual/manifesto-conflito-desktop.png)
- [Celular com conflitos escolhidos](visual/manifesto-conflito-mobile.png)
- [Editor normal depois da importação](visual/manifesto-editor-normal.png)

O runner `packages/admin/tests/activity-manifests-browser.mjs` foi incluído no workflow
`ci.yml`, ao lado da prova existente de bibliotecas.

## TypeScript: alcance e limite

Passaram, sem diagnóstico, focos estritos que estendem os tsconfigs reais do repositório,
executados um por vez com Node e heap de 3 GiB:

- Core: módulos novos, dois testes e gerador.
- Admin: novos componentes, helpers e testes; lista, detalhe, cliente, editor existente e
  fixture do navegador; BFF e quatro route handlers.
- Gateway: configuração das rotas.
- Members: persistência, porta e serviço; HTTP, composição e tratamento de erros.

O foco de integração do Members que alcança `server.ts` e o harness SQL foi encerrado pelo
ambiente com **exit 137**, sem diagnóstico TypeScript. Ele **não está aprovado** por esta
verificação. Não se alteraram configurações de tipos, gates ou opções para esconder o limite.
O typecheck completo, os builds e a integração do monorepo continuam dependendo do CI completo.

## Como repetir as provas

Com Bun 1.3.11 e dependências do lockfile instaladas:

```bash
# Na raiz
bun --no-env-file run ci --diagnostic-level=error --max-diagnostics=none
bun --no-env-file run --cwd packages/core check:activity-manifests

# Em packages/core
bun --no-env-file test tests/activity-manifests.test.ts tests/activity-manifests-generated.test.ts

# Em packages/admin
bun --no-env-file test tests/activity-manifests-bff.test.ts tests/activity-library-bff.test.ts
bun --no-env-file test tests/activity-manifests-ui.test.ts tests/activity-libraries-ui.test.ts

# Em packages/api-gateway
bun --no-env-file test tests/unit/activity-library-routes-config.test.ts tests/unit/config.test.ts tests/unit/kids-access-policy.test.ts

# Em packages/members, com ACCESS_RIGHTS_TEST_DATABASE_URL de banco descartável configurada
ACCESS_RIGHTS_TEST_REQUIRED=1 bun --no-env-file test tests/db/activity-manifests.test.ts tests/proposta/p1-10.test.ts tests/db/activity-library-delivery-lock.test.ts

# Na raiz, com Chromium do Playwright disponível
node packages/admin/tests/activity-manifests-browser.mjs
```

A mudança alcança o Core. O CI focado de `qa/**` exige o CI completo quando a lista de pacotes
afetados ultrapassa dez. Antes de integrar esta branch, disparar e acompanhar:

```bash
gh workflow run ci.yml --repo informach/sistema-zero --ref qa/bibliotecas-manifestos
```

O conector GitHub disponível nesta sessão permite criar a branch e o PR, mas não oferece
`workflow_dispatch`. A execução remota do CI completo deve ser conferida no PR, sem substituir
esse gate pelos resultados locais. A integração da PR #335 precede a integração desta entrega.
