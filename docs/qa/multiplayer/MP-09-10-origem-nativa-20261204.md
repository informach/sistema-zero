# Origem nativa de autoria: revisão de integração

Lote local sobre `34eb7d579`, anterior ao ledger nativo. Não é o aceite integral das MP-09/10 ou MP-30–38 e não contém deploy, DDL ou alteração de banco compartilhado.

## Implementação conferida

O Hub consulta a proveniência e as duas linhas de `learning_publication_subjects` numa transação repeatable read somente de leitura. Reserva e thread precisam concordar no sujeito, geração e curso; o aceite da thread não pode anteceder o da reserva. Ausência das linhas não classifica legado. A rota privada exige HMAC do caminho e corpo e não foi acrescentada ao Gateway público.

Members confere a origem nativa, a revisão exata do runtime e os fatos atuais do lifecycle canônico do Auth. Não usa a verificação antiga de propriedade pelo responsável. Mantém o owner do artefato original, inclusive quando a pessoa que publica é outro responsável. O recibo inclui a geração da identidade no conteúdo do hash, inclusive para adulto. Estrutura e integridade não concedem licença, guarda ou hospedagem.

O transporte comum conserva o endpoint e o corpo históricos e passa a recusar resposta de outra publicação ou audiência. A chamada nativa tem caminho próprio, respostas limitadas a 4096 bytes, sem redirecionamento, cookie ou Authorization do navegador.

## Provas executadas

- Core, contratos de origem e binding v2: 21 testes, 103 asserções, nenhuma falha.
- Members, verificador e gateway: 14 testes, 62 asserções, nenhuma falha.
- Fonte SQL real do Hub: 1 teste, 17 asserções, nenhuma falha. Cobre legado não resolvido, ambas as linhas, divergência, adulto, HMAC real e pedido sem assinatura recusado com 401.
- Integração com Hub e Auth reais, Members migrado e Worker/R2 real: 1 teste, 10 asserções, nenhuma falha. Mantém autoria após suspender o criador original; recusa perfil arquivado e alteração de um microssegundo da geração; não cria entitlement.

Os dois testes SQL usam o runner de banco descartável próprio e descartam suas conexões e bancos. O grant de publicação da fixture do Hub é declarado, não uma prova de consentimento parental ou cobertura paga. A mensagem `publication_consent_disabled` desse rig não qualifica consentimento; o teste confere a origem já registrada e suas consultas factuais.

## Revisão e pendências

Na revisão foi incluída a geração no hash para não deixar a conta adulta depender de um dado externo ao recibo. Foram acrescentadas negativas para janela expirada após await, relógio retrocedendo, fontes indisponíveis e aceite futuro. A primeira rodada de tipos achou um literal alargado numa expectativa do teste; a expectativa passou a usar o contrato canônico.

Tipos completos do Core aprovados e nove conferências de arquivos gerados aprovadas sem regeneração. Tipos globais dos consumidores e regressões completas ainda precisam do runner remoto. O lote seguinte é a [persistência transacional](../../superpowers/plans/2026-12-04-multiplayer-ledger-nativo.md), antes de ativar qualquer writer operacional v2. Estúdio livre e oficina ainda não gravam origem no Hub e permanecem não resolvidos por esta fonte.
