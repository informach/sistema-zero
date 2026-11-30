# CT03 — recuperação integral na mesma transação local

Continuação da raiz transacional e do produtor completo. Autorizada pelo fechamento técnico; sem processos pesados locais, sem ativação antes dos leitores e do fluxo completo.

## Problema

A outra versão histórica usa um segundo banco. Trocar o banco ativo e depois o backup exige compensação que também pode falhar. Escrever o backup antes também pode apagar a única versão anterior se a troca ativa falhar. Não confirmar uma troca apoiada em compensação best effort.

## Decisão de implementação

Usar uma única posição de recuperação de documento completo no mesmo banco e na mesma autoridade do bloco. A posição contém uma revisão própria e um Blob do envelope pinta-lesson já produzido pelo codec nativo; não há serializer de assets novo, outro gravador ou fila causal da oficina livre. O Blob continua no limite nativo existente. Os assets ativos permanecem no armazenamento físico/chunks atual. A gravação da raiz, das dependências e da posição de recuperação compartilha a transação IndexedDB existente.

A política visível permanece a de agora: documento ativo e uma outra versão. Uma troca bem-sucedida coloca o ativo anterior nessa posição e abre o escolhido. Uma falha conserva ambas as posições. Uma resolução que mantém o local pode guardar a cópia remota como outra versão, com confirmação própria; não precisa trocar o ativo. A posição futura/incompatível impede sobrescrita silenciosa.

## Contratos

- capture() continua devolvendo raiz, fechamento e base observada. Nenhuma raiz escolhida por data.
- captureRecovery() lê e valida o envelope completo da posição de recuperação e devolve base opaca da revisão; ausente devolve null, incompatível recusa sem apagar.
- replaceRemembering(json, activeBasis) valida a entrada e captura/confere o ativo pela base; codifica o ativo com o codec existente; confirma em uma transação entrada ativa e Blob anterior, com CAS da raiz/dependências e da revisão de recuperação observada antes da preparação.
- swapRecovery(activeBasis, recoveryBasis) usa o documento da posição observada e troca ativo/recuperação na mesma transação, com CAS das duas revisões.
- rememberRecovery(json, activeBasis) permite guardar a versão remota sem substituir o ativo; compara a base ativa e a revisão anterior de recuperação para não apagar uma troca concorrente.

As operações assíncronas de codec ficam fora da transação, com entrada destacada e base revalidada no commit. Quota, versão futura, arquivo cortado, dependência ausente, ativo alterado ou recuperação alterada recusam a operação inteira. Os avisos entre abas só ocorrem após commit. A captura do editor continua exigindo flush e a mesma raiz aberta.

## Migração e integração

O host migra o backup histórico somente depois de identificar a raiz legada de forma inequívoca e validar o documento inteiro. Não usar o timestamp das peças para escolher. O banco antigo só deixa de ser usado para escrita depois de confirmar a posição nova; conservar leitura até a migração estar completa. Não apagar registros antigos sem a confirmação da cópia. O caminho final usa só a posição nova para conflitos e trocas.

Conectar a porta ao produtor e ao host, removendo a compensação entre bancos. Pausar a interação durante a captura/troca; edições que não foram confirmadas precisam ser preservadas pelo handle antes de alterar a raiz. Gravação falha nunca pode transformar o rascunho antigo em confirmação da edição viva.

## Provas no GitHub

- Troca integral mantém raiz, peças, regras e projeção em ambas as posições, inclusive mesmos IDs com conteúdo diferente.
- Falha injetada em escrita de ativo, metadado ou Blob conserva as duas versões anteriores.
- Outra instância altera raiz, dependência ou posição de recuperação durante o codec: CAS recusa sem sobrescrever.
- Quota/Blob excessivo/versão futura/arquivo cortado/dependência ausente recusados por inteiro.
- Duas abas e reabertura com IndexedDB real em Chromium remoto, além das provas da autoridade.

Estado: porta implementada com Blob do envelope completo e troca na transação existente, ainda sem qualificação nem integração do host. Provas adicionadas para troca/reabertura, mesmos IDs, falhas de gravação, CAS em ativo/dependência/recuperação, versão futura/corte/tamanho e teto do escritor. A interface continua sem ativação.

Reconhecer conteúdo integralmente igual é um no-op: não troca a raiz, não substitui a outra versão e não invalida bases observadas. A prova verifica que uma seleção feita antes desse reconhecimento ainda pode ser trocada.

Primeira rodada 697ec64bf / 46343179317: 25 casos passaram e 11 provas novas pararam em comparação textual de JSON (ordem de kind/name), antes de concluir seus percursos. Os campos/arrays serão comparados integralmente como JSON; ordem de propriedades do objeto não é conteúdo autoral. O caso da dependência concorrente e o teto do escritor passaram. Formatação remota aplicada. Nova rodada integral obrigatória; ainda não há aceite da recuperação.

Rodada 295198b31 / 46343473799: os 36 casos de base e recuperação passaram, incluindo todos os 13 novos. Nenhum campo nem ordem de array foi omitido das comparações. O runner indicou apenas formatação na prova; patch aplicado. Pinta e Members passaram nos tipos; demais consumidores ainda em andamento. A integração visual do host e o navegador real continuam pendentes.

Fechamento da rodada 46343473799: 236 casos funcionais totais e os cinco typechecks (Pinta, Members, Member Shell, Kids, Admin) passaram. O workflow inteiro ficou em failure somente pela formatação da prova; não chamá-lo de verde. Patch exato aplicado antes da próxima fonte.
