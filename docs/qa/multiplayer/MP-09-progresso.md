# MP-09: histórico de implementação do banco e rig

Estado atual em 02/12/2026: MP-09 concluída e revisada localmente. O [recibo final](MP-09.md) registra o rig com HTTP e serviços reais, a revisão e os 366 testes aprovados. Os parágrafos seguintes são checkpoints anteriores, cuja pendência de infraestrutura foi resolvida nesse aceite. As provas do produto de salas permanecem nas MP-17/18/23/24; nenhuma escrita em produção.

Checkpoint de código: `9afb0e4d5`, no worktree isolado. As verificações abaixo pertencem a essa implementação; a integração local é registrada separadamente após sua conferência.

O schema próprio `multiplayer` já declara 17 tabelas: salas, três slots por autor, leases do anfitrião, vagas e épocas persistentes, participantes, convites, pedidos de ingresso, vínculos aprovados, comandos, checkpoints, lotes de entradas, eventos, denúncias, idempotência, inbox, outbox e uso único de tickets. As referências externas não recebem FK para outros serviços. Checkpoints e diários privados guardam referências e metadados de cifragem, nunca uma seed ou token em claro.

O Drizzle Kit 0.31.5 gerou as 17 tabelas e as migrações incrementais de constraints. Uma migração custom gerada separadamente protege vínculo imutável, transições, geração e diário durável. Members ganhou cinco tabelas próprias, geradas pelo script do serviço: vínculos da publicação, intervalos, projeção, inbox e outbox de hospedagem. Nenhuma tabela antiga recebeu alteração de dados ou estrutura.

A primeira geração de sete tabelas serviu apenas ao teste inicial em banco descartável; seus arquivos ainda não rastreados foram regenerados antes de qualquer commit ou uso compartilhado. Nenhum SQL de schema gerado foi editado à mão. A remoção de uma geração local incorreta posterior usou o comando oficial `drizzle-kit drop`, limitada à última migração não rastreada deste worktree. A migração já aplicada em qualquer ambiente compartilhado nunca pode ser removida assim.

Os testes usam containers exclusivos de Postgres e Redis, publicados somente em loopback, com banco e namespace aleatórios. O runner remove variáveis de serviços reais antes de executar os testes. O rig atual oferece SQL real, migração e relógio controlável; suas capacidades de HTTP, publicação e direitos serão ligadas às implementações reais dos serviços, sem fabricar respostas de sucesso.

## Achados já tratados

- O Bun remove o separador `--` de parte das invocações. O parser comum do runner agora aceita as duas formas e continua recusando comandos diferentes de `bun test`. A regressão falhou antes e passou depois.
- Uma conexão reservada do postgres.js não possui as propriedades exigidas pelo construtor `drizzle()`, apesar do tipo aceito. O coordenador usa os arquivos gerados lidos pela API pública do Drizzle e uma transação real do postgres.js. A trava consultiva é transacional e o journal deve ser um prefixo íntegro dos arquivos, com hash e ordem conferidos. Não injeta propriedades no driver nem ignora divergências de histórico.
- `CHECK` do Postgres aceita valor lógico desconhecido. Os predicados de vínculo exigem `IS TRUE`, impedindo que uma época nula contorne as restrições de participante ativo.
- O matcher assíncrono profundo do Bun permaneceu pendente ao receber um `PostgresError`. Uma contraprova com SQL real confirmou a rejeição correta do banco. Os testes leem explicitamente código e nome da constraint, sem mudar a persistência para acomodar o matcher.
- O SQL aceitava alterar revisão/autoria e escrever comandos de uma geração antiga. Os novos triggers recusam essas mudanças, tornam encerramento terminal, impedem regressão de cursores e exigem que recuperação avance a geração com outro processo. Entradas duráveis existentes são imutáveis; o histórico de gerações anteriores continua guardado.
- Um pedido podia apontar para convite de outra sala. A FK composta agora vincula convite e sala. O gerador produziu primeiro a FK e depois a chave única, uma ordem inválida no Postgres. A geração foi refeita em dois passos, expandindo a chave antes de gerar a FK, sem trocar linhas do SQL gerado manualmente.
- Locks usam UUID normalizado e ordem autor, anfitriões ordenados, slots, sala e, nas próximas integrações, participante. Uma lease vencida continua ocupada até recuperação ou encerramento com fence. A limpeza tenta remover Postgres e Redis independentemente e preserva a causa original se o preparo e a limpeza falharem.

