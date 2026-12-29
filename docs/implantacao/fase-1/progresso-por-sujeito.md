# Progresso por sujeito — P1-02 em implementação

LearningSectionProgressRepository exige LearningStorageContext em cada leitura e
escrita. Não recebe userId/accountId escolhidos pelo consumidor. O repositório
deriva as coordenadas físicas do sujeito e de sua proveniência Auth: criança usa
profileId e creatorAccountSnapshotId; adulto usa sua própria conta. A conta que
autoriza a sessão ou paga o plano não substitui esse snapshot.

## Namespace histórico

As chaves atuais de progresso/evidência não contêm subjectKind. Audience/learner
do catálogo são editáveis e, portanto, não provam o namespace de um fato antigo.
0188_dry_solo cria somente learning_lesson_subjects: PK(subjectId,lessonId), kind,
proveniência e createdAt. Não inventa outro UUID nem muda índices ou chaves das
tabelas ativas. A unicidade da coordenada impede reinterpretar o mesmo histórico
como outro sujeito quando os UUIDs adulto/criança coincidem.

O binding é imutável e nasce na mesma transação da primeira escrita qualificada.
GET não cria classificação. Leitura/escrita recusam namespace ou proveniência
divergentes. A classificação atual do curso continua sendo conferida para a
execução, mas não transfere o histórico depois de uma edição do catálogo. Uma
aula reclassificada não concede ao novo público o progresso do público anterior.

LessonId é snapshot sem FK: learning_attempts, lesson_evidence e
lesson_completions preservam histórico após excluir a aula. Uma FK com cascade
apagaria a classificação desses fatos; restrict mudaria a exclusão do catálogo.
O binding permanece enquanto houver histórico. O encerramento infantil usa sua
cerca terminal própria. A purga antiga continua recusando escopo infantil
canônico; para bindings novos apaga somente kind=adult_account e o accountId
exato, nunca OR pelo criador.

Antes de criar um binding, o helper verifica onze fontes: progresso de seção,
evidência, navegação, progresso de bloco, tentativas, conclusões, posição de vídeo,
quiz, entregas, cópias de galeria e vínculos de aula do Estúdio. Fato sem binding
produz LEARNING_SUBJECT_CLASSIFICATION_REQUIRED/409. Não adota legado pela conta,
pelo catálogo atual ou pela igualdade de UUIDs; não copia, apaga ou redefine
silenciosamente o progresso. O texto público orienta regularização sem expor
detalhes de infraestrutura.

## Transação e concorrência

withLearningStorageRead/Write preservam lifecycle e janela até o retorno/efeito
SQL final. Login do criador encerrado não encerra a criança; cerca infantil não
encerra o adulto de UUID igual. Nenhum HTTP acontece sob locks.

A escrita segue a ordem de publicação do conteúdo: locks do sujeito, linha do
curso SHARE, advisory da estrutura, linha da aula SHARE. Revalida courseId depois
das esperas e confere namespace, proveniência e revisão. Curso/aula ficam
estáveis durante o efeito. A janela vencida desfaz classificação infantil,
binding, evidência e conclusão juntos. O comando de gravação é capturado antes
do primeiro await.

section-progress-store contém somente primitivas SQL compartilhadas. Os dois
callers assumem explicitamente seus locks; não existe duplicação da regra de
milestones nem adapter que tente a persistência antiga depois de uma recusa.
LearningRepository legado conserva seu contrato neste bloco por delegar às
mesmas primitivas. Sua retirada depende da conversão completa dos consumidores.

## Verificações

SQL22/83 passou no banco local descartável com migrations reais. Inclui UUIDs
iguais, troca de autorizador sem trocar origem, cerca do login, encerramento da
criança, curso para pais, público incompatível, edição do catálogo, histórico
após excluir aula e recusa de fatos legados isolados. Provas usam fixtures Core
do contrato Auth; não são um E2E entre serviços.

