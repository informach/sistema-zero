# CT03 — raiz transacional do documento de aula

**Concluído em produção — 30/11/2026.** Este subplano integra a PR307/main `d726d4cd4b6d3e379eab9fb0557f6d479922dfb7`, com árvore da candidata51b qualificada em [11/11 grupos dirigidos](https://github.com/informach/sistema-zero/actions/runs/46499237520), [13/13 oficiais](https://github.com/informach/sistema-zero/actions/runs/46499252151), configuração e equivalência. As três ondas canônicas concluíram, os seis serviços novos estão saudáveis e os seis predecessores foram retirados. O escritor novo é o único ativo; leitores e recuperação históricos permanecem. [Recibo de fechamento](../qa/levantamento-tecnico-2026-11-30/fechamento-codigo-producao.json).

Os relatos intermediários abaixo são históricos da implementação; expressões como WIP, pendente ou sem implantação descrevem a rodada datada, não uma pendência atual deste subplano. Conteúdo de aulas continua na LG03 e Arquipélago/LG10 por último.

**Objetivo:** tornar explícita a raiz do bloco no mesmo banco IndexedDB e na mesma autoridade que já guarda desenhos, peças e regiões. Continuação do codec puro qualificado em feec812df. Não ativa a aula nem o escritor da conta.

## Contrato

PintaPersistence ganha uma porta opcional lessonDocument, habilitada somente com namespace explícito e opção lessonDocument: true. A porta oferece capture(), seed(document), adopt(rootId) e replace(document,basis). document contém rootId e assets canônicos; capture devolve root, assets do fechamento e basis opaca da própria instância. A base guarda a revisão do metadado e as revisões locais de cada membro, com cópia comparável somente quando o registro ainda é legado.

Metadado: pinta:local:lesson-root com version=1, rootId e revision. O codec físico existente conserva esse registro comum e continua sendo dono dos chunks. Raiz e alterações de assets entram na mesma transação, por applyAssetTransitions. O autor antigo continua sujeito às revisões e capacidades locais existentes.

seed é condicional: uma raiz já existente vence o modelo, inclusive entre duas instâncias. Banco legado não vazio exige adopt(rootId) explícito; a porta não escolhe por data. replace exige uma base capturada da própria instância e recusa mudança em raiz ou dependências antes de escrever. A troca retira os membros do documento ativo anterior que não entram no novo, junto com a troca de raiz. O host deve confirmar a cópia anterior no armazenamento de recuperação antes de solicitar replace. Dados fora desse fechamento ativo são preservados; se uma cópia retida consumir um membro que sairia, a substituição é recusada. Eles não entram na captura da aula nem viram outra raiz ativa. O orçamento existente pode recusar a substituição, conservando o estado anterior.

## Arquivos

- Criar packages/pinta/src/state/lessonDocumentPersistence.ts: contrato, metadado, bases observadas e planejamento do documento.
- Alterar packages/pinta/src/state/persistence.ts: habilitação explícita da porta, delegando à transação e autoridade existentes, com notificações após commit.
- Alterar packages/pinta/src/state/workshopPersistence.ts: encaminhar a opção no mesmo armazenamento da oficina.
- Criar packages/pinta/src/state/lessonDocumentPersistence.test.ts: seed concorrente, captura/reabertura, raiz com dependência mais recente, base de aba antiga, falha de commit e migração explícita.
- Atualizar .github/workflows/ct03-qualification.yml: incluir as provas transacionais e a regressão workshopPersistence no runner remoto.

## Passos

- [x] Escrever as provas com namespace isolado por caso e a autoridade real, usando o transporte IndexedDB descartável já existente nos testes. Asserções verificam documentos e preservação, não contadores do mock.
- [x] Implementar a porta sobre o snapshot e applyAssetTransitions existentes, sem abrir outro banco ou caminho de escrita.
- [x] Garantir que duas sementes concorrentes devolvam a mesma raiz vencedora, com todas as dependências.
- [x] Editar só uma dependência por outra instância e recusar replace com base anterior, preservando a edição nova.
- [x] Simular falha na gravação do metadado; raiz e desenhos anteriores devem continuar iguais.
- [x] Reabrir por outra instância, adotar um legado explicitamente e confirmar o isolamento entre namespaces.
- [x] Rodar provas, tipos e Biome exclusivamente no GitHub; aplicar patch exato de formatação se necessário e requalificar.

Não concluir a CT03 por esta porta. Transporte de conta/entrega, autoria e consumidores ainda precisam acompanhar o documento completo.

Base concluída e qualificada: 3f8747bc4 / 46332341799, incorporada na rodada integral 43890a3ba / 46337450756. A porta não substitui a recuperação completa de conflitos do host.
