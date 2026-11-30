# CT03 — modelo completo do professor

Execução no plano técnico já autorizado, em linha nesta sessão, sem delegação. Desenho de referência: [Pinta regional nas aulas](2026-11-29-ct03-pinta-aulas-design.md). Nenhuma aula real será criada ou publicada. Toda verificação pesada roda no workflow CT03 do GitHub.

Objetivo: a autoria captura o mesmo documento completo do aluno, guarda um modelo didático privado e imutável e reabre esse arquivo nas prévias, na aula e na edição. O modelo não pertence ao inventário pessoal da professora nem ao ciclo de exclusão de uma conta de aluno.

## Decisões e limites

Usar o bucket privado didático, com upload direto temporário e arquivo final endereçado pelo SHA-256 dos bytes gzip exatos. Corpo da aula continua pequeno. A referência inclui raiz, nome, tipo, tamanho, impressão nativa e chave privada derivada do hash; não inclui URL assinada. Raízes legadas continuam legíveis. O arquivo final usa criação condicional e valida o vencedor em concorrência.

A alternativa de guardar o modelo como criação pessoal seria mais curta, mas ligaria o material da aula à exclusão/retensão da conta e não acompanharia o transporte de cursos. A alternativa de embutir o documento no bloco ampliaria o JSONB/HTTP. A solução escolhida reutiliza o codec nativo, o leitor gzip limitado e as cópias privadas da publicação de cursos.

Autoria exige equipe ativa, conforme requireAdmin existente, que dá à equipe acesso aos cursos. Antes de vincular um modelo novo, Members deve conferir os bytes finais por uma URL privada temporária vinculada ao endpoint R2 configurado e à chave derivada do hash. Não confiar apenas nos metadados do browser, não aceitar arquivos de creations/ ou URL externa. O PATCH comum pode preservar uma referência já aceita; não pode inventar um modelo novo. Falha não muda o rascunho/CAS anterior.

## Etapa 1 — referência e selagem, sem ativação

Arquivos: core/src/learning/pinta-lesson-model.ts e teste; member-shell/src/server/pinta-lesson-file.ts; adaptar pinta-lesson-seal.ts para o mesmo leitor/selador; acrescentar pinta-lesson-model-seal.ts e provas no fixture de selagem existente.

- [x] Criar PintaLessonModelSchema estrito e derivar a chave admin/pinta-lesson-models/<sha>.pinta-lesson.gz.
- [x] Derivar temporário por userId/lessonId/requestId, todos UUID, sem caminho escolhido pelo cliente.
- [x] Extrair readVerifiedPintaLessonGzip e sealVerifiedPintaLessonFile do fluxo já qualificado. O selo da conta e o do modelo usam uma única implementação de gzip/UTF8/codec/raiz/impressão/criação condicional.
- [x] Provar no GitHub: documento regional completo, hash e raiz trocados, CRC/tamanho incorretos, retry sem temporário, duas confirmações e vencedor incompatível. Manter as provas do selo da conta verdes.
- [x] Confirmar os oito jobs e commit exato antes de ligar interfaces. Baseline bb873593f / 46365297476, oito jobs aprovados.

## Etapa 2 — arquivo privado e vínculo no rascunho

Arquivos: admin/server/r2.ts (portas privadas de leitura e criação condicional); Admin API da aula para preparar e confirmar o upload; Members aplicação/rota da autoria e contratos de draft; gateway.config.ts.

- [x] Preparar PUT temporário depois de reler a sessão da equipe e o rascunho autorizado; limitar 40 MiB comprimidos, 32 MiB + cabeçalho descomprimido e prazo de 50 s.
- [ ] Selar o arquivo completo; no Members, conferir novamente a localização R2 e os bytes antes de construir a referência canônica e aplicar expectedRevision/operationId ao mesmo serviço de rascunho.
- [ ] Recusar referência nova via PATCH comum. Preservar uma referência previamente aceita ao alterar controles. URLs assinadas nunca entram no conteúdo salvo.
- [ ] Provar fluxo HTTP e CAS: arquivo ausente, referência pessoal/externa, aluno, sessão inativa, revisão trocada durante a leitura, retry de confirmação e cancelamento. Não apagar um resultado de confirmação incerta.

## Etapa 3 — captura, leitores e transporte do curso

