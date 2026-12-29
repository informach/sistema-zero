# MP-13: diagnóstico e releitura financeira auditada

30/11/2026. Checkpoint privado de diagnóstico da subetapa D. MP-13 e a implantação completa do Multiplayer continuam em andamento, progresso global 9/64. Não houve push, deploy, consulta Efí real, cobrança real ou alteração de dados de clientes.

## Comportamento ligado

Vendas > Operações conserva os indicadores existentes e acrescenta duas listas paginadas. A primeira mostra as execuções de pagamentos e assinaturas que ainda estão EXECUTING/UNKNOWN. A segunda mostra os avisos recebidos do banco que ainda precisam de processamento ou conferência. As projeções selecionam campos explícitos e omitem cliente/documento, token de notificação/cartão, hash original e respostas brutas. Uma consulta somente tentada não é anunciada como prova qualificada.

O Core é o dono dos motivos finitos e dos contratos estritos de consulta, listagem e recibo. Payments reexporta os mesmos motivos no port da fila. Gerações bigint viajam como strings decimais limitadas, sem arredondamento acima do inteiro seguro do JavaScript. O parser recusa caracteres inválidos sem lançar erro de BigInt: três casos vermelhos foram reproduzidos e corrigidos durante a revisão.

A equipe consulta; apenas admin/superadmin ativo na própria sessão pode pedir outra leitura de um aviso existente. Params UUID, corpo estrito com geração esperada/requestId, autor da sessão e token interno são conferidos. Sessão de perfil, conta emprestada e impersonação são recusadas na ação. O Gateway possui rotas explícitas de JWT e limites próprios, sem wildcard de escrita ou identidade escolhida no corpo. As respostas administrativas ficam private/no-store.

A migration oficial gerada 0039 cria a auditoria permanente e índices parciais das criações incertas. A ação insere a auditoria e incrementa a geração do mesmo aviso na mesma transação. Replay idêntico retorna o recibo original; requestId usado com outra fonte/geração conflita. Geração desatualizada e falha de fila desfazem também a auditoria. A data do último aviso real do banco é preservada. Pedir consulta não produz PAID, ledger, captura nem outbox financeiro e não faz POST ao provedor.

Não há FK da auditoria para a fila operacional: a retenção pode excluir recibos concluídos antigos, mas conserva autor, requestId, UUID do recibo e gerações da solicitação. Uma consulta com listagem e total usa snapshot readonly consistente, sem bloqueio financeiro. Fontes sem notificação ficam visíveis com sua execução original, sem recriação ou associação presumida.

## Admin e conferência visual

O BFF revalida sessão, CSRF existente, corpo de até 1 KiB, filtros/duplicatas e resposta do Gateway antes de expor dados. Uma resposta de sucesso com token/campos extras, outra fonte, outra geração ou página incompatível é recusada como 502 saneado. A chamada sempre passa pelo Gateway. Erro de consulta não aparece como lista vazia.

Cada lista mantém carregamento, erro, página e recarga próprios. A equipe vê a indicação de só leitura. A ação bloqueia clique repetido, preserva a geração exata, recarrega depois de conflito/resultado incerto e não reenvia POST automaticamente. Registro em leitura tem o botão desligado. O painel não oferece recriar uma cobrança incerta.

Usa os componentes e tokens reais do Admin, Atkinson/Bricolage/Geist Mono, padding simétrico e estados legíveis. A conferência visual encontrou rolagem lateral excessiva no celular; as linhas agora são empilhadas nesse tamanho. O tipo também revelou variante inexistente de Badge, corrigida para os estados suportados. Chromium real conferiu componente e CSS reais com respostas locais controladas, desktop e 390px: documento/body com 390px, sem overflow, ação explícita funcionando, leitura ativa protegida e nenhum pageerror. Imagens e relatório em `.cache/mp13-provider-ops-{desktop,mobile}.png` e `.cache/mp13-provider-ops-visual.json`. Não representa navegação autenticada em staging nem teste de banco remoto.

## Verificações

- Contrato compartilhado: 10 testes, 25 assertivas, sem falhas.
- Repositório real, auditoria e concorrência: oito testes e 42 assertivas com PostgreSQL descartável. Incluem rollback conjunto, duas conexões, replay depois da retenção e preservação da data do aviso do banco.
- HTTP, contrato e Gateway: 113 testes e 560 assertivas, sem falhas. JWT, papéis, status, identidade forjada, limite de corpo, bigint exato e no-store conferidos.
- BFF/UI em processos isolados: validação de respostas, erro distinto de vazio, staff readonly, clique duplicado e resposta de rede incerta. A suíte inteira de Admin passou: 1.262 testes, cinco mil assertivas em 224 arquivos.
- Suíte ampliada Core/Members/Gateway/Funil/Payments: 9.607 aprovados, 1.168 opcionais pulados, 528.877 assertivas em 900 arquivos, sem falhas.
- Typechecks completos de Core, Payments, Gateway e Admin passaram. Build local de Admin passou, com ambiente de teste explícito sem credenciais de serviço real; nenhum ignoreBuildErrors ou afrouxamento de validação.
- Biome: 26 arquivos de código limpos. SQL/schema gerados pelo comando oficial do dono; não houve edição manual de DDL gerado ou snapshot.

Uma execução de SQL paralela aos builds teve dois timeouts de preparação em testes anteriores. Os mesmos arquivos passaram sem alteração de código/limite: 32 aprovados e 155 assertivas. A execução serial ainda teve um timeout de preparação em outro teste anterior. A rodada completa instrumentada passou: **260 aprovados, cinco opcionais pulados e 1.265 assertivas em 21 arquivos**, em 49,93s. A amostragem observou `DataFileImmediateSync` durante TRUNCATE sem bloqueadores e o PgSleep esperado por teste anterior. Não se reproduziu falha funcional nem se aumentou limite, desativou fsync ou alterou o harness para obter verde. Isso evidencia variação de I/O no banco descartável, sem comprovar a causa de cada timeout anterior; manter a nota para qualificação de infraestrutura. Logs `.cache/mp13-provider-operations-*.log`, incluindo `db-diagnostic` e `all-db-serial`.

## Limites para o restante da etapa financeira

Este checkpoint é o diagnóstico; não encerra o ciclo financeiro completo. Homologação do formato pago de boleto/Bolix na fonte, tratamento de estorno externo e consumidor integrado de direitos continuam pendentes. A migration 0039 deve preceder o binário; implantação integral também depende das guardas e auditoria de identidade externa registradas nos recibos anteriores. O lote privado não pode ser promovido isoladamente.
