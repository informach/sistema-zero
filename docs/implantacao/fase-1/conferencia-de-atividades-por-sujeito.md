# Conferência de atividades por sujeito

P1-02 em implementação. Os componentes descritos aqui estão preparados, sem
registro nas rotas públicas ou na composição da aplicação.

## Progresso para o responsável

`GetGuardianCourseProgressService` consulta a autoridade de guarda já existente
no Auth a cada operação. Exige `read_progress`, com a conta e a sessão reais do
responsável, correlacionadas ao perfil solicitado e à decisão recebida. Ser
pagador, criador histórico ou gestor financeiro não fornece essa permissão.

`withGuardianLearningRead` obtém a identidade do perfil canônico persistido no
Members. Um perfil ainda não classificado precisa do processo de admissão ou
migração; a consulta não cria registros nem transforma o guardião em origem.
Não fabrica sessão infantil para reaproveitar um guard de estudo. Uma cerca de
exclusão do criador histórico não impede o responsável atual, mas a cerca do
próprio solicitante e o encerramento do perfil recusam a leitura.

A consulta usa um snapshot somente de leitura e limita cada instrução SQL ao
prazo restante da decisão. Confere novamente o prazo após a consulta e após a
projeção. Compartilha com o leitor infantil somente a consulta dos fatos de
progresso qualificados: curso e grade publicada atuais, conclusões e última
atividade. A resposta contém títulos, IDs e progresso; não inclui conteúdo de
aula, URLs de mídia ou ferramentas. Não é licença para executar o curso nem
relatório histórico de certificação.

Cinco casos novos com PostgreSQL real verificaram permissão renovada por
operação, falta de classificação, substituição do responsável, perfil terminal,
expiração durante espera SQL e timeout real. Suíte consolidada: 152 testes e
712 asserções. A extração do autorizador preservou os três arquivos públicos de
regressão dos controles parentais: 24 testes e 77 asserções. Revisão independente
sem novos achados. DI, rota e integração visual da área dos pais permanecem
pendentes; este componente não encerra P1-02.

## Fluxo preparado

`LearnerSectionProgressionService` recebe a aula carregada e autorizada pelo
servidor e um contexto concreto emitido pelo Auth. Captura ambos antes de
qualquer espera. Leitura dos fatos, conferência de aparência ou cor, gravação
da evidência e leitura do progresso usam esse mesmo contexto. Não consulta o
Auth com transações abertas e não renova a autorização para salvar um resultado
obtido numa janela anterior.

`DrizzleLearningSectionFactsReader` lê os fatos num único snapshot: conclusão,
seções, atividades, quizzes, entregas, rascunhos e certificado quando necessário.
Confere curso, publicação, blocos ativos e suas revisões contra a aula recebida.
Recusa origem divergente ou histórico sem classificação. Não materializa dados
em GET. A modalidade do curso define a ordem livre das oficinas existentes.

O cálculo de seções foi extraído para `section-progress-calculation.ts`, usado
tanto pelo fluxo antigo quanto pelo novo. Permanecem os critérios de bloqueio,
envio em dia, objetivos e congelamento de partes concluídas. Uma execução do
cálculo usa um único horário capturado. As regras de aparência e cor também são
compartilhadas, sem duplicar a sua definição pedagógica.

## Evidência e repetição

Cada conferência recebe um UUID de operação estável, que será produzido pelo
cliente na integração. O repositório correlaciona esse UUID ao sujeito, origem,
aula, seção e revisão da estrutura. A primeira execução grava evidência,
progresso e classificação numa mesma transação; deriva título, origem e horário
no servidor. A expiração ao final do SQL causa rollback.

Uma operação aceita devolve seu resultado original ao ser repetida, inclusive
após republicação da estrutura. Não repete a evidência. Uma operação nova exige
a revisão atual e pode conferir um estado diferente; isso não desfaz uma parte
que já foi concluída. Reutilizar o UUID para outra finalidade produz conflito.
Os UUIDs da requisição são normalizados por um schema comum; fingerprints de
seção e bloco continuam tokens opacos e não são convertidos.

## Evidência de verificação

O teste de expiração foi primeiro executado com o caminho local antigo real,
`SectionProgressionService.checkAction`, usando os repositórios Drizzle. Após
ler a cor, um trigger de teste bloqueou o INSERT da evidência. Avançar o relógio
além de `validUntil` e liberar a trava ainda retornou sucesso: RED, 0/1. O novo
coordenador recusou a mesma situação e preservou apenas os dados anteriores à
operação. Alterar o objeto do chamador durante a espera não amplia sua janela.

