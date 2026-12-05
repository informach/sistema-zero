# Demonstrações privadas dos adultos

A demonstração é uma obra privada do próprio adulto. A autorização atual sobre
a criança é conferida em cada ação; o beneficiário da biblioteca e o dono da obra
são sujeitos distintos. Não há publicação, XP ou progresso infantil pelo adulto.

## Acesso e continuidade

Um novo início precisa de cobertura factual da biblioteca e recibo atômico na
mesma transação. Reabrir conserva a encarnação da obra. Outra criança pode ser
associada agora, com guarda e cobertura atuais, sem origem retroativa. Compras
e renovações posteriores do mesmo perfil/biblioteca já admitido também contam.

O último fim comercial aplicável define 30 dias para editar/executar e 90 para
consultar/exportar. Outra fonte ativa preserva a obra. Revogação de segurança
não cria graça; a remoção da conta fecha o namespace antes da limpeza. Origem
antiga não comprovada fica em análise, com metadados, sem fabricar direitos.

No Família, Meus experimentos fica na página de bibliotecas, fora do catálogo
licenciado para novos inícios. A lista é privada, paginada e não concede acesso
ao conteúdo. Abrir requalifica a obra. A exportação relê o arquivo salvo e usa
o formato nativo do Estúdio; um ACK antigo não confirma outro projeto.

## Armazenamento e exclusão

Members registra cada permissão antes de o BFF emitir o PUT. A chave inclui uma
encarnação nova do servidor. Apenas o BFF tem credenciais R2. A fila privada
registra inclusive envios ainda não confirmados; não é a fila pública UGC.

O worker substitui o conteúdo por tombstone mínimo na mesma chave, por CAS.
Assim, um PUT atrasado não recria um projeto depois da exclusão. A confirmação
exige owner, operação, manifesto, permissão, tentativa e hash/ETag exatos. Lease
vencido nunca produz ACK válido. Falha mantém pendência durável para repetição.

A remoção V2 só libera recibo Members V5 após todas as confirmações privadas.
Auth conserva seus dois pares (Members/Hub), sem terceiro orquestrador. O fluxo
legado mantém seu preparo e retry original; não reinicia o prazo a cada falha.
A limpeza inclui registros de aviso com nome/email e derivados de continuidade
da demo. Compras e registros das crianças, inclusive UUID igual, são preservados.

## Retenção e aviso

A política versionada prepara aviso aos 11 meses do último fim. A limpeza só
pode ocorrer após o maior entre 12 meses calendário e 30 dias da entrega real
do aviso. QUEUED/SENT não são entrega. ACK perdido é recuperado pelo intent de
Messaging, sem novo envio. Atraso de entrega adia a limpeza, sem estender 30/90.

O destinatário é o próprio adulto, conferido no Auth. Um intent já aceito não é
redirecionado se o email mudar. Uma mensagem já aceita pode permanecer na fila
existente; supressão/exclusão de Messaging continua seguindo sua operação própria.

## Implantação coordenada

1. Qualificar o CI completo da composição e os testes SQL nativos. As migrations
   oficiais são Members 0256_naive_hellion e 0257_acoustic_storm; não alterar a 0255.
2. Implantar Auth, Members, Gateway, Messaging, Família e Kids, verificar SHA,
   migrations e retirada das instâncias anteriores. Manter vendas fechadas.
3. Confirmar a origem vazia. Antes da primeira implantação dessas demos, a
   staging 61c não possuía suas tabelas; a evidência está na revisão de 05/12.
4. Executar em Members o script initialize-activity-demo-private.ts com os
   argumentos de projeto, ambiente/id, serviço/deployment/SHA de Members,
   serviço/deployment/SHA do Família, old-demo-writers=verified-stopped e hash
   da evidência. A comparação com o runtime ocorre ANTES da conexão SQL; o
   script recusa origem não vazia. Nunca chamar esse inicializador pelo usuário.
5. Preparar somente o template activity-demo-retention em Messaging pelo script
   seed-activity-demo-retention.ts --environment staging (prévia) e --apply.
   O script preserva desativação existente e não envia mensagens.
6. Conferir o cron Cloudflare existente */5 e a execução do endpoint Kids
   /api/internal/creation-cleanups. Confirmar a fila privada separadamente da UGC.
   Não disparar o Worker com os dois destinos para testar apenas staging.
7. Registrar provas reais, estados e limites no relatório da revisão. Não
   confundir o CAS real isolado com uma prova Auth/BFF/Members/R2 completa.

## Provas

A revisão de 05/12 registra regressões PostgreSQL em GUIDs descartáveis, provas
de prazo/guarda/concorrência e testes de interface com dublês explícitos. O CAS
foi verificado no bucket privado real da staging e seu objeto sintético foi
removido. A abertura comercial exige os demais aceites da proposta, incluindo
conteúdo, responsáveis de operação e experiência em tablet físico.

O Members não declara APP_ENV no contrato de configuração. O corte usa os
identificadores reais de projeto/ambiente/serviço/deployment/SHA do Railway,
sem criar uma variável paralela para imitar essa identidade.
