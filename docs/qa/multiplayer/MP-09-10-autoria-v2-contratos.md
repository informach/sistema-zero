# MP-09/10: contratos de autoria nativa

Estado: lote local de contratos e compatibilidade revisado. MP-09/10 continuam abertas para integração familiar, e MP-30–38 permanecem sem aceite integral. Não houve deploy, alteração comercial ou acesso a banco compartilhado.

Base do lote: `bf03b101f`, na branch própria `feat/multiplayer-familia-integracao-20261203`. [Plano executado](../../superpowers/plans/2026-12-03-multiplayer-autoria-tipagem.md).

## Implementação

`PublicationBindingV2Schema` representa o autor pelo `LearningSubjectSchema` já existente. Adulto usa sua conta; criança usa seu perfil. Mesmo UUID em namespaces diferentes continua representando autores diferentes. Pagador, responsável atual e conta criadora não completam nem substituem o autor.

A evidência conserva a prova integral do Hub e a referência exata do artefato: publicação, revisão, ownerHash, sourceHash e artifactHash. O snapshot da reserva é outro hash, preservado separadamente. O recibo cruza essas referências com o vínculo; divergências de identidade, publicação, revisão, audiência, espaço e owner são recusadas.

A leitura íntegra captura o corpo antes de calcular SHA-256 e confere o digest do material canônico com domínio/versão próprios. A prova de r1 não depende de ler novamente a prova mutável de r2. O digest comprova integridade de conteúdo, sem funcionar como assinatura, credencial, prova de guarda, licença ou permissão atual.

O leitor compartilhado reconhece explicitamente o vínculo histórico e o v2. Não promove dados históricos ou transforma `institution` em Escola. O material de owner legado não mudou. O evento v1 da outbox de Members é validado pelo contrato compartilhado antes da escrita e conserva seu conteúdo canônico; a forma v2 está declarada para a expansão dos leitores. Nenhum escritor operacional passou a emitir v2.

## Verificação

- O arquivo novo reprovou antes da implementação por ausência do módulo. Depois: 14 testes novos aprovados; grupo de vínculos, proveniência e política temporal com 26 casos e 134 asserções, sem falhas.
- Core completo: 4.554 aprovados, zero falhas, 232.201 asserções em 317 arquivos. Tipos globais do Core: saída zero.
- Composição real de publicação, via guard oficial e PostgreSQL/Redis descartáveis: seis testes aprovados, zero pulados ou falhas, 21 asserções. Auth/Hub e o Worker de armazenamento da fixture foram exercitados. Recursos próprios encerrados.
- Refresh e autorização financeira de Members: cinco testes, 13 asserções, sem falhas.
- Oito conferências oficiais de arquivos gerados aprovadas, incluindo runtime 3D e perfil de validação. Nada a regenerar.
- Biome dos quatro arquivos TypeScript alterados e `git diff --check`: saída zero.

Os testes negativos cobrem autor divergente, mesmo UUID entre namespaces, versão futura, perfil adulto inventado, alteração do corpo/recibo, revisão trocada, hashes inválidos, campos de autoridade/dados privados, espaço institucional novo e mutação do input durante a leitura assíncrona. Os positivos incluem sujeito adulto, aula em espaço familiar e duas revisões conservadas independentemente.

## Revisão e limites

Revisão local do contrato, dos consumidores e do diff: sem supressões de tipos, casts para contornar validação, permissão inferida de audience/UUID, nova dependência ou recálculo do owner legado. A leitura v2 ainda não alimenta hospedagem, admissão ou publicação operacional.

O rig legado de Hub avisa que não contém a composição de consentimentos parentais. Seus seis casos provam compatibilidade, não o aceite de guarda e admissão no novo Família. A persistência nativa, os recibos duráveis, as cotas por sujeito, as fontes atuais e o corte dos consumidores continuam necessários antes de habilitar o escritor v2.

O CI global `47230019373` executa o SHA anterior `bf03b101f`; seus quatro grupos de tipos passaram e o restante seguia em andamento durante este lote. Esse resultado não é apresentado como aprovação global dos bytes novos.

Conferência posterior do próprio commit `68b2017df`: os quatro grupos do workflow `47233884723` passaram, incluindo os tipos globais de Members, Core e interfaces. O CI integral da composição continua sendo uma barreira separada.