Os repositórios de sala, slot e evento compartilham uma transação real do Drizzle. Eventos e outbox são gravados junto com a reserva. Essa unidade de trabalho não concede autorização: os serviços das próximas tarefas precisam provar a autoria, o direito e a admissão antes de chamá-la.

## Verificação intermediária

A suíte ampla Bun passou em 91 testes e 49.590 asserções, em 16 arquivos, incluindo transporte real, autoridade/previsão e 17 testes SQL novos. Os três testes de repositório foram repetidos após reforçar a prova de rollback da outbox e alternar a grafia do UUID nas vinte reservas concorrentes. Eles passaram com dez asserções. Não são chamadas HTTP nem duas réplicas do produto: essas provas continuam exigidas em MP-17.

O ensaio SQL inclui banco vazio com dois migradores concorrentes, cancelamento real de conexão aguardando lock, reaplicação, recusa de hash de journal adulterado e preservação de curso após aplicar todo o histórico Members anterior e a expansão nova. Não há backfill nesta etapa; o inventário e a resolução dos casos legados pertencem a MP-10. Rollback da aplicação conserva as tabelas aditivas. O CLI de migração recusa histórico de versão futura e não deve rodar automaticamente durante rollback do app.

O [recibo do banco](MP-09-banco.json), extraído do Postgres descartável, registra 22 tabelas, 87 índices, 144 constraints e seis triggers. Geração repetida nos dois pacotes não criou diff e preservou os hashes de todos os arquivos de migração. `drizzle-kit check` confirmou os journals e snapshots. Orçamentos locais: lock 1,5 s e statement 5 s. Os índices de fila, expiração, autoria, operação e recuperação constam do recibo; não são uma medição de capacidade sob carga.

O typecheck de Multiplayer passou. A checagem focada em schema, conexão e tabelas novas do Members também passou. A checagem completa de Members atingiu o heap do Node em 4 GiB e em 6 GiB, sem emitir diagnóstico TypeScript. Uma contraprova com o schema anterior lido do Git, sem alterar o worktree, também esgotou 6 GiB ao conferir o grafo existente de serviços. Não se declara esse typecheck completo aprovado e não se altera seu gate de CI para esconder a ressalva. Biome passou em 27 arquivos e o verificador do plano conferiu 64 tarefas, 11 documentos e 59 links locais, sem falhas. O runner geral e o script de testes do pacote agora provisionam bancos locais descartáveis, sem pular os testes SQL. O kernel nativo não mudou nesta fase; o build e os cinco hosts certificados continuam os de MP-08.

O rig possui SQL real, relógio e descarte. As capacidades `api`, `seedPublication`, `grantInterval`, `startNode` e `stopNode` devem ser ligadas às factories e aos serviços reais em MP-10 a MP-18. Não há resposta HTTP simulada de sucesso para preencher antecipadamente esse contrato. O fechamento de MP-09 exige essa integração e o recibo final; essa pendência não elimina os gates das demais tarefas.

A checagem da base identificou que Auth contém duas migrações adicionais na base publicada. A migração de corte institucional é explicitamente de staging e não deve ser promovida automaticamente como pré-requisito deste trabalho. As mudanças de purpose e desktop precisam reconciliar esse histórico antes de gerar migrações de Auth. Não houve push ou deploy neste checkpoint.

## Integração local e revisão do ensaio

O código entrou na staging local como `e4f27abd3`, com documentação em `b12f623d2`. A primeira conferência local detectou uma premissa incorreta do teste: ele exigia sucesso simultâneo de dois migradores, embora o orçamento de lock seja 1,5 segundo. Um segundo migrador pode receber `55P03` enquanto o primeiro termina. A aplicação continua falhando fechado nesse caso, sem retry oculto ou aumento do orçamento.

A correção `c7e856801`, integrada como `30ed7c147`, exige ao menos um migrador concluído e aceita somente `55P03` do concorrente recusado. Depois executa uma nova chamada explícita de migração. Também força a expiração do lock, confere journal e tempo limitado, e só então testa o cancelamento real por conexão identificada. O ensaio corrigido passou no worktree isolado; na staging local, passaram os 27 testes de banco/runner com 92 asserções e o typecheck de Multiplayer. Não houve mudança da lógica de produção para acomodar o teste.

Antes e depois da integração, os SHA-256 dos três arquivos rastreados pendentes de outras frentes coincidiram. Os 98 caminhos não rastreados anteriores continuaram presentes. Não houve stash, reset, promoção de migrações de Auth, merge integral da base publicada, push ou deploy. Os bancos usados na conferência foram descartados.
