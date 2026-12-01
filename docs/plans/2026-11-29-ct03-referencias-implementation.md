# CT03 — referências imutáveis na autoria, entrega e retomada

**Concluído em produção — 30/11/2026.** Este subplano integra a PR307/main `d726d4cd4b6d3e379eab9fb0557f6d479922dfb7`, com árvore da candidata51b qualificada em [11/11 grupos dirigidos](https://github.com/informach/sistema-zero/actions/runs/46499237520), [13/13 oficiais](https://github.com/informach/sistema-zero/actions/runs/46499252151), configuração e equivalência. As três ondas canônicas concluíram, os seis serviços novos estão saudáveis e os seis predecessores foram retirados. O escritor novo é o único ativo; leitores e recuperação históricos permanecem. [Recibo de fechamento](../qa/levantamento-tecnico-2026-11-30/fechamento-codigo-producao.json).

Os relatos intermediários abaixo são históricos da implementação; expressões como WIP, pendente ou sem implantação descrevem a rodada datada, não uma pendência atual deste subplano. Conteúdo de aulas continua na LG03 e Arquipélago/LG10 por último.

Continuação do desenho CT03 e do host completo. Contrato, leitura privada e retenção SQL implementados e qualificados em 43890a3ba / 46337450756; serviço, bordas e consumidores ainda em implementação. Nada desta etapa foi ativado. Toda instalação, teste, tipo, compilação e prova em navegador roda no GitHub. Preservar as campanhas e as abas originais.

## Contrato e mecanismo existente

A rota de entrega continua com pedidos pequenos. O documento inteiro usa o envelope pinta-lesson, os codecs nativos e o teto existente de 32 MiB mais o cabeçalho limitado. Não transportar os pixels no JSONB nem aumentar o limite de 2 MiB do HTTP.

GalleryDeliveryService já tem reserva de geração, cópia, reautorização e retenção transacional. A tabela gallery_copy_attempts guarda um snapshot JSONB tipado, sem restrição SQL de formato; o worker de limpeza usa requestId e generation no prefixo. Generalizar esse contrato para cópias duráveis de aula, com uma união fechada de snapshot de galeria e de documento Pinta. A atividade de desenho continua sendo um bloco de desenho: não preencher gallery nem fingir uma seleção da galeria pessoal.

O snapshot pequeno contém requestId, copyGeneration, revisão de conteúdo do bloco e a referência da criação lesson-pinta (bloco, revisão, capacidade e chave da cópia privada). Esses campos são construídos pelo servidor. O commit lê a cópia real, confere raiz, tipo, tamanho e dependências e calcula sua impressão; não aceita esses metadados como prova enviada pelo cliente. A geração aceita permanece imutável e não recebe outra cópia após o commit. O cliente fornece somente IDs/revisões do pedido e o recado. A criação origem deve pertencer à mesma conta, perfil, público e bloco, estar confirmada e corresponder à revisão escolhida.

## 1. Validar a cópia real

- [x] Criar o contrato puro em core/learning e suas provas de JSON pequeno, versão futura, IDs/revisões inválidos e chaves fora do prefixo.
- [x] Criar o leitor de documento Pinta no Members usando a política já existente em StudioGallerySourceService: origem configurada, URL privada assinada pelo BFF, caminho exato autorizado pelo plano, sem redirecionamento, orçamento de bytes comprimidos e descomprimidos e cancelamento.
- [x] Validar os bytes da cópia pelo readPintaLessonDocument e calcular a impressão do conteúdo completo. Um formatVersion declarado no índice não substitui essa leitura.
- [x] Provar cópia trocada, hash incompatível, arquivo cortado, dependência ausente, gzip excessivo, URL externa e prazo vencido. As provas de rede usam servidor descartável no GitHub.

## 2. Reservar, copiar e confirmar sem perder a geração

- [x] Generalizar o tipo de snapshot do GalleryCopyRepository e da coluna TypeScript, preservando lock de dono, limite de pendentes, TTL, lease e prefixo do worker.
- [x] Acrescentar o serviço de documento da aula: autorizar curso/aula/bloco/progresso/contentRevision; ler a criação lesson-pinta da revisão exata; construir destino exclusivo da geração; registrar antes da cópia.
- [x] Acrescentar a rota BFF de pedido pequeno. Conferir sessão ativa, perfil e impersonação; copiar apenas origem/destino recebidos do serviço; mandar a referência assinada ao endpoint interno de commit.
- [x] No commit, revalidar geração, dono, revisão da origem e conteúdo do bloco antes e depois da leitura. A operação pública de submit não aceita uma referência construída pelo cliente.
- [x] Estender SubmitStudioProjectService com a opção interna específica do documento, preservando acesso, gates, crédito, conversa, mensagem e limites. Persistir somente o snapshot pequeno validado.
- [x] Estender a transação do repositório para reter a geração exata junto de submission/evidence, com idempotência por pedido e recusa de geração concorrente/retirada. Falha de resposta não apaga nem repete cegamente a cópia.
- [x] Provar dois commits concorrentes, reenvio idempotente, revisão do bloco trocada, origem avançada, cancelamento durante cópia, perda da resposta e corrida com limpeza, em Postgres descartável no GitHub.

## 3. Autoria e leitores

- [x] A autoria copia o documento inicial para uma referência imutável antes de publicar o bloco. A edição continua no EditorScreen/PintaLesson comum; o modelo não depende da criação pessoal do professor permanecer na conta.
- [x] CanonicalizeBlockContent e os DTOs aceitam a referência inicial validada, mantendo a leitura do initialAsset histórico e sem aceitar chaves de armazenamento arbitrárias.
- [x] Completar os leitores do player, restauração/cadeia, professor, ficha/evidências, maestria e ao vivo. As rotas de leitura partem do bloco/entrega já autorizados; nunca da criação mais recente da galeria.
- [x] Provar que alterar/excluir o rascunho pessoal depois do envio não muda a entrega, que outra conta/perfil/público não lê os bytes e que a aula antiga continua abrindo.

## 4. Rascunho completo e ativação

- [x] Migrar o produtor lesson-pinta para a captura de raiz e dependências; encaminhar o JSON canônico sem nova serialização. Usar a impressão completa já implementada e a versão da conta repassada pelo transporte.
- [x] Concluir a cópia de recuperação e a troca do documento inteiro, com base observada e preservação durável das duas edições antes de trocar a raiz. Edição feita durante gravação falha permanece viva; nenhum sucesso pode se referir a outra raiz.
- [x] Leitor A admite capacidade 8 apenas no canal lesson-pinta, com todos os consumidores prontos; o global legado continua 6. Escritor B só entra depois da publicação e aceite do leitor compatível de rollback.
- [x] Na promoção B, usar um único escritor do bloco e retirar a escrita histórica do caminho ativo. Conservar somente os leitores necessários aos registros antigos.
- [x] Provar criação, salvamento, reabertura em outro contexto, edição, entrega imutável e retomada no navegador do GitHub, incluindo falha e duas abas. Publicar pelo controlador canônico e conferir produção sem render pesado local.

CT03 só encerra com esse percurso completo em produção. A existência do codec, do editor ou do transporte isoladamente não equivale à entrega.

Serviço e bordas implementados em 772d3432b / 46340549852: 8 casos de entrega e 72 de BFF/configuração/HMAC passaram, além dos 11 SQL. Formatação indicada pelo runner foi aplicada; há erro de tipos no Members a inspecionar quando seu recibo estiver disponível. A interface ainda não usa o novo envio. Não marcar esta etapa como concluída nem ativada.

Diagnóstico final de 46340549852: Pinta/Member Shell/Kids/Admin passaram nos tipos. O único erro Members foi na função de teste setBytes, não usada, que atribuía Buffer<ArrayBufferLike> a NonSharedBuffer; a função foi removida. Nova qualificação necessária após integrar o produtor completo e a leitura assinada de entrega/cadeia.