A edição do catálogo reproduziu o achado de namespace (RED0/1). Sem a conferência
pósSQL, a espera durante INSERT de evidência confirma fora do prazo (RED0/1);
com ela, há rollback completo (GREEN1/4 antes do novo assert do binding). A
inversão de locks reproduziu timeout no UPDATE do Admin (RED0/1); a ordem
corrigida passou (GREEN1/3). Regressão focada de milestones, mapa e preferência
SQL3/26 passou; a captura explícita de exceções evita a incompatibilidade já
documentada de Bun.rejects com postgres, sem ampliar deadlines.

O conjunto de namespace, materialização e capacidade passou78 testes/329
asserções. Jornada e purga legadas passaram49/256. Revisão independente confirmou as correções002/003 de reviews-021
sem novo achado no delta de persistência. O001 permanece aberto no consumidor
local ainda não publicado; não é um aceite da integração ou da P1-02.

Drizzle check e guard de índices da0188 passaram. A primeira geração188 com FK
foi retirada pelo drizzle-kit drop ANTES de qualquer aplicação; a versão final
0188_dry_solo foi gerada oficialmente. Migrações publicadas até187 não mudaram.
Preflight de03:00UTC em01/12/2026 somente leitura: nome novo ausente nos dois
ambientes; Members staging8ad/prodd726, sem186/187 implantadas. Nenhuma escrita
remota, backfill ou classificação operacional foi executada.

## Gates ainda abertos

O novo repositório ainda não está na DI. O corte local de preferências e
action-check NÃO pode ser publicado enquanto descartar a prova antes de salvar
a evidência (reviews-021/issue_001). A mesma janela que fundamentou o resultado
precisa sobreviver à transação; renovar uma prova apenas para gravar uma decisão
obtida sob outra janela não corrige esse problema.

É necessário converter conjuntamente os leitores e writers das aulas para
sujeito/proveniência, sem gravar com a origem A e ler com o autorizador B. Antes
da ativação, todos os writers dessas coordenadas devem participar do protocolo
de namespace. Código legado ainda escrevendo depois de um binding é impeditivo
para ativar famílias, não uma compatibilidade permanente.

Também resta construir a classificação qualificada dos fatos produtivos antigos,
com coorte, evidências históricas suficientes, auditoria, conflito observável e
retomada. Catálogo atual e correspondência de UUIDs não bastam. Ambiguidades
precisam de regularização explícita; não há seed ou reparo automático no boot.
Só depois da qualificação e da reconciliação do journal Members pode ocorrer a
promoção produtiva. Recursos ativos e histórico dos clientes devem ser mantidos.

Atualização de 02/12/2026: a classificação qualificada existe como etapa 1 do corte A1+A2:
- coorte, conferência pelo Auth, decisão imutável por sujeito, head e preenchimento NULL
  auditado (migration `0204`);
- rotas admin, Gateway e a página do Admin "Histórico de aprendizagem".

Guia e roteiro de staging: `classificacao-aprendizagem.md`. A execução na staging fica com a
coordenação. A troca dos consumidores (etapa 2) só começa com a cobertura confirmada.

Auth produtor realmente implantado, integração do consumidor, demais recursos,
coorte/jobs/Hub, remoçãoV2 e UX dos responsáveis continuam na P1-02. Este bloco
de persistência não conclui a etapa nem libera a oferta familiar.

## Atividades, navegação e evidências preparadas

LearningActivityRepository estende o mesmo protocolo às respostas, navegação,
materiais, tentativas e evidências. Cada método exige contexto e aula explícitos;
o autorizador/pagador não é um parâmetro de armazenamento. Leitura e escrita
usam learning-lesson-context: binding histórico, namespace do conteúdo, lifecycle,
proveniência dos cinco conjuntos de fatos com accountId e prazo até o fim da
transação. O comando é capturado antes das esperas. Os novos repositórios
permanecem SEM DI ou consumidor público neste bloco.