Arquivos: lesson-editor-client.tsx e registro de formulários existente; PintaEmbed; PintaPreview/autoria/aula ao vivo; PintaBlockView e rotas de leitura; course-transfer.ts/course-object-copy.ts/publication-media.ts.

- [ ] Capturar captureDocument do handle completo; manter a identidade da abertura/formulário durante upload. Fechar, trocar aba e salvar aguardam a mesma operação de captura; falha mantém a edição aberta e permite baixar o documento completo.
- [ ] O player pede o modelo pelo bloco/aula autorizados e abre o documento completo; não aceita chave ou proprietário via query. Prévias e aulas ao vivo usam esse leitor e preservam leitura histórica.
- [ ] Inventariar a referência privada como recurso de modelo. Copiar bytes imutáveis ao bucket do destino, conservando hash/raiz/impressão e chave canônica; conferir gzip/codec no destino antes de concluir a publicação. Clonar curso preserva o modelo didático completo.
- [ ] Provar autoria → modelo → aluno → edição → nuvem → entrega → revisão → retomada em Chromium remoto, além do fluxo HTTP/SQL.

A integração dos materiais JavaScript/Python é uma etapa própria ainda aberta. A leitura assinada das vagas não autoriza retirar os gates de motor: prepareRegionalPintaImport recusa projeto de aula e Python; os destinos precisam de admissão/runtime e provas antes dessa liberação. Não transformar uma miniatura regional em imagem plana do mundo.

Estado: etapa 1 qualificada; upload e vínculo com provas HTTP/SQL, leitores do aluno e produtor da autoria em qualificação. Autoria nova não ativada, sem publicação de conteúdo e sem novo segredo provisionado.

Implementação inicial da etapa 1 pronta para o workflow: contrato estrito, um único leitor/selador compartilhado, quatro provas do modelo no fixture regional existente e três provas puras. Ainda não qualificada. A próxima integração deve entrar pela mesma fila/CAS de rascunhos do editor: anexar o modelo altera somente initialAsset, sem regravar controles capturados antes de um upload demorado.

Primeira rodada bc8c13d5f / 46364076730: seis contratos de referência e 20 provas de selagem/gzip aprovados, incluindo o modelo regional e os leitores anteriores. Os cinco tipos passaram. Formatação exata do runner aplicada. A etapa seguinte extrai o leitor gzip canônico para core/http/gzip-file, mantendo os exports históricos no MemberShell, e acrescenta PintaLessonModelSourceService com quatro provas HTTP reais no fixture existente. Ainda não há rota de upload/vínculo, variável nova provisionada ou liberação de autoria.

Upload candidato: rota PUT/POST do Admin para preparar e confirmar arquivo privado, sessão estrita de mídia e releitura autorizada do rascunho; identidade/aula derivadas no servidor e controle JSON de 16 KiB. Porta R2 privada com chave final restrita e criação condicional. Cinco provas candidatas incluem upload HTTP real → selo → conferência pelo Members, recusa de acesso/campos forjados/corpo grande/troca de conta e cancelamento. Ainda sem vínculo ao rascunho e sem UI nova ativa.

Rodada b65f5f688 / 46365947792: quatro recusas do handler passaram; o percurso de sucesso expôs metadados da fixture tomados antes da admissão do codec (nome normalizado em sanitizeBase), levando ao 503 correto. Produtor da fixture alterado para usar file.document.root, com prova explícita de recusa do nome pré-admissão. Formatação do runner aplicada. A autoria deve sempre usar os metadados do documento admitido, como o produtor do rascunho já qualificado. Vínculo no rascunho segue pendente.

Rodada c8b5a8625 / 46366543541: seis percursos de upload, selagem e conferência HTTP passaram; os cinco tipos e as duas provas SQL passaram. Restava formatação, aplicada. Candidata seguinte acrescenta a operação pura pinta-model, que troca apenas initialAsset, validação de manifesto/identificação do tipo pela raiz e isolamento de duas operações de blocos distintos na fila real do Admin, com contraprova da fila anterior. Ainda não existe endpoint de vínculo, prova privada na transação nem integração dessa operação no editor; esses passos são obrigatórios antes da ativação.

Rodada b3d337933 / 46367420165: fila real 16/16, contraprova da fila anterior confirmada (uma operação em vez de duas), upload e demais percursos aprovados. A prova do manifesto usava defaultLessonSection sem completion, que é válida como rascunho mas recusada no formato de publicação. Fixture corrigida com completion explícita e controle legado no mesmo documento, mantendo as regras do produto. Formatação aplicada; os cinco tipos foram aprovados ao concluir a rodada.

