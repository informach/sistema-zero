# MP-13: recibo e cabeça financeira em Members

Data: 30/11/2026. Estado: **checkpoint local; MP-13 permanece aberto**. Nenhum push, deploy ou dado de produção.

## Implementação

Members mantém uma cabeça por fonte financeira real, mesmo quando ela não concede nenhum acesso. A identidade inclui o comprador confirmado pelo Auth, o consumidor financeiro autenticado, o contrato comercial e a versão/hash do snapshot de Payments. A fonte não pode mudar de proprietário nem retroceder de versão. O horário de observação não compõe o hash de negócio: uma leitura nova dos mesmos fatos pode renovar a prova sem criar outra versão ou outro recibo.

`DrizzleFinancialSourceUnitOfWork` adquire os locks da conta, da fonte e do contrato. Confere novamente a prova depois dos locks e depois da aplicação local. Uma prova com quinze segundos de idade é recusada. O callback usa somente repositórios da transação; a concessão preparada também precisa corresponder à fonte financeira desse escopo. Contrato, itens, recibo e cabeça são revertidos juntos se a aplicação falhar.

Eventos antigos recebem resultado obsoleto sem executar o callback. O primeiro resultado confirmado do recibo é histórico e não é reescrito. A exclusão da conta é terminal, mantém a propriedade e registra o evento sem conceder acesso. A revisão encontrou e corrigiu uma lacuna: esse caminho também precisa consultar o proprietário de um contrato anterior, mesmo quando ainda não existe cabeça financeira em Members.

## Migrações

- `0186_financial_entitlement_source_heads`: tabela e índice gerados pelo Drizzle.
- `0187_financial_source_receipt_guards`: migração customizada gerada pelo comando oficial. Protege propriedade, versão, snapshot aceito, tombstone e recibos. Uma constraint adiada exige que a cabeça termine a transação com o recibo concluído e correspondente.
- Nenhuma migração anterior ou snapshot gerado foi editado manualmente. O ensaio aplica as 188 migrações reais de Members, incluindo os commits históricos necessários para enums.
- Não há backfill. Os guards de recibo atingem somente `payments.entitlement-source`; outras origens da inbox preservam seu contrato. A implantação exige o consumidor completo e os writers compatíveis, ainda pendentes. Em caso de problema, manter o fluxo desabilitado e corrigir adiante; apagar cabeças ou recibos perderia a proteção contra reordenação.

## Evidência

- PostgreSQL descartável real: **27 testes passaram, zero falhas**, 171 asserções, quatro arquivos. O conjunto inclui os testes anteriores de compra/webhook e 14 cenários da inbox financeira. Payments produz os snapshots a partir dos seus repositórios reais no mesmo banco isolado, sem chamada a provedor.
- Duas conexões Members concorrentes não duplicam a concessão. Uma conexão segurando o lock da conta e um relógio controlado confirmam a recusa da prova vencida durante a espera.
- Falha após a concessão, prova vencida durante o callback e recibo pendente/incompatível causam rollback completo. O dinheiro já registrado em Payments permanece inalterado.
- Estorno seguido de notícia paga antiga não executa novamente a concessão. Cabeça sem capturas, nova observação da mesma versão, origem diferente, dados adulterados e mutação do objeto inicial estão cobertos.
- SQL direto não pode trocar proprietário, retroceder versão/observação da mesma versão, alterar snapshot/recibo, relabelar origem ou excluir o histórico financeiro. A conferência negativa adicional do proprietário foi reproduzida antes da correção.
- Regressão Members: **2.796 passaram, 834 pulados e zero falhas**, 21.115 asserções, 421 arquivos. Gates pulados não foram contados como testes de banco executados.
- A geração oficial não produziu diferenças e preservou hashes, journals e snapshots em Multiplayer, Members, Hub, Funil e Payments.
- Typecheck completo de Members aprovado com o orçamento existente de 8 GiB. Biome conferiu os 11 arquivos próprios de código/teste sem alterações; `git diff --check` limpo.

Recibos locais: `.cache/mp13-member-source-*.log`. Os dados e os relógios dos ensaios são controlados.

## Limites e sequência

Este componente armazena e protege a aplicação financeira; ele ainda não interpreta todas as capturas nem decide quais acessos conceder ou revogar. O callback de estorno do teste é controlado, não o normalizador definitivo. A atualização da projeção, rightsEpoch e outbox de hospedagem ainda precisa ser composta no mesmo escopo. A tabela isolada não impede todos os writers antigos de conceder acesso.

Continuam obrigatórios o normalizador completo, as fontes manual e institucional independentes, a precedência da revogação administrativa, a proteção dos caminhos antigos e síncronos e a leitura financeira fresca na autorização. O Funil mantém a resposta 503 para o novo evento até a integração real estar pronta. Nenhuma rota ou recurso Multiplayer foi habilitado por este checkpoint.