Os alunos usam advisory COMPARTILHADO da estrutura, no mesmo hash reservado pelo
editor com lock exclusivo. A ordem continua curso → advisory → aula. Assim a
edição permanece protegida e dois alunos não precisam serializar gravações de
dados individuais. O lock do sujeito ainda serializa as próprias mudanças, com
CAS da cena, merge de vídeo e idempotência do recibo. Não se introduziu bypass
para o editor, timeout ampliado ou transação sem conferência final.

As primitivas de learning-activity-store e learning-evidence-store são
compartilhadas com LearningRepository legado. A nova busca de tentativa exige
lessonId; um ID repetido em outra aula não é um recibo válido. A gravação comum
também confere a aula no replay. Evidências filtram proveniência e retornam a
visão de domínio sem userId/accountId; paginação preserva os microssegundos do
PostgreSQL e os empates por ID. A busca legada de tentativa ainda existe somente
para seus consumidores antigos; não deve ser usada pela nova execução.

SQL28/111 passou, incluindo os22 casos anteriores, dados B/C com login A cercado,
dois namespaces de UUID igual, navegação, vídeo concorrente, materiais, retry de
tentativa, recibo de outra aula, CAS e visão de evidência. O teste de dois alunos
reproduziu a serialização indevida (RED0/1); advisory compartilhado com proteção
do editor passouGREEN2/6. Isso comprova independência de duas gravações, não
homologação de turma de40, que permanece nos aceites de oficina/capacidade.

A regressão SQL da extração passou8/47; histórico paginado passou1/5; HTTP focado
de seções, evidência e ações passou28/167. O teste HTTP inclui a DI de preferências
LOCAL ainda não publicada e não aprova o cutover pendente. Revisão independente
somente leitura sem novo achado; nenhum review022 vazio criado. Não há nova
migration:0188 publicada em a75227070 permanece imutável. Tipos14 e SQL7 desse
commit passaram no GitHub; o novo delta ainda precisa de seus próprios checks.


## Conclusão da aula e retomada do vídeo

LearningLessonStateRepository exige contexto e aula para ler conclusão/posição,
concluir e salvar posição. Não aceita identificadores de pagador, autor atual ou
curso nem timestamp fornecido pelo consumidor. O curso é resolvido e travado
pelo helper de aula; as primitivas SQL são compartilhadas com ProgressRepository
e VideoPositionRepository legados. Não há nova migração ou DI neste bloco.

A primeira conclusão é idempotente, com timestamp preservado inclusive em duas
requisições simultâneas de guardiões distintos. A posição pode retroceder e deve
ser inteira, não negativa e suportada pelo PostgreSQL. O curso salvo é snapshot:
a extração preserva a semântica anterior e não reescreve fatos ao editar catálogo.

Read não cria binding. A namespace histórica, a proveniência Auth, lifecycle e
janela final são conferidos pelo helper comum. Quaisquer fatos antigos sem
classificação exigem regularização, sem adoção implícita. Vencimento no INSERT
de conclusão ou posição desfaz também binding e materialização canônica.

SQL36/156 aprovado, incluindo continuidade com login do criador cercado, troca
de autorizador, retry concorrente, UUID compartilhado, alteração de público,
encerramento infantil e prazo durante INSERT. O cenário de vídeo legado passou
1/9; regressão de progresso/HTTP passou17/28. Revisão independente sem achados.
Essas provas não substituem remoção física adultaV2, decisão de licença, critérios
da aula, relatórios por curso, integração de consumidores ou fechamentoP1-02.


## Quizzes e recibos de tentativa

LearningQuizAttemptRepository recebe contexto atual, aula, bloco, revisão, nonce,
respostas e nota/política calculadas pela aplicação a partir do conteúdo do
servidor. A futura rota não pode aceitar nota, aprovação ou cooldown enviados
pela criança. A persistência deriva sujeito, origem, curso e timestamp; valida
bloco da aula, tipo/revisão/arquivamento, binding e lifecycle. Continua preparada
sem DI; não há migração nova nem integração do nonce ao player neste bloco.