Base b0530cf135a79a6785200651ae7f2adfa0e66084 / 46368219484: oito jobs aprovados. Upload privado, fila por bloco e contrato de manifesto qualificados juntos. Barreira transacional candidata: change/replace exigem prova interna para uma referência nova, preservam controles de um modelo aceito e recusam substituição parcial por uma página antiga. A prova SQL usa documento regional com peças/regras, servidor HTTP e leitor real antes do CAS; inclui recusa sem prova, replace, retry idempotente, controles, arquivo adulterado e preservação da revisão. Ainda não há endpoint de vínculo ou ativação da autoria nova.

Rodada 0d8881850 / 46369080584: todas as provas funcionais, as duas suítes Postgres e os cinco tipos passaram; somente a formatação reprovou e o patch exato foi aplicado. Próxima candidata integra a operação à rota de rascunho autenticada da equipe e compõe o leitor privado dedicado. O BFF relê sessão/acesso e assina novamente a chave canônica em cada envio/retry, sem persistir a URL. Seis provas HTTP cobrem vínculo real, controles, aluno/sessão inativa, origem/ref futura/arquivo adulterado, CAS durante a leitura e cancelamento. Configuração opcional adicionada ao schema; nenhum valor foi provisionado e a interface nova segue inativa.

Rodada 6835534bd / 46369822048: seis provas novas de vínculo HTTP e sete do upload/assinatura passaram; as duas suítes Postgres também. Os tipos Pinta, MemberShell e Kids passaram; Admin/Members apontaram narrowing do retorno integral do DTO e comparação tipada de fixture. Corrigidos preservando a validação estrita; patch de formatação aplicado. Candidata seguinte acrescenta leitor do modelo por bloco com acesso fresco, assinatura privada nas duas comunidades e abertura lazy no host. O mesmo pipeline do cliente passa a conferir bytes/SHA comprimidos, raiz e impressão do modelo. A prova do host real passa pelo modelo privado e comprova que a reabertura prioriza a conta sem baixá-lo de novo. Autoria, prévias, transferência de cursos e destinos JavaScript/Python ainda pendentes; não ativar o escritor antes desses consumidores.

Rodada 22e4d6182 / 46370981629: sete casos de autoria/leitura do aluno, três casos novos do leitor completo do cliente e três da assinatura do modelo aprovados; 32 casos de fonte/leitor e 86 de BFF/gateway aprovados, além das duas suítes SQL. As provas de nuvem/host não chegaram a executar porque a fixture sob scripts/qa importou um workspace não declarado no package raiz; o import foi corrigido para o caminho relativo já usado nessa fixture. Não houve falha de documento ou ajuste de regra. Formatação do runner aplicada. Tipos ainda devem ser lidos ao concluir.

O typecheck Members da rodada 22 apontou que Array.find não estreita sozinho a união de conteúdo. Acrescentada a checagem explícita kind=pinta antes de ler initialAsset. Produtor da autoria candidato, ainda não conectado à interface: captura/codec completos, gzip/SHA, PUT privado e confirmação pelo handler real, preservando requestId e bytes em confirmação incerta; capturas do mesmo formulário são serializadas. Provas candidatas incluem sucesso/deduplicação, retry após ACK perdido e troca de abertura antes do PUT.

Rodada 88c0ce9c5 / 46371748467: todos os percursos funcionais passaram, incluindo quatro de nuvem, o host real com modelo privado/entrega/reabertura sem contexto e dez do produtor/upload. As duas suítes Postgres e os cinco tipos passaram; restava somente formatação, aplicada. Candidata seguinte completa a leitura nas prévias do Admin e na aula ao vivo por uma rota que seleciona o bloco no documento autorizado de rascunho/publicado, sem chave livre. PintaEmbed aceita essa referência e usa o mesmo leitor integral; duas provas do embed real cobrem documento completo e ausência de arquivo sem criar desenho vazio. Escritor do professor ainda não conectado.

Rodada c4c27add0 / 46372509892: doze percursos de upload/assinatura/prévia e demais provas funcionais passaram; a prévia real não executou por usar testing-library no pacote Admin, que não declara essa dependência. A integração foi movida para scripts do Pinta, que já possui a biblioteca e o preload DOM usados no host real, sem nova dependência ou instalação local. Patch do formatter aplicado. Tipos ainda em conclusão.


