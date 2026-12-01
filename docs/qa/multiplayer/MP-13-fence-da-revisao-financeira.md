# MP-13: fence SQL da revisão financeira

01/12/2026. Parte SQL do checkpoint 3, ainda sem integração automática dos handlers. Lote privado; não publicar isoladamente. Nenhuma operação financeira real ou alteração de cliente.

Migration customizada `0041_provider_financial_review_guards` criada pelo gerador oficial. Não altera dados, snapshots anteriores ou migrations aplicadas. Acrescenta validação do JSON canônico e da identidade original, histórico de ocorrências que só cresce e resolução terminal. Uma ocorrência nova deve começar aberta e pertencer a uma fonte já persistida. Apagar o campo, mudar dono/principal/método/ID, substituir ocorrência ou reabrir resolução concluída é recusado.

Pagamento confirmado em uma resolução precisa corresponder à data paga registrada. Resolução integral exige REFUNDED e o mesmo instante de estorno efetivamente registrado. Nada disso cria a prova externa: o chamador autenticado ainda precisa obtê-la e a integração permanece pendente.

Os checks diferidos conferem a cabeça atual no commit. Toda captura com revisão persistida precisa constar com o mesmo registro; toda revisão publicada precisa pertencer à captura real. Um writer anterior que conserva metadata, mas publica um snapshot PAID omitindo o campo, reverte snapshot, cabeça e ponteiro juntos. Um writer anterior que muda diretamente PENDING em revisão para PAID sem atualizar o diário também é bloqueado.

## Revisão e provas

Duas regressões falharam antes do guard: apagar a metadata era aceito e o protocolo do diário anterior publicava uma cabeça sem a revisão. Com o guard, ambas são recusadas. A simulação do writer anterior usa SQL/transação reais, hashes corretos e o protocolo antigo, sem monkey patch ou método produtivo criado para teste.

A primeira suíte completa encontrou uma interferência: evento diferido era enfileirado até para pagamentos sem a chave, impedindo o DDL de uma simulação de migração legada com erro 55006, antes do 23505 esperado. A correção foi restringir o enfileiramento do guard de Payment com `WHEN (NEW.metadata ? 'providerFinancialReview')`. Não desativamos guard, não afrouxamos o teste e não ignoramos o erro. O guard de snapshots continua cobrindo também a omissão feita por código antigo. O teste legado voltou a verificar a recusa real de duplicatas.

SQL completo em PostgreSQL descartável: **277 passaram, cinco pulados, zero falhas**, 1.393 asserções em 21 arquivos, 45,47 segundos. Cinco casos comerciais exigem outro opt-in e continuam fora da homologação. O corpus inclui JSON malformado, propriedade extra, identidade estrangeira, cronologia e comparação com o contrato canônico do Core. Tipos completos de Payments passaram; formatação e whitespace limpos. Geração posterior conferida sem diferenças de schema.

Recibos: `.cache/mp13-capture-review-fence-{red,green,all-db,types}.log`. A execução direcionada anterior à última ampliação passou com vinte casos; a execução completa acima inclui o corpus adicional e é a prova final deste checkpoint SQL.

## Implantação futura

Na revisão da integração, uma regressão adicional comprovou que o diário podia publicar a advertência sem avançar a versão CAS do pagamento. Isso permitiria que uma leitura positiva antiga parecesse atual. O guard agora exige `OLD.version + 1` quando o registro da revisão muda; agendamento/telemetria sem mudança da revisão permanece independente. O teste falhou antes da correção e passou depois, com rollback de metadata/head/outbox. Suíte SQL completa final desta extensão: **278 passaram, cinco pulados, zero falhas**, 1.396 asserções em 21 arquivos; tipos completos de Payments passaram. Recibos adicionais: `.cache/mp13-capture-review-version-{red,all-db,types}.log`. A 0041 continua privada e não foi aplicada a staging/produção.

Auditar readonly colisões históricas da chave reservada antes de implantar. Não foi presumido que ela nunca foi usada, nem criada migration para apagar dado desconhecido. Aplicar 0041 antes de habilitar os produtores da revisão; drenar os binários antigos conforme o protocolo de criação financeira já documentado. O fence de SQL não impede um RPC que um binário antigo envie antes de tentar gravar.

Não reverter o guard enquanto houver revisão persistida ou writer incompatível. A retomada deve preservar auditoria, cabeças e outbox, com a mesma fonte canônica. Nenhuma variável nova surgiu. Handlers, normalização, prova de estorno externo, consumidor financeiro e revisão integrada de MP-13 continuam abertos.