O replay exige a mesma tentativa e evidência, incluindo sujeito, aula, bloco,
revisão, respostas e nota. Repetir a solicitação após perder a resposta não cria
segunda reprovação nem esbarra no cooldown da própria tentativa. Reutilizar o
nonce para outro conteúdo, sujeito ou aula produz conflito. Nova tentativa
continua sujeita ao intervalo; aprovação anterior conserva o gate já liberado.
O resumo vem da mesma transação, limitado à aula e sem definição/gabarito.

quiz-attempt-store compartilha o SQL anterior de cooldown, histórico e resumo.
Uma colisão no ID da evidência era ignorada e podia confirmar tentativa sem sua
evidência: a prova negativa reproduziu RED0/1. Agora a colisão causa conflito e
rollback completo, inclusive no adapter legado. O guard de prazo também desfaz
tentativa/evidência/binding/materialização se vencer durante o INSERT.

SQL45/200 passou; regressão de quiz unitária e HTTP93/376 também. Cobertura inclui
nonce, solicitações simultâneas, troca de autorizador, cerca do criador, namespace
adulto/infantil de UUID igual, catálogo alterado, fatos sem binding, encerramento
infantil, revisão e rollback. Revisão independente sem novos achados. A integração
com correção, entrega de XP, player e licença ainda precisa ser concluída; não é
fechamento da P1-02 nem resolução do021001 no action-check local.


## Entregas de projetos e cópias de galeria

LearningSubmissionRepository exige contexto, aula, bloco, revisão e nonce.
Projeto, mensagem, indicação de fala e fingerprint são validados pela aplicação
no servidor. Sujeito, proveniência, curso e horário vêm da execução qualificada;
o consumidor não escolhe conta responsável ou autor da entrega. Os leitores
retornam detalhe/resumo limitado à aula, sem IDs financeiros ou de origem.

O nonce identifica a evidência imutável da operação, que também guarda metadados
da entrega. Um replay compara conteúdo, mensagem, fala, fingerprint, revisão e
identidade. Confirma o recebimento original sem sobrescrever a entrega mais nova
ou deslocar o backup para a mesma versão. O recibo correspondente é consultado
antes da revisão atual do bloco: uma publicação posterior não invalida o ACK de
algo já aceito. Uma tentativa inédita continua exigindo bloco e revisão atuais.
O wrapper conserva contexto atual, binding, lifecycle, namespace e janela; o ACK
não concede acesso comercial ou dispensa os critérios de visibilidade da aula.

A evidência, a retenção da geração da galeria e a atualização de projeto/backup
continuam atômicas. Prazo vencido durante INSERT da entrega desfaz seus efeitos
e a retenção; conserva a reserva e o binding que já existiam antes da tentativa.
O relógio da retenção é o mesmo da execução; o adapter legado usa relógio real.
A sexta conferência de proveniência do helper inclui studio_submissions, com
recusa de origem divergente ou desconhecida mesmo se outra atividade já criou
um binding. Isso exige qualificar também entregas históricas com accountId null.

LearningGalleryCopyRepository reserva a geração antes de copiar arquivos. Essa
reserva cria a classificação da aula na mesma transação, sem depender de uma
visita anterior da criança. Uma inserção antiga sem binding não é reinterpretada
pelo consumidor. O snapshot é vinculado a sujeito, origem, bloco, geração e
requestId; tipo, revisão e limites da galeria são conferidos no conteúdo atual.
TTL e limite de pendências vêm do servidor. A quota distingue os dois namespaces
quando adulto e criança têm o mesmo UUID; pendências sem classificação exigem
regularização e não desaparecem da contagem por filtro implícito.