A revisão também reproduziu um conflito indevido com UUIDs em maiúsculas:
RED, 0/1; após normalização, GREEN, 1 teste e 5 asserções. A regressão SQL completa
e a regressão de objetivos/HTTP estão registradas em `execucao.json` e nos logs
externos da execução.

## Condições para ativação

### Salvamentos e tentativas de atividades

`LearnerActivityService` coordena leitura, navegação, salvamento e tentativas de
atividades com o contexto capturado. Usa as guardas de seção e bloco no mesmo
snapshot dos fatos; não há bypass de equipe neste fluxo de estudo. A validação
de respostas, cobertura de vídeo, material, pistas e cenas foi extraída para
`activity-preparation.ts`, compartilhada com o serviço anterior. Cenas continuam
com CAS, reenvio por segmento e correção das respostas pelo servidor; a tentativa
usa o estado da cena persistido e conserva as respostas às perguntas anexas.

As escritas nativas de atividades, navegação, materiais, seções e ações exigem
também um snapshot de publicação obrigatório: curso, modalidade e revisão bruta
da estrutura (nullable quando ainda não há estrutura armazenada), além do
conjunto completo de blocos ativos com ID, revisão, tipo e ordem. Sob os locks
existentes, conferem novamente esses dados, o status acessível do curso e a
publicação da aula. Um curso `archived` mantém a semântica existente de acesso
legítimo. Não usa o snapshot de publicação como licença ou autoria histórica.

O conjunto completo evita aceitar critérios calculados antes de alterar outro
bloco da aula, mesmo quando a revisão da estrutura não muda. Essa corrida foi
reproduzida em RED 0/1 e corrigida em GREEN 1/3, com confirmação independente no
review 026. O leitor também confere a ordem contra a aula carregada no servidor.
Regressão consolidada: 96 testes SQL e 465 asserções. Erros específicos de bloco
de quiz ausente/retirado continuam sendo qualificados antes do snapshot geral.

Isso impede que uma conferência feita na publicação anterior grave depois de
mover a aula, alterar sua modalidade ou estrutura, retirar a aula ou devolver o
curso a rascunho. Os quatro primeiros casos reproduziram aceitação indevida no
fluxo em construção; o quinto foi encontrado no review 025 e reproduzido em
RED, 0/1, antes da correção. A aplicação não refaz a decisão silenciosamente
sobre o novo conteúdo: responde conflito ou conteúdo indisponível.

A regressão SQL passou com 91 testes e 436 asserções, incluindo expiração
durante INSERT de salvamento/tentativa, mutação do objeto do chamador e retirada
do curso durante conclusão automática ou conferência de perfil. A versão pública
exata da extração passou com 120 testes e 645 asserções de HTTP/domínio, incluindo
as reautorizações Python. Review 025: um achado resolvido, nenhum pendente.

### Coordenação de quizzes

`LearnerQuizService` usa a aula do servidor, as guardas de seção/bloco e a
publicação capturada. Calcula a nota e o intervalo de repetição no servidor;
nenhuma nota ou aprovação vem do cliente. O repositório confere o recibo aceito
antes do cooldown, permitindo repetir uma reprovação cuja resposta se perdeu
sem consumir uma segunda tentativa. Um novo pedido durante o intervalo é
recusado. Quizzes que são critérios de uma seção autoral mantêm a repetição
imediata prevista no fluxo existente.

A observação de uma questão de previsão compartilha a regra do serviço antigo:
devolve a correção, com `passed=false`, sem criar tentativa, evidência ou
conclusão. O fluxo completo grava antes de devolver o gabarito e revalida a
publicação sob locks. Retirar o curso durante a espera recusa o efeito inteiro.
A recompensa é um efeito separado ainda pendente de integração; este serviço
interno não simula seu pagamento nem substitui a resposta pública atual.

SQL 95 testes/462 asserções e regressão de quizzes 93/376 passaram. Revisão
independente sem novo achado; nenhuma rodada vazia criada. O nonce ainda precisa
chegar do cliente na composição final. Não há nova migration ou DI neste delta.

### Conclusão e retomada da aula

`LearnerLessonStateService` verifica os mesmos requisitos usados pelo serviço
existente, compartilhados em `lesson-completion.ts`. A conclusão usa o modo
`settle=all` para os critérios de envio em dia. Uma aula já concluída conserva
seu primeiro instante e não volta a ficar pendente após editar o conteúdo;
pedidos concorrentes registram somente uma primeira conclusão.

O leitor de fatos retorna conclusão e posição de vídeo no mesmo snapshot.
Consulta também certificados do layout antigo, mesmo sem critério autoral de
seção. A retomada usa esse leitor sem concluir partes e aceita voltar a uma
posição anterior. O horário devolvido é o efetivamente usado na escrita SQL.
Conclusão e posição exigem o snapshot completo da publicação, com a mesma
janela Auth até o pós-SQL. A expiração durante INSERT desfaz o efeito.

