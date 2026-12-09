# Consolidar bibliotecas do piloto que ainda são rascunhos

Este comando resolve somente a instalação em que as bibliotecas piloto e as bibliotecas do acervo já existem, foram importadas com identidade editorial e **nunca foram publicadas**. Ele transfere as atividades existentes para o acervo, mantendo seus UUIDs e rascunhos. A classificação pedagógica é uma mudança editorial separada, descrita em [CLASSIFICACAO-COMPLETA.md](CLASSIFICACAO-COMPLETA.md), e entra nos rascunhos pela importação normal dos manifestos atualizados.

## Pares exatos

| Faixa | Origem, namespace `informach.missao-saber` | Destino, namespace `informach.missao-saber.acervo` |
| --- | --- | --- |
| Explorador | `missao-saber-explorador` | `missao-saber-acervo-explorador` |
| Construtor | `missao-saber-construtor` | `missao-saber-acervo-construtor` |
| Inventor | `missao-saber-inventor` | `missao-saber-acervo-inventor` |

Os endereços das bibliotecas precisam coincidir com as chaves dessa tabela. A resolução usa namespace e chave, e recusa origem ambígua. A origem deve conter exatamente as três atividades conhecidas daquela faixa, cada uma ligada à identidade original `informach.missao-saber`. Nomes parecidos não são critério de fusão.

O destino precisa existir antes da consolidação. Instalações novas podem importar diretamente os manifestos unificados. Em instalações antigas, não copie primeiro os nove itens do piloto para o destino: a existência de duas atividades com a mesma identidade exige uma revisão específica. O importador impede essa cópia enquanto a identidade existir em outra biblioteca. Se o destino ainda não existe, sua preparação deve manter o namespace e a chave canônicos e conter apenas os itens da expansão que ainda não existem; confira a prévia normal de importação antes de aplicar. O comando de consolidação não cria bibliotecas ou decide conflitos de importação.

## Conferência antes de aplicar

O operador deve utilizar a credencial de banco do ambiente escolhido e uma conta administrativa autorizada para a autoria. O UUID do ator identifica a pessoa no ledger; este utilitário interno não substitui autenticação nem cria uma permissão pública. Escolha uma janela editorial sem importações ou publicação paralelas por ferramentas que não participem das travas da aplicação.

O comando não procura arquivos `.env`, não descobre ambientes e não imprime a URL do banco. Como Bun pode carregar `.env` antes de executar um script, **`--no-env-file` é obrigatório**. A variável escolhida deve ser fornecida pelo ambiente do operador ou pelo gerenciador de segredos, sem colocar credenciais em argumentos ou documentos.

```sh
bun --no-env-file scripts/missao-saber/consolidate-pilot.ts \
  --database-env=ZERO_CATALOG_DATABASE_URL \
  --bands=explorador
```

Sem `--bands`, examina os três pares. `--tls` exige TLS na conexão. A saída JSON apresenta `mode: "preview"`, a impressão SHA-256 `fingerprint`, os pares e UUIDs, as atividades que seriam movidas, as próximas versões e `blockers`. Essa consulta roda em transação PostgreSQL `REPEATABLE READ READ ONLY`. Ela não grava ledger, licença, rascunho ou revisão. A impressão cobre o estado das bibliotecas, suas identidades, atividades, rascunhos, hashes, idMaps, prévias e referências conferidas.

Confirme que os UUIDs correspondem ao acervo desejado e que `canApply` é `true`. Uma prévia bloqueada retorna código de saída 2. O operador deve guardar o resultado em seu registro privado de mudança. O comando não imprime respostas das atividades nem conteúdo dos rascunhos.

```sh
bun --no-env-file scripts/missao-saber/consolidate-pilot.ts \
  --database-env=ZERO_CATALOG_DATABASE_URL \
  --bands=explorador \
  --apply \
  --fingerprint=<impressao_da_previa> \
  --actor=<uuid_do_operador> \
  --operation-id=<uuid_novo_da_operacao>
```

Os valores entre `<...>` são marcadores e precisam ser substituídos. Use exatamente as mesmas faixas e o mesmo ambiente da prévia. Não altere a impressão para contornar uma recusa. Mudou qualquer estado conferido? Gere e revise outra prévia.

## O que a transação preserva e altera