## Detalhamento obrigatório — transferência do modelo entre ambientes

A cópia genérica de arquivos produz admin/course-publication/<versão>/file.gz. Isso não serve para o modelo: sua referência estrita exige admin/pinta-lesson-models/<sha>.pinta-lesson.gz. Não relaxar esse contrato nem mudar só a URI.

- Core/course/publication-transfer.ts: papel explícito pinta-model dentro da tarefa R2 privada, com PintaLessonModel estrito e validação cruzada de chave/hash/tamanho. Um executor antigo deve recusar a tarefa, sem convertê-la em arquivo genérico.
- Members/domain/course-publication/transfer.ts: inventariar as referências dos modelos nos documentos publicados e vincular todos os aliases ao mesmo modelo. Recusar metadados conflitantes para o mesmo hash e formatos futuros. A prova de transferência deve conservar a referência canônica inteira.
- Admin/server/course-transfer.ts: ramo específico para esse papel, mantendo os buckets derivados da configuração. Ler a origem sob o ETag preparado, validar gzip/codec/raiz/impressão/SHA e conferir o arquivo final no destino antes do aceite. O caminho canônico permanece igual nos buckets distintos.
- Admin/server/r2.ts: porta privada específica com criação condicional do destino, reaproveitando o leitor/selador completo existente. Destino preexistente só é reutilizado após conferir seu conteúdo integral; metadado course-source sozinho não prova um modelo. ACK incerto não autoriza apagar ou sobrescrever o arquivo.
- Admin/api/internal/course-publication/transfer: compor a porta específica no executor durável existente. Não criar protocolo, fila ou serviço de publicação paralelo.
- Provas GitHub: mesmo arquivo/duas preparações/retry sem duplicação, arquivo preexistente incompatível, origem alterada, modelo pessoal/futuro, raiz ou impressão falsa, curso clonado e staging→destino com a chave canônica. Preservar todas as provas da cópia de arquivos/animações/vídeos e do job durável. Sem publicar curso real durante a qualificação.

A ligação do escritor novo continua depois da disponibilidade dos leitores; nenhuma opção permanente entre escritor antigo e novo será mantida.


## Detalhamento obrigatório — único escritor da autoria

- lesson-editor-client.tsx: captureBlock deve preservar o initialAsset da fila atual ao salvar controles; retirar o getAsset/pintaAssetToWire desse escritor. Um bloco novo pode guardar initialAsset=null enquanto o modelo é preparado, mas o editor não pode fechar/publicar antes do vínculo completo.
- Captura do documento: usar captureDocument do handle da mesma abertura, com guarda de lessonId/blockId, objeto de abertura do formulário, identidade do editor e modo galeria. Um upload demorado só enfileira pinta-model, nunca reaplica controles antigos. Mudanças durante o upload exigem outra captura antes de fechar.
- Um produtor por abertura, serializado e com debounce, reaproveita PintaLessonModelUpload. Estado de erro mantém o editor aberto e oferece captureUnsavedDocument para baixar o envelope completo. Não substituir isso pelo exportador de um asset parcial.
- captureEditors: aguardar essa captura e o flush da mesma LessonDraftSession antes de fechar, trocar área, trocar o modo de envio, revisar/publicar ou iniciar uma reconciliação. A abertura aposentada não pode receber ACK, inserir outro comando ou limpar o trabalho da abertura atual.
- Modelos históricos continuam legíveis. Depois da implantação dos leitores e da troca do editor, concluir o bloqueio de escrita parcial pelas páginas antigas, inclusive entradas diretas de conteúdo; inventariar importação/clone/restauração para preservarem os históricos completos. Não criar escolha permanente entre os escritores.
- Provas GitHub: controles alterados enquanto o modelo sobe, duas aberturas/blocos, dependência alterada com raiz igual, fechamento durante captura, erro/ACK incerto/retry e recuperação por download completo. Exercitar o componente e a fila reais; não substituir o editor ou o serviço por uma cópia de suas regras.

Os quatro tipos fora do Admin passaram em c4; o Admin esgotou o heap de 6 GiB ao incluir a nova fixture, que importava o servidor HTTP completo do Members. A realocação dessa integração ao workflow do Pinta também retira esse grafo de teste do projeto de tipos do Admin. Manter o mesmo limite de memória e conferir o resultado na próxima rodada; não aumentar o heap como solução.

