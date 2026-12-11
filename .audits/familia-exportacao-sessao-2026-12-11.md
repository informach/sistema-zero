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

F62 continua aberto no Members: o serviço/repositório novo recebem só profileId e
fazem upsert direto, sem resolver a identidade atual nem passar pelo ciclo canônico
de exclusão. Integrar o produtor Auth existente fora da transação e usar os mesmos
withLearningStorageRead/Write dos demais dados do aprendiz, sob o prazo original e
a trava/cerca local. Provar PostgreSQL real com perfil excluído e ausência de linha
recriada; não presumir que a conferência no BFF resolve esse efeito concorrente.