- Move `activities.library_id` e `activity_manifest_activities.library_id` juntos. Preserva UUID da atividade, UUID e versão do rascunho, conteúdo, hash, autores, `contentVersion`, `lastImportedSha256` e `idMap`.
- Transfere para o destino o binding da biblioteca piloto. O namespace e a chave legados continuam identificáveis. Incrementa a versão dos bindings movidos.
- Arquiva a biblioteca antiga, conservando UUID, endereço e metadados. O destino continua em `draft`.
- Avança as versões das duas bibliotecas para um número **maior que todas as versões registradas em suas prévias editoriais**, além das versões atuais. Isso evita que uma prévia antiga do piloto coincida por acaso com a nova versão do destino. Prévia e revisão editorial permanecem armazenadas; publicar exige nova conferência.
- Conserva os itens das trilhas: eles referenciam o mesmo UUID de atividade. Não altera cursos nem a ordem das trilhas.
- Registra ator, operação, impressão do pedido e recibo em `activity_library_operations`. O recibo contém IDs e versões, sem conteúdo pedagógico ou respostas.

A ordem de trava é operação → catálogo `missao-saber-pilot-consolidation` → tabelas de bindings → bibliotecas por UUID → atividades → rascunhos → linhas dos bindings → tabelas de referências. O importador dos itens conhecidos participa da mesma trava do catálogo. As tabelas de bindings e de direitos/histórico examinadas recebem `SHARE NOWAIT`: nenhum escritor consegue inserir uma licença ou uma identidade concorrente entre a leitura e o commit. As travas de linha também usam `NOWAIT`, evitando esperar por uma autoria que dependa dessas tabelas. Um escritor já ativo provoca `CATALOG_BUSY`, desfaz a transação inteira e exige nova prévia na janela editorial. Não execute migrations de schema em paralelo.

Todas as faixas escolhidas são uma única transação: uma pendência impede o conjunto inteiro. Para avançar somente com uma faixa elegível, gere uma nova prévia com a seleção explícita dessa faixa.

Repetir a mesma operação, ator, faixas e impressão retorna o mesmo recibo sem repetir efeitos. Reutilizar a operação com outro ator ou comando recusa. Depois de uma consolidação concluída, uma nova prévia reconhece a identidade já transferida como pendência; o replay deve usar a operação original.

## Pendências que exigem outro procedimento

A operação recusa ambas as bibliotecas se houver estado diferente de `draft`, `publishedAt` preenchido, revisão atual ou **qualquer revisão publicada histórica**, mesmo que a atividade tenha voltado a rascunho. Também recusa rascunho ausente, arquivado ou com hash inconsistente; identidade duplicada, fora da biblioteca declarada ou com destino inesperado; e conteúdo extra na biblioteca piloto.

A guarda lê o catálogo SQL de Members e procura referências diretas `library_id` e `activity_id`, inclusive em tabelas futuras. Assim, tentativas, sugestões, demonstrações, sessões compartilhadas e medições impedem a transferência mesmo quando não possuem FK ou quando o `library_id` histórico diverge do cadastro atual. As exceções são apenas as tabelas de autoria/bindings movimentadas ou preservadas e os itens das trilhas que conservam o UUID. Ela também confere `target_id`/`target_parent_id` em `editorial_items` e `content_roles`: pautas e papéis editoriais precisam de decisão própria e não são transferidos automaticamente.

Também inspeciona colunas JSON/JSONB das famílias de direitos, compras, licenças, matrículas, bolsas e histórico de uso/ajuda. Isso abrange `access_grants.resource`, referências de trabalho iniciado, recibos de direitos, auditoria, `scholarship_programs.scope` e `scholarship_awards.scope`, inclusive vínculos revogados ou aninhados. A busca conservadora por UUID/endereço pode apontar uma referência desativada que ainda exige análise; ela não a remove automaticamente. O relatório identifica somente tabela e coluna, não dados pessoais ou conteúdo da referência.

Este utilitário não inspeciona outros serviços, não migra direitos comerciais externos e não converte biblioteca publicada em rascunho para fazê-la passar. Uma biblioteca já publicada permanece uma pendência concreta para um procedimento próprio que preserve licenças, revisão fixada, tentativas e histórico. Falta de permissão para ler uma dependência, erro SQL ou conflito aborta a aplicação.

## Verificação

`packages/members/tests/db/missao-saber-consolidation.test.ts` utiliza PostgreSQL real, banco descartável próprio e as migrations oficiais pelo harness `openAccessRightsDatabase`. Cobre prévia sem escrita, preservação de identidade e conteúdo, prévias antigas com versão superior à do destino, referências em trilhas, replay concorrente, ator divergente, prévia obsoleta, publicação histórica, colisão de identidade, direitos/JSON aninhado, escritores concorrentes de licença e binding, histórico sem FK, atomicidade entre faixas e tabela futura desconhecida.

Sem `ACCESS_RIGHTS_TEST_DATABASE_URL`, os testes de banco são pulados: isso não qualifica o SQL. A execução deve ocorrer na bateria remota de PostgreSQL, com `ACCESS_RIGHTS_TEST_REQUIRED=1`. Nenhuma conexão com ambiente de aplicação é necessária para gerar os arquivos ou executar os testes unitários de conteúdo.