Rodada 256c247b4 / 46373454292: a prévia real do Admin passou nos dois casos, todas as demais provas funcionais e as duas suítes SQL passaram. Admin voltou a passar no mesmo limite de 6 GiB após isolar a fixture; Members, MemberShell, Pinta e Kids também passaram. Restava uma linha de formatter no arquivo realocado, aplicada. Captura por abertura/fila em preparação separada, ainda não conectada à interface nem qualificada.

Baseline final de leitores/prévias: 3920039b89bde1a37519db0b60e79cab6309e6f6 / 46374216543, oito jobs aprovados. Inclui modelo privado completo, produtor de upload, vínculo verificado, aluno, host integral, revisão/continuidade, Admin/prévia ao vivo, duas suítes Postgres e cinco tipos. Captura por abertura candidata agora usa a LessonDraftSession real e o mesmo uploader, guarda controles atuais, repete a captura se uma peça mudar durante o envio e aposenta callbacks/PUT de uma abertura antiga. Três provas de integração executam os handlers de upload e a rota Members reais; a verificação do embed também confere que uma captura estável não dispara outra alteração. A fixture de armazenamento é compartilhada; o teste de servidor completo fica em scripts/qa para não entrar no projeto de tipos dos apps. Sem conexão desse coordenador ao editor ou ativação da escrita nova.

Atenção ao corte de versão: a baseline 392 aprova player, revisão e prévias, mas o formulário principal lesson-editor-client ainda usa sanitizePintaAsset/getAsset. Portanto, ela não é ainda uma fonte completa de rollback da autoria após gravar modelos novos. Terminar a abertura/captura completa desse formulário e comprovar o percurso antes de definir a fonte compatível A e promover o escritor. Não ativar só o endpoint e não manter escolha permanente de escritor.

Rodada 3196ca1aa / 46375086072: três percursos completos do coordenador de captura, duas provas do embed real, todas as regressões, as duas suítes Postgres e os cinco tipos aprovados. Patch de formatação aplicado; notificações de estado iguais foram deduplicadas para não renderizar o formulário de novo a cada traço já marcado como pendente. Próximo passo: ligar esse coordenador ao formulário principal, convertendo sementes históricas/novas para initialDocument nativo, preservando o modelo na captura síncrona dos controles e aguardando o flush completo antes de sair. Sem ativação em produção.


Baseline dfb2127a478d60dfa35f4af85f97a2b68e0fdfde / 46375884164: oito jobs aprovados, incluindo a captura por abertura com fila e Members reais.

Ligação do formulário candidata: PintaLessonAuthoring substitui o getAsset/onChange parcial por documento nativo completo e upload selado; captureEditors aguarda o modelo e a fila antes de fechar ou mudar a área/modo. A troca para galeria retém o envelope completo. Novas telas e sementes históricas passam pelo mesmo editor nativo; não há escolha entre escritor antigo e novo.

Continuidade local faz parte dessa ligação. O EditorScreen já faz flush em pagehide/unmount, mas a autoria antiga injetava persistence=none. O novo formulário injeta a mesma autoridade IndexedDB integral, isolada por autor/aula/bloco, usada pelo Pinta. Assim, navegação interna antes do upload não descarta o desenho. Um documento local diferente do modelo exige escolha explícita; escolher o modelo preserva o local pelo replaceRemembering/CAS existente, com download da cópia anterior. Outra aba ou um formato futuro não podem ser sobrescritos por uma observação antiga. Não criar uma segunda serialização ou autoridade local.

A comparação para progresso não inclui nomes de assets. Portanto, ela não pode deduplicar o modelo do professor: a deduplicação agora compara o SHA do gzip inteiro, e a seleção local compara o documento nativo completo reencodificado pelo codec existente. Prova candidata cobre uma peça renomeada com impressão de progresso e raiz iguais. Mudar tipo/tamanho aguarda a gravação anterior e conserva uma cópia integral antes de trocar a tela.

Qualificação candidata: quatro percursos de captura/servidor, seis de armazenamento local e três do formulário real sob StrictMode, incluindo saída antes do debounce e durante upload. As integrações ficam nos scripts de QA/Pinta, fora do grafo de tipos dos aplicativos. Ainda não aprovadas. O inicializador de partes que cria um Pinta vazio ainda usa o seed histórico isolado: concluir seu inventário e o bloqueio de páginas antigas antes da retirada final de escrita parcial. Transferência do curso e destinos JavaScript/Python também seguem pendentes. Nenhuma implantação CT03 ou alteração de conteúdo real.

