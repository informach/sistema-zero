# F62 — registro da exportação do Pinta no contexto atual

O lote0466ce2f87 trouxe o marcador de imagem baixada. O BFF usava a sessão do cookie
sem conferir a sessão que abriu o documento. Uma aba esquecida podia registrar o
marcador no perfil que entrou depois. O recibo também era correlacionado só pelo
itemId, aceitando outro formato. RED focal:3 aprovações e duas falhas, ambas200
onde se exigia409/502, sem executar download ou tocar dados de staging.

O BFF agora usa o leitor estrito comum da sessão de aprendizagem e exige o SID
original do documento. Suporte, adulto e outros contextos não viram criança. O
sessionFetch do cliente já envia esse SID; nenhuma credencial nova foi criada.
Recibo confere ferramenta/item/formato e data não futura. Cancelamento é acompanhado
na leitura da sessão, corpo, transporte e resposta, descartando o recibo atrasado.
O download permanece independente do registro: falhar ao avisar não o desfaz.

GREEN focal:6 testes/20 asserções, zero falhas, incluindo cancelamento antes da
sessão e durante a resposta. As fixtures foram tipadas e os casts removidos.
Biome/diff check passaram. Tipos remotos e composição ainda necessários.

RED Members real1f735d2157/48846305022/job150199684790:99 testes aprovados e uma
falha,502 asserções. O recibo apagava o marcador, mas o gravador direto o recriava
depois. Preparada a integração do produtor Auth existente antes da transação e dos
mesmos withLearningStorageRead/Write dos demais dados do aprendiz. Comando não recebe
ator do navegador: o contexto vem da sessão verificada e o UUID do perfil sai dele.
O relógio do repositório define o instante do registro. Fonte fora/recusada ou de
outro perfil não chama a persistência; consulta continua limitada e sem N+1.

A cerca do perfil antigo, sem linha canônica, também precisa ser terminal. Sua
leitura foi centralizada e conectada ao lock canônico e às leituras de armazenamento;
Pensa e desbloqueio do Estúdio reutilizam o mesmo helper com seus erros próprios.
O gravador não repete a consulta de ciclo já feita sob a trava canônica. A limpeza
explicitamente autorizada com allowDeleted mantém seu propósito, sem abrir gravação
nova. A prova SQL agora cobre os dois casos: registro anterior com linha canônica e
primeiro registro atrasado depois da exclusão de perfil sem linha canônica; também
exige recusa de leitura e nenhuma linha/âncora recriada.

Focais acumulados:41 testes/116 asserções em exportações/BFF/privacidade do Mural,
zero falhas. Biome/diff check passaram. GREEN SQL e tipos posteriores obrigatórios;
a preparação permanece privada. Conferir ainda os orçamentos e o commit dos helpers
compartilhados na revisão temporal geral; esta prova não conclui F08/F17.

Primeira execução da integração4e2a7bcd29/48848114407/job150205934951:99 casos
aprovados/uma falha. O caminho com registro anterior já apagou e recusou a gravação
e leitura atrasadas. O caminho sem registro parou antes das recusas porque a fixture
exigia0 numa contagem que o recibo esparso omite. Ajustada somente essa expectativa
para undefined; a contagem1 segue obrigatória quando houve registro, assim como
ausência de linha/âncora e as duas recusas. Novo GREEN necessário.

GREEN real1371c8ce8d/48848819667/job150208580912:100 testes/510 asserções,
zero falhas. Inclui os dois caminhos da exclusão e a ausência de recriação da
âncora do perfil antigo. Os81 focais/320 asserções também passaram. Tipos completos
e a bateria SQL ampla do código4e2a7bcd29 ainda estavam em execução na coleta;
não são alegados como concluídos. Nenhum deploy desta candidata ocorreu.
