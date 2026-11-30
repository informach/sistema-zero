# CT03 — fechamento da gravação da conta e do modelo inicial

Estado: implementação parcial em qualificação remota, sem ativação desta etapa. Não concluir CT03 com o leitor, codec, produtor ou cópia de entrega isolados. Toda carga pesada continua no GitHub.

## Lacuna conferida no código

O commit genérico de criações só lê e valida o manifesto quando isStudioFormat(tool). lesson-pinta passa pelo caminho antigo, com arquivo por revisão e PUT temporário; os campos verifiedFormatVersion/verifiedPartHashes do contrato antigo não são um atestado privado. Antes do escritor novo, conferir a reserva real, os bytes gzip, UTF8, documento inteiro e sua impressão, mantendo a origem temporária separada da cópia final que já não recebe PUT do navegador.

## Conta

Reutilizar a operação R2 condicional r2CreateObjectUgc, os codecs da oficina e o índice/reserva/commit existentes; não abrir outra fila causal da galeria pessoal. Uma chave final fixa e selada por revisão evita múltiplos objetos concorrentes para a mesma reserva. O BFF deve ler a cópia vencedora, validar documento/tamanho/impressão e conferir a intenção da reserva antes do commit interno autenticado. O commit público antigo não pode promover formato 8 sem essa confirmação. A conta precisa receber metadados que correspondam aos bytes efetivamente selados.

O Members deve revalidar curso, bloco, perfil, público e revisão da reserva, com idempotência e quota transacionais. Commit já aceito retorna o recibo/índice vencedor antes de exigir o temporário, que pode ter sido limpo. Falhas e resposta perdida não apagam uma cópia aceita. Limpeza definitiva precisa respeitar revisão corrente/pending e a exclusão da conta. Leitores A aceitam origem histórica e final; escritor B usa só a final. A entrega de aula deve exigir a revisão confirmada final e copiar os bytes dessa origem.

## Modelo inicial

O arquivo precisa ser independente da conta pessoal do professor. Preferir objeto privado imutável endereçado por hash em learning/pinta-models, usando o mesmo codec e criação condicional do R2. A referência pequena inclui os dados conferidos no servidor; o DTO/cliente não transforma uma alegação de hash, raiz ou tamanho em prova. O serviço de autoria autoriza o bloco/draft e valida os bytes antes de aceitar uma referência nova. A leitura parte do bloco ou evidência já autorizado, nunca de uma chave arbitrária do navegador.

Investigar os comandos de rascunho e o transporte de publicação existentes antes de fechar o contrato: o arquivo precisa acompanhar publicação entre ambientes, clones e leitura histórica sem depender do criador. O prefixo global por conteúdo permite compartilhar o mesmo objeto imutável entre cursos e públicos, com autorização pelo conteúdo que o referencia. Não usar criações pessoais como destino durável nem criar duplicações de cursos/conteúdo para testar.

## Integração e prova

Conectar produtor, marca confirmada, reabertura, conflito atômico, entrega e retomada ao host comum. Inspecionar todos os consumidores PintaAssetFromWire, inclusive professor/previous, evidências, maestria, vagas de arte e ao vivo. Documento grande deve continuar fora de HTTP/JSONB, com leitura privada direta e limite por codec. A fonte A precisa abrir a forma nova; a fonte B retira a escrita histórica do fluxo ativo e conserva somente leitores/guardas compatíveis.

Provar no GitHub: PUT falho, arquivo ausente/cortado/futuro, revisão/dono/público trocados, temporário alterado, dois seals/commits, retry após temporário removido, quota e limpeza, reabertura sem armazenamento local e duas abas. A gravação falha não autoriza subir o estado antigo nem remontar por cima de uma edição viva sem preservá-la.