SQL 101 testes/485 asserções e regressão dos fluxos existentes 167/696 passaram;
revisão independente sem novo achado. O novo coordenador é interno e ainda não
está na DI: agregados de curso, recompensas e resposta pública completa precisam
ser integrados antes do corte, sem inventar efeitos ou permissões.

### Progresso do curso

`LearningCourseProgressReader` reúne curso, grade publicada, conclusões e última
atividade num único snapshot. Numerador, denominador e últimas atividades usam
as mesmas aulas publicadas em módulos ativos. Posição de vídeo, progresso de
bloco e navegação continuam fatos separados; a última atividade combina seus
horários sem sobrescrever a posição.

Mover uma aula altera a composição atual dos cursos. Sua conclusão continua
pertencendo ao aprendiz e pode aparecer na nova grade, enquanto o `courseId`
histórico do fato permanece intacto. Isso não transfere licença, autoria ou
namespace. Retirar uma aula da publicação deixa seu histórico armazenado e a
exclui dos totais atuais. Relatórios históricos de responsáveis ou equipe
precisam de autoridade própria e não usam este leitor como atalho.

A qualificação de aulas e de origem é feita em lote, compartilhada com os
leitores/escritores individuais: onze fontes de fatos sem classificação e seis
fontes com proveniência explícita. Um binding válido em uma aula não permite
adotar o histórico desconhecido de outra. GET não cria perfil ou classificação.
SQL 107 testes/516 asserções; revisão independente sem novo achado. Sem DI,
DDL, migração operacional ou inferência de acesso pelo catálogo.

### Projeção da aula para o aprendiz

`LearnerLessonViewService` usa o progresso de curso qualificado, a sequência das
aulas e os fatos das seções. Compartilha os mesmos mapeadores, proteção de
gabaritos, critérios públicos e escolha do ponto de retomada do serviço atual.
Partes bloqueadas não devolvem seus blocos ou regras privadas. O fluxo nativo
não recebe um parâmetro de privilégio para simular um aprendiz da equipe.

A projeção foi extraída para `lesson-detail-projection.ts`. O serviço antigo
continua anexando sua fonte comercial real; o novo leitor não inventa uma
matrícula ou fonte para preencher esse campo. Sua saída é uma projeção interna,
cujo contrato comercial precisa ser composto com a decisão real de acesso antes
da publicação da API.

O capturador de identidade e prazo foi extraído do helper SQL para
`learning-storage-window.ts`, mantendo suas regras. O leitor confere novamente
essa janela após projetar a resposta: se vencer depois do último SELECT, o
conteúdo não é entregue. O controle sem essa última conferência reproduziu
RED 0/1; com a conferência restaurada, a regressão SQL passou em 111 testes e
533 asserções. A versão pública exata da extração passou em 123 testes e 589
asserções. Revisão independente sem novo achado; sem DI, DDL ou tela nova.

### Vínculo do projeto do Estúdio

`LearnerStudioBindingService` aplica a guarda do bloco e entrega a publicação
capturada ao novo repositório. Preparar o projeto é uma leitura: não materializa
perfil, namespace ou baseline. Confirmar exige o identificador exato da
configuração preparada e um ambiente compatível com o projeto preservado no
aparelho. O conteúdo inicial vem da publicação lida no servidor, nunca do pedido
do navegador. O identificador da configuração é um hash, não uma licença.

A confirmação e a classificação do sujeito ocorrem na mesma transação. Duas
confirmações concorrentes conservam um único vínculo. Republicar a aula preserva
a configuração já vinculada; uma preparação ainda não confirmada precisa ser
refeita se a publicação mudar. Alterar responsável não regrava a origem histórica
do projeto. A cerca de login do criador não encerra o perfil infantil.

O repositório confere origem, hash e coordenadas da configuração armazenada;
recusa vínculos de oficina ou curso/aula divergentes. A sétima fonte de
proveniência também protege os outros leitores de aula/curso contra um vínculo
cuja origem diverge. Fatos históricos sem classificação não são adotados no GET.
Se o prazo vencer durante o INSERT, baseline, vínculo e materialização são
desfeitos, mesmo que o chamador tente ampliar o objeto da janela em andamento.

SQL 119 testes/564 asserções, incluindo oito novos testes do vínculo. Regressão
local de baseline/runtime: 8 testes/105 asserções. Revisão independente sem novo
achado. Sem migration, rota ou DI nova. Autorizações de execução, entregas,
criações e efeitos derivados ainda precisam da integração completa.

### Recibo de entrega antes da validação de um novo efeito