Candidata da ligação completa: cedf1eb22b5f7bb37641bbef46972d9187ddcc04 / 46383339240, enviada para qualificação remota. O ticket de upload também deve pertencer ao autor que abriu o formulário; trocar de conta antes do preparo recusa o PUT e mantém o desenho local. Ainda sem aprovação ou implantação.

Rodada cedf / 46383339240: captura/servidor, prévias, uploads e ambas as suítes SQL passaram; as novas provas de armazenamento e formulário pararam antes do editor porque faltou importar a fixture IndexedDB compartilhada no HappyDOM. Corrigida a preparação dessas provas, sem alterar a persistência do produto; patch exato de formatação aplicado. A revisão da publicação encontrou ainda o canonicalizador de blocos limitado ao seed histórico: adicionada prova real de validar/publicar o modelo no Postgres para reproduzir essa lacuna antes da correção. Tipos restantes ainda em execução.

Rodada 122108d74 / 46383905182: seis provas locais, três da interface real em StrictMode e quatro de captura/servidor aprovadas, junto das regressões funcionais. A prova nova de validar/publicar reproduziu no Postgres o erro “O desenho inicial do Pinta é inválido” (18 casos SQL passaram, um falhou nesse ponto). Correção candidata conserva a referência estrita do modelo no canonicalizador existente, sem baixar para seed parcial; referência futura/incompleta continua recusada. Os inicializadores novos ficam como rascunho incompleto até a captura integral, e o serializador auxiliar passa a receber a referência nativa. O inventário confirmou que não há rota HTTP de criação/edição direta de blocos no contentRoutes atual; BlockAdminService legado não está composto no servidor. Importação/clone/restauração e bloqueio de páginas antigas no comando de rascunho continuam a conferir antes do corte final. Sem ativação em produção.

Rodada 17703937d / 46384626655: a validação e publicação reais do modelo passaram no Postgres (19/19), incluindo referência e controles preservados; demais provas funcionais aprovadas. Restava formatação em quatro arquivos, aplicada do patch do runner. Cópia canônica entre buckets em implementação separada, ainda sem qualificação.

Cópia entre ambientes candidata: tarefa r2-copy com destinationKind=pinta-model, referência nativa estrita e chave/hash/visibilidade vinculados. O inventário contempla documento publicado e rascunho, deduplica aliases e recusa metadados conflitantes, formatos futuros e uso da chave didática como arquivo genérico. O executor existente seleciona apenas os buckets configurados, valida a origem sob ETag e os bytes completos no destino com o mesmo leitor gzip/codec/raiz/impressão/SHA do upload. A criação reutiliza o IfNoneMatch privado existente; um destino prévio ou ACK incerto só é aceito depois da prova integral. A operação verify apenas confere e nunca recria um destino ausente. Cinco provas de cópia e três de inventário/promoção foram adicionadas às regressões existentes para execução no GitHub; ainda não executadas. Não houve publicação de curso real, provisionamento ou implantação.

Rodada 0d5b75147 / 46385759207: 42/42 provas de transferência/promoção e regressões de mídia passaram, incluindo cinco de cópia privada e três de inventário do modelo. As duas suítes SQL e todas as demais provas funcionais passaram. O diagnóstico ampliado identificou os quatro erros de análise: as funções assíncronas de escolha local chamadas useLocal/useModel foram confundidas com hooks React. Renomeadas para continueLocal/selectModel, sem suprimir regra ou mudar o protocolo. Patch exato de formatação da cópia aplicado; cinco tipos ainda em acompanhamento. Sem implantação CT03.

Rodada 753631715 / 46386244210: job funcional/análise integral aprovado, ambas as suítes Postgres aprovadas, tipos Pinta e MemberShell aprovados. Members/Admin apontaram três acessos à união r2/vimeo sem estreitamento explícito; a fixture de promoção também omitia taskKey. Corrigidos o discriminante explícito e a identidade real da tarefa, sem asserção de tipo que esconda o campo. Kids ainda em execução nessa leitura. Plano dos destinos de arte detalhado em 2026-11-30-ct03-destinos-arte.md; nenhuma guarda regional/Python foi retirada.