Detalhes de implementação a conservar: validar o temporário contra tamanho e impressão da reserva antes de criar a cópia final condicional; se outro seal já venceu, ler e validar esse vencedor. Usar uma chave final única por revisão, distinta da chave PUT, para não criar variantes concorrentes não rastreadas. A prova privada do BFF deve ser conferida dentro da transação do commit contra a reserva e o dono; o caminho público sem prova não pode promover formato 8. Campos existentes de revisão/formato/storageRef/impressão podem bastar, sem nova tabela, desde que a chave final e a validação estejam fechadas.

Modelo inicial: o prefixo privado global por hash evita dependência da conta do professor e permite clones/cópias entre cursos sem duplicar o objeto. Autorização continua no bloco/curso/evidência que o referencia. Referência nova precisa ser validada no serviço de autoria antes da persistência; compartilhar uma referência imutável existente não equivale a publicar conteúdo. Publicação entre ambientes precisa incluir os objetos por hash.

Implementação inicial em 70e89bac4: contrato puro de bilhete e chave final por revisão; BFF sealPintaLessonDraft usa readVerifiedCreationGzip e r2CreateObjectUgc existentes, confere documento completo e intenção da reserva, e relê o vencedor de uma criação concorrente. Ainda não conectado à API nem ao commit do índice. Incluída contraprova SQL: o commit público não deve promover formato 8 sem a prova privada; espera-se falha nessa prova antes da correção do repositório. Não considerar esta etapa aprovada por existir um helper de selo.

Provas remotas em 46346425302: 16/16 casos de contrato/selo/gzip passaram. A contraprova no Postgres falhou como previsto: 11 anteriores passaram, e o commit público aceitou indevidamente formato 8 sem prova privada. Candidata seguinte fecha essa passagem sob o lock existente por meio de uma regra compartilhada SQL/fake; confere dono, conta, público, revisão, chave final e metadados exatos da reserva, conserva retry já aceito com outra reserva em voo e mantém a quota. A entrega passa a exigir a origem selada. Novas provas SQL de aceite, adulteração, retry e quota ainda precisam do GitHub. API privada e host não estão conectados.

A função global isContentFingerprint já admite v1/v2; o padrão v1 em dtos.ts pertence a outro contrato e não deve ser ampliado indiscriminadamente. O caminho real de reserva/commit ainda precisará de prova integrada após conectar a API privada.

Qualificação c62a17aad / 46347863156: Postgres 15/15 (92 asserções), entrega nativa/galeria 18/18; tipos ainda em execução e ajustes de formatação produzidos pelo GitHub parcialmente aplicados. Próxima candidata conecta PintaLessonDraftService às rotas e ao BFF: prepara a reserva com acesso fresco, sela os bytes pelo helper existente e confirma por HMAC restrito ao member-shell. Novo campo de negociação na reserva distingue o protocolo selado; sem essa confirmação o BFF não assina o PUT nativo. Upload do Pinta da aula aceita leitor 8 no seu escopo; a galeria livre conserva seu limite. Provas novas da API e BFF ainda pendentes. Host/escritor ativo continuam sem mudança.

Fechamento adicional da conta: o preparo/commit privado consultam a cerca de exclusão existente, e o commit SQL também a revalida sob a transação da revisão. Não criar uma fila causal paralela. Os objetos ficam sob o prefixo privado da conta, coberto pela exclusão atual; após resposta confirmada o BFF agenda somente o temporário e revisões anteriores estritamente do mesmo dono/bloco. Resultado incerto conserva os objetos. Conferir ainda a limpeza/purge integral e as falhas na prova remota.

Rodada da API e69dc38d6 / 46349797256: 8/12 casos novos passaram; recusa do consumidor usa 401 pelo contrato canônico, corrigida a expectativa 403. Três casos do BFF que dependem do selo simples falharam e estão em investigação, sem alterar a política do produto. SQL: 15/16 passaram; o caso de formato futuro estava esperando 9 sem reservar 9, corrigido o fixture mantendo a expectativa forte. Adicionada prova de estabilidade de metadados/impressão do documento simples. Os cinco typechecks passam para jobs paralelos separados no GitHub, sem retirar nenhum pacote ou caso funcional; a rodada nova precisa fechar todos.