`LearningSubmissionRepository.findReceipt` consulta o recibo em transação
somente leitura. Um pedido desconhecido retorna ausência sem materializar perfil
ou namespace. Um pedido aceito precisa corresponder ao sujeito, origem, aula,
bloco, revisão, documento, recado, marca de fala e fingerprint originais. UUIDs
são normalizados; hashes e fingerprints opacos não são alterados.

A aplicação pode consultar esse ACK antes de validar uma entrega nova contra
limites ou conteúdo que tenham mudado. A consulta não executa `save` como
sondagem e não cria efeito. O próprio `save` compartilha a mesma correlação e
reconhece o recibo antes da publicação atual, preservando projeto e backup.

Toda entrega nova exige o snapshot completo usado nas guardas: curso,
modalidade, estrutura e todos os blocos ativos. Essa conferência acontece sob
as travas de publicação. Se outra alteração ocorrer durante a espera, o pedido
não é redirecionado silenciosamente ao conteúdo novo. Seis testes reproduziram
a aceitação indevida no componente preparado: retirar curso/aula, alterar
estrutura/modalidade, mover a aula e modificar outro bloco. Antes da correção,
0/6; depois, todos passam com rollback da materialização e dos fatos.

SQL 129 testes/615 asserções, incluindo consulta de recibos inline/galeria,
correlação integral, normalização de UUIDs, sessão vencida e perfil encerrado.
Revisão independente sem novo achado. Sem DI, DDL ou nova rota. A validação dos
documentos, as cópias externas e os efeitos de recados/recompensas continuam
obrigações da composição completa; este protocolo não os simula.

### Documento canônico da entrega

As regras de recado e documento do serviço existente foram extraídas para
`submission-document.ts`. O caminho público atual já usa esses helpers; o fluxo
nativo poderá usá-los sem copiar a validação. Pinta conserva transporte canônico
e limites de aula; Molda conserva o leitor estrito, serialização e limite de
triângulos. O Estúdio conserva o comportamento do formato JavaScript existente
e a validação estrutural do formato com ambiente fixado. Isso não autoriza a
execução do projeto nem admite um snapshot de galeria vindo do navegador.

No fluxo nativo, a preparação canônica pode preceder a consulta do recibo sem
aplicar o limite de triângulos da publicação atual. Se não houver recibo, esse
limite será conferido antes da nova gravação. Os recados são aparados e a marca
de fala só é mantida quando existe texto. Documento ausente é explicitamente
inválido, em vez de causar erro ao medir `JSON.stringify(undefined)`.

Cinco testes diretos/18 asserções e a regressão pública exata de sete arquivos,
110 testes/442 asserções, passaram, incluindo entregas Python e corridas de
galeria. Revisão independente sem novo achado. Sem DDL ou DI nova; o protocolo
completo de identidade, licença, recados e recompensas continua pendente.

### Publicação na reserva da cópia de galeria

Reservar uma geração e conferir se ela ainda está ativa agora exigem a publicação
completa. Uma alteração no curso, na aula ou na estrutura não pode liberar a cópia
com base apenas na revisão do bloco da galeria. A escrita confere o catálogo sob
as travas compartilhadas de publicação; a leitura usa o mesmo snapshot.

A validade da geração é comparada ao relógio após a espera pelas travas. Uma
janela Auth ainda válida não reabre uma geração cujo próprio prazo já terminou.
Gerações retidas continuam sem permissão de novas cópias pelo `assertActive`.
Isso não substitui a consulta do recibo aceito antes de tentar novo envio.

Cinco cenários reproduziram a falha no componente preparado, 0/5 antes da
correção: curso/aula/estrutura/modalidade alterados durante a espera e geração
que expira nessa espera. A regressão SQL passou em 135 testes/631 asserções,
incluindo revalidação readonly após alterar a estrutura e retirar o curso.
Revisão independente sem novo achado. Sem DDL ou DI; construção das chaves,
posse do projeto fonte, operações R2 e cleanup por finalidade continuam na
integração pendente.

### Composição pública ainda pendente

Este recorte não encerra o achado 021001 no consumidor: o corte real ainda
precisa integrar todos os leitores e escritores da aula, retirar os caminhos
antigos e confirmar o produtor Auth com o contrato `verifiedActor` implantado.
O contexto de identidade não é licença comercial. A decisão de acesso e seus
prazos também precisam acompanhar o efeito autorizado na integração.

Relatórios de responsáveis, prévias da equipe e jobs exigem autoridades próprias
por finalidade. Não podem fabricar sessões de estudo para usar estes métodos.
Criações, ferramentas, recompensas, recados, remoção de conta e a experiência dos
responsáveis continuam no escopo pendente da P1-02. Não há nova migration,
classificação de dados reais ou liberação comercial neste recorte.