A reserva retorna reserved, existing ou retained. O chamador deve usar existing
para retomar a intenção sem estender seu prazo e retained para reconhecer que
ela já foi aceita, sem copiar novamente. assertActive recusa gerações retidas,
retiradas, expiradas ou com outro snapshot. Uma entrega nativa de galeria exige
geração registrada e o mesmo nonce do requestId. Não adota recibos incompletos
de writers antigos. O cleanup continua usando identidade durável, nunca SID de
estudo fabricado; a conversão desse worker e do transporte/R2 ainda está aberta.

studio-submission-store e gallery-copy-store compartilham as primitivas com os
adapters antigos, preservando backup, limite de pendências e comportamento de
cleanup. Conflitos de ID são recusados com rollback. Não houve migração nova ou
ativação de DI neste recorte. Review022001 foi reproduzido (RED0/1), corrigido
(GREEN1/4) e confirmado independentemente; o conjunto SQL final passou58/269.
Galeria legada passou8/41, confirmação SQL1/4 e HTTP/lifetime14/97. Essas provas
não aprovam cutover, jobs/R2/BFF, player, remoção adultaV2 ou fechamento da etapa.
O021001 segue aberto no action-check local, fora deste recorte.


## Leitores de aparência e rascunhos da aula

LearningAppearanceReader lê avatar e quarto no espaço derivado do sujeito Auth.
Não usa curso ou pagador para escolher essa chave. A origem da configuração deve
coincidir com a proveniência do perfil; divergência causa conflito, sem corrigir
a linha para o guardião atual. O quarto e seu inventário são lidos no mesmo
snapshot. A leitura não cria perfil, avatar ou quarto quando não existem.

LearningLessonDraftReader exige aula e blocos ativos do tipo correspondente a
lesson-studio, lesson-pinta ou lesson-molda. Confere a origem e devolve apenas
fingerprint e data da versão confirmada/viva, nunca os campos pending*. O serviço
de seção usa essa informação para comparar rascunho e entrega. Contexto da aula,
namespace, lifecycle e validade são conferidos até o retorno da consulta.

Os UUIDs dos blocos são normalizados antes da deduplicação. A busca em item_id,
que é uma coluna textual, usa os IDs canônicos retornados pelo conteúdo. Assim,
maiúsculas e minúsculas do mesmo UUID não escondem o rascunho ou criam conflito
artificial. O023001 foi reproduzido(RED0/1), corrigido(GREEN3/21) e confirmado
pelo revisor. Isso não reescreve IDs ou chaves R2 dos registros existentes.

A inspeção READ ONLY de05:04UTC encontrou21 rascunhos em staging e25 em produção,
todos com IDs UUID canônicos, sem grafias duplicadas. Foram coletadas só contagens
por ferramenta/espaço, sem projeto ou identificadores pessoais. A consulta trata
rótulos do enum como texto porque os ambientes estão em versões diferentes;
o produto não recebeu fallback para ferramenta ausente. Repetir a inspeção antes
do cutover e regularizar explicitamente qualquer divergência posterior, sem
mesclar projetos ou alterar recibos de storage assinados pelo primeiro acesso.

appearance-store e creation-draft-state-store compartilham as primitivas com os
leitores anteriores. A projeção legada continua sem a coluna de origem adicionada
internamente à consulta. O predicado de índice confirmado/vivo é único e conserva
o comportamento da listagem e do cálculo de uso das criações.

SQL73/355 passou, incluindo alias adulto/criança, continuidade com criador cercado,
origem divergente, rascunhos dos três editores, escopo da aula, versões pendentes,
encerramento infantil e validade vencida durante SELECT bloqueado. Criações
legadas passaramSQL1/39 e as regressõesHTTP73/648. Não houve DDL ou composição.
Escritores, transporte/R2, jobs e o restante do pipeline ainda precisam ser
convertidos; o021001 continua aberto. São leitores privados de execução, sem
substituir a autorização própria de relatórios para responsáveis ou equipe.
