# Fixture de negativas das conversas parentais

O CI geral `47303062395`, no SHA `5a5a3212c`, falhou esperando a mensagem de falta de permissão para Teo. O componente lê conversas e pedidos guardados em paralelo. A fixture recusava conversas com 404, mas não tratava os pedidos de Teo: eles caíam no 503 genérico. Quando esse erro chegava primeiro, a UI mostrava indisponibilidade, e o teste esperava a negativa da outra resposta.

A fixture agora recusa ambos os recursos do perfil não autorizado com o mesmo 404. A tela e sua regra de autorização não foram alteradas. O transporte continua controlado, sem equivaler a um aceite de Auth ou SQL.

Verificação final local: `node packages/community-kids/tests/help-routing-browser.mjs`, processo terminado com código 0. Componentes, fontes e CSS reais no Chromium; os percursos da criança e do responsável passaram nas cinco larguras previstas, incluindo negativa, pedidos guardados, relato protegido e cancelamento. A execução ocorreu sozinha, com mais de 4 GiB livres. Nenhum dado foi criado na plataforma.
