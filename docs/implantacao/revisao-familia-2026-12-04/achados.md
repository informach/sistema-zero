# Achados e correções

**Revisão em andamento.** Candidatos estáticos ainda exigem reprodução e triagem antes de serem
declarados defeitos corrigidos. Não contar testes propostos como executados.

| ID | Prioridade | Achado | Estado |
| --- | --- | --- | --- |
| FAM-00 | P1 | Hooks internos do Auth interceptam healthcheck público | Correção isolada integrada na branch de revisão; aguarda CI/deploy |
| FAM-01 | P1 | Fontes antigas de nome adulto reaparecem na projeção pública | Corrigido; provas HTTP/BFF e SQL verdes; CI pendente |
| FAM-02 | P1 | Revisão de saída/moderação de apelido confiam só no papel do JWT | Corrigido; autoridade atual, corrida e rollback qualificados em SQL/HTTP |
| FAM-03 | P1 | Tentativa de biblioteca perde contexto e prazo até os efeitos | Infantil e parental corrigidos e qualificados em SQL/HTTP |
| FAM-04 | P1 | Retirada de segurança não serializa com writers da tentativa | Infantil e parental corrigidos; corridas e retirada qualificados em SQL |
| FAM-05 | P1 | Roster do Mural familiar perde prazo e autorização até a resposta | Corrigido; Auth HTTP e Hub SQL reais, prazo e sujeito qualificados |
| FAM-06 | P2 | Comunidade parental permite anexos livres | Corrigido; servidor e apresentação qualificados localmente |
| FAM-07 | Gate | Migração dos cursos parentais delimitada como Etapa 3 no snapshot inicial | Gate histórico preservado; o aceite próprio de cursos parentais não é inferido dos testes de bibliotecas |
| FAM-08 | P2 | Falha do catálogo é exibida como ausência de cursos publicados | Corrigido; página SSR real distingue falha, exceção e vazio |
| FAM-09 | P2 | Retomada ignora primeira aula iniciada sem conclusão | Corrigido; fatos da retomada conservados no catálogo e Início |
| FAM-10 | P2 | Cartão semanal converte falha de leitura em zero ou ausência de limite | Corrigido; falhas e ausência explícita de limite diferenciadas |
| FAM-11 | P1 | Aceitação de duas bases pode atravessar a entrega concorrente | Corrigido; corrida, retry, replay e renovação qualificados em SQL |
| FAM-12 | P2 | Anual familiar perde a origem factual do bônus | Corrigido; integrado ao contrato atualizado do crédito do curso |
| FAM-13 | P2 | Histórico v2 não impede bônus de primeira assinatura no retorno | Corrigido; histórico familiar factual conferido sem confundir outros produtos |
| FAM-14 | P2 | Prefixo de 200 bases impede aviso anual devido das seguintes | Corrigido; seleção devida antes do LIMIT e paridade civil com Core |
| FAM-15 | P1 | Crédito de curso volta a ser utilizável por tempo ou recusa recuperável | Corrigido; provas de serviço e PostgreSQL real verdes |
| FAM-16 | P2 | Arquivamento de reserva de crédito perde recibo de operação/claim antigo | Corrigido; replay histórico, CAS/outbox e rollout com writer antigo qualificados |
| FAM-17 | P1 | Recibo de início para continuidade é best-effort após a tentativa | Corrigido; recibo atômico e fonte digital_catalog real qualificados |
| FAM-18 | P2 | Lista infantil corta bibliotecas em 24 antes de conferir cobertura | Corrigido; paginação infantil, parental e administrativa qualificada |
| FAM-19 | P2 | Evento de retorno entregue primeiro gera bônus indevido | Corrigido; histórico factual do Payments independe da chegada dos eventos |
| FAM-20 | P2 | Falhas no prefixo de avisos anuais bloqueiam os demais | Corrigido; fila/leases/ACK e restart qualificados em PostgreSQL |
| FAM-21 | P1 | Consentimento revogado atravessa aceite financeiro | Corrigido; witness, fila e relógio efetivo qualificados em SQL |
| FAM-22 | P1 | Guard da primeira mensalidade não reconfere situação financeira da fonte | Corrigido; PAID e ausência de estorno exigidos em cada rechecagem |
| FAM-23 | P2 | Retry da pausa move a âncora e adia o lembrete | Corrigido; âncora persistida preservada, inclusive ao trocar 30/60 |
| FAM-24 | P2 | Recorrência avulsa pode ser confundida com retorno da base familiar | Corrigido; retorno factual separado de recorrência avulsa e rechecado |
| FAM-25 | P1 | Financiamento misto desalinha o calendário da base e das extras | Corrigido; grupo comum, conciliação e operação já aceita qualificados |
| FAM-26 | P2 | Primeira participação na comunidade não registra aceite das regras | Corrigido; aceite versionado no Hub e UI; abertura comercial tem gates próprios |

## FAM-00 — readiness do Auth

Deployment `25544076-0695-4908-b357-5118226ee211`, composição `ca04242aa` no staging:
migrations terminaram com código zero, processo escutou em `3002`/`::`, mas as 14 tentativas do
healthcheck `/readyz` receberam HTTP 401. O CI de testes havia passado; o rollout parou no Auth.

Os `onRequest` de `guardian-subject-context.routes.ts` e `team-operation-authority.routes.ts`
exigiam as respectivas credenciais antes do roteamento, inclusive para health. A reprodução
independente com os módulos f8 reais mostrou que cada hook isoladamente causa 401 sem alcançar
o probe de readiness. Isso não foi tratado como falha de porta, banco ou variável desconhecida.

A correção é da outra frente, commit local `438127a19`. Foi conferida e incorporada isoladamente
em `ee6e0ac79`, sem trazer J2b/J4c/J5 ou suas migrations. Restringe os hooks ao caminho privado
canônico e sua barra final; mantém autenticação/no-store antes de parse nas folhas privadas.

O teste de regressão foi fortalecido para construir os serviços reais sobre ports explícitos,
sem `as never`, testar `/health` e `/readyz` e proteger as duas rotas privadas com e sem barra.
Resultado local: **2 testes, 11 verificações, zero falhas**, Bun 1.3.11. É composição HTTP real
com probe de prontidão controlado, não prova do banco ou do login completo. Biome dos três
arquivos passou. A publicação corrigida precisa de CI e rollout próprios antes de ser aceita.

## FAM-01 — apelido único e proteção do nome privado

Reproduções RED: o Hub sem fonte adulta preservava o retrato antigo do nome; o BFF
substituía o apelido atual pelo `display_name` legado do Members; o perfil público adulto
devolvia esse mesmo nome legado. A correção mantém Auth como única fonte de apelido,
respeita moderação e usa `Criador(a)` quando não existe fonte/apelido atual. A ausência de
apelido não é licença para usar primeiro nome, nome completo ou e-mail.

O port `AdultProfileRepository.listPublic` agora projeta somente os IDs que aceitaram
mostrar o perfil. Diretório público, perfil, ranking, liga e equipe do Pensa enriquecem o
nome pelo mesmo leitor do Auth; o SQL público não seleciona mais `display_name`.
O BFF recebe `nickname`, jamais usa o campo legado como fallback. Preferências próprias
mantêm seu contrato privado durante a transição; a interface remete ao cadastro único
de apelido em vez de oferecer outro nome público.

Provas locais verdes: Hub 12 testes/56 verificações; Members 27/135 (rotas reais sobre
ports simulados, transporte do Auth, moderação e falha); member-shell 25/58; Família
5/15 (renderização das preferências e regressão de créditos). Esses resultados não são
teste entre serviços implantados. O teste SQL foi atualizado para exigir a projeção
exata `{userId}`; passou em PostgreSQL real descartável (2 testes/9 verificações,
migrations oficiais e limpeza do banco próprio). Os tipos globais seguem pendentes do CI.

## FAM-02 — administração revogada não continua autorizada pelo JWT

RED real: JWT ainda válido com papel admin permitia revisar saída ou moderar apelido após
rebaixamento, suspensão da conta ou revogação do SID. O comando agora exige sessão regular
própria, carrega o vencimento original e relê papel/estado/sessão sob as travas, na mesma
transação do efeito e da auditoria. Não usa guarda infantil ou impersonação para administração.
Orçamento SQL e janela original limitam também espera por locks e conclusão do callback.

Entrega isolada `974a659fe`, revisada e integrada como `9230ff752`. Repetição da coordenação
na composição atual: **14 testes/155 verificações** (Auth HTTP/JWT e PostgreSQL reais,
regressão de família e readiness). Inclui revogação concorrente esperando o commit e prazo
vencido depois do UPDATE revertendo efeito e auditoria. Gateway é transporte controlado nessa
prova; não foi declarado um login completo implantado. Nenhuma migration necessária.

## FAM-03/FAM-04 — fronteira transacional das atividades

REDs reais: conclusão esperava um lock, deixava a autorização vencer e ainda gravava;
retirada de segurança durante avaliação devolvia recusa, mas deixava evidência aceita.
A criança conserva agora uma capacidade nominal de Study com SID/versão/família, origem
da identidade e prazo original do JWT. A decisão só encurta esse prazo. O avaliador externo
fica fora da TX; o registro do resultado exige segunda admissão explícita com a mesma
identidade/versão e a revisão/hash do projeto ainda atuais.

O writer usa a fronteira nativa, orçamento por SQL, ledger e efeitos na mesma TX. A ordem
biblioteca → atividade compartilha a trava da retirada editorial; a revisão é relida depois
de obter a trava. Sem fonte atual ou prazo durante a espera, tudo reverte, inclusive recibo.
As duas ordens da corrida, alteração do projeto, JWT vencido e drift de versão foram provados.

Entrega infantil `599fb2fbc`, integrada em `0bab00d91`. A coordenação também reproduziu
dois escapes de leitura — ficha e listagem de duplas — e fechou a guarda final. Moveu a porta
de identidade para o domínio, sem dependência domínio → aplicação, mantendo uma definição
única e a importação antiga de tipos. **26 testes/176 verificações verdes** na composição
integrada: PostgreSQL real, HTTP/editorial/decisão reais; Auth e suspensão do avaliador são
dublês explicitamente declarados. Naquele checkpoint, o complemento parental ainda aguardava prova;
o fechamento posterior está em Integração FAM-03/04 e, para sugestões, em FAM-76/77/78/81 abaixo.

## FAM-06 — anexos livres na comunidade parental

A reprodução HTTP enviou arquivo ao `clube-dos-criadores-adulto` e recebeu 201. O servidor
agora recusa anexos em novos tópicos e respostas nesse espaço canônico, inclusive de equipe;
texto continua funcionando. Não altera anexos de outros espaços nem os arquivos dos jogos
do Mural. A tela esconde os dois uploaders e informa a regra. Hub: 8 testes/32 verificações,
incluindo posse, acesso, moderação e anexos dos demais espaços. A renderização da conversa
confirma que o comentário permanece e o uploader só desaparece na comunidade parental.

## FAM-07 — gate da migração parental no snapshot inicial

Na triagem inicial, os consumidores e o plano delimitavam trazer os cursos físicos
`Kids/parents` ao Aprender como Etapa 3. `ParentCoursesCard` preservava a ponte canônica
`/kids/pais/cursos`; o teste da página real de Minha família confirmava o link, inclusive sem filhos.
Esse registro não autoriza converter cursos ou audiências como correção de regressão. Os lotes
posteriores de bibliotecas, guias e sugestões foram recebidos e corrigidos nas seções75–86;
essas provas não substituem o aceite próprio de catálogo, detalhe, aula, materiais, retomada,
lista e certificado dos cursos parentais. Não usar a pendência daquele snapshot como diagnóstico
automático de toda a composição atual.

## FAM-08, FAM-09 e FAM-10 — informação fiel nas páginas da família

REDs confirmaram: catálogo 503 aparecia vazio; erro de transporte escapava sem estado de
recuperação; primeira aula acessada com zero conclusões ficava fora de Continue assistindo;
falha de estatísticas virava ausência de prática e falha/ausência de controles virava ausência
de limite. A tela distingue falha de zero confirmado e só afirma ausência de limite quando o
contrato traz `dailyLimitMinutes: null`. O uso disponível continua visível quando o limite falha.
Trocar o filho reinicia os estados de leitura, sem reutilizar seu limite anterior.

O catálogo conserva `continueLessonId` factual de Meus cursos (o produtor usa `lastAccess`,
não a primeira aula por suposição), sem alterar conclusão, licença ou trava pedagógica.
Indisponibilidade do catálogo tem aviso e nova tentativa; vazio confirmado mantém seu estado.
Provas locais: Família 22 testes/81 verificações em seis arquivos; o cenário isolado executa
mais quatro casos internos da página SSR real sobre transporte simulado. O navegador de
Início foi atualizado para a leitura parcial; sua execução completa permanece para o CI.

## FAM-11 — uma cotação antiga não autoriza uma segunda base

RED: B reservava a cotação antes do lock; A pagava e concluía a entrega; B chegava ao lock
depois e também abria cobrança. Uma cerca factual local é capturada antes da cobertura e
comparada dentro da transação de aceitação, sob a trava familiar. A ordem de locks nos
comandos é família → pedido; nenhuma chamada remota ocorre sob esses locks.

O retry do mesmo claim obsoleto também foi reproduzido: recapturar a cerca, sozinho, não
bastava. A primeira aceitação agora reconfere cobertura atual e o alvo/janela da renovação;
replay de pedido já persistido permanece idempotente. Não bloqueia uma contratação legítima
depois do término, nem uma renovação explícita. Versões MVCC de leases podem provocar
409 conservador, com recotação, mas nunca conceder uma segunda base.

## FAM-14 — aviso devido antes do lote

RED: as primeiras 200 bases já avisadas em D−30 ocupavam o lote até D−7 e escondiam a 201ª.
A seleção SQL agora usa o prazo civil de São Paulo e retira avisos já atendidos antes do
LIMIT; o Core continua conferindo a regra. Os casos de fronteira civil são comparados com
`familyAnnualNoticeDue`, além da fila com 201 famílias.

FAM-11/14 incorporados de `56ab40064`/`8f559698f`, como `f9cc561a9`/`0f3bf41ac`.
O merge preserva os contratos de crédito da atualização `1475fea22` e a migration 0032.
Qualificação da composição integrada: **76 testes/553 verificações em PostgreSQL real**,
com GUIDs próprios e limpeza, incluindo crédito, renovação, UNKNOWN após 24 horas e entrega.
O transporte remoto usa dublês declarados; não houve cobrança ou envio de aviso real.

## FAM-12 e FAM-13 — bônus da primeira base familiar

O produtor passa a reconhecer o anual à vista pelos 12 meses do componente e a excluir
renovação explícita. Bônus continua restrito ao dinheiro novo da base, sem extras/bibliotecas.
A prova foi ajustada ao contrato factual `courseCredit` recebido no remoto (sem reintroduzir
o argumento antigo de valor solto): base integral, abatida e integralmente financiada por
crédito conservam o valor elegível correto. Funnel: 30 testes/116 verificações, incluindo a
nova seleção de crédito e as regras de entrega.

O consumidor de indicação agora confere o pagamento da aquisição v2 anterior, o `familyBasis`,
o produto e o titular. Uma assinatura de biblioteca não ocupa a primeira base familiar;
histórico indisponível não autoriza novo bônus. Referrals: 8 testes/19 verificações na
composição integrada; regressão adicional da frente registrada no repasse. Não houve bônus
ou pagamento real. Os dois ajustes foram incorporados de commits locais isolados, sem push
das subtarefas e sem alterar suas worktrees.

## FAM-15 — crédito não é liberado enquanto uma cobrança ainda pode aparecer

O avanço remoto `b489e19f1` incluiu a reserva do crédito no Payments. A revisão adicional
reproduziu duas liberações incorretas: cobrança ausente após 120 segundos e cartão FAILED
de assinatura (o domínio permite recuperação desse mesmo ciclo). O crédito voltava a estar
disponível para outro pedido, embora a base original ainda pudesse ser paga.

`release` agora mantém `COURSE_CREDIT_RELEASE_PENDING` para ausência, PENDING e FAILED de
assinatura recuperável, independentemente da idade. Preserva o uso da reserva pelo pagamento
tardio e só libera após todos os pagamentos comprovadamente terminarem sem pagamento. Sem
execução iniciada, devolução/estorno continuam idempotentes. Nenhuma cobrança é cancelada
para forçar liberação, e nenhuma ausência é convertida em prova de não execução.

GREEN: serviço 13 testes/43 verificações; PostgreSQL real 4/13 (migrations oficiais, banco
GUID próprio criado e apagado), incluindo cobrança tardia após 24 horas, exclusividade por
curso/família e repetição. A operadora não foi acionada. Reversão de crédito já aplicado e
orquestração pública continuam incrementos próprios e não recebem aceite por essas provas.

## FAM-16 — recibo histórico do crédito

Novo RED no código de crédito recebido: reservar A, liberar A, reservar/liberar B no mesmo
curso e repetir A cria uma reserva nova (`created: true`) em vez do recibo RELEASED original.
O índice/leitor só considera `metadata.courseCredit`; A mudou para `courseCreditHistory`.
A consulta por claim antigo também deixava de encontrá-lo. A prova RED foi preservada e motivou
a correção durável já integrada; consultar o fechamento técnico FAM-16/FAM-17 abaixo. O inventário
remoto e a execução produtiva da migration continuam gates próprios, distintos da correção local.

## Funcionalidades parciais e gates, separados dos defeitos

O inventário inicial desta seção precedia os lotes financeiros e de bibliotecas descritos abaixo.
Ele não é uma lista atual de funcionalidades ainda sem código:

- A administração familiar pelos dois responsáveis exige seu próprio contrato e prova, preservando
  compras pessoais, cartão e dados fiscais do titular. Convite/guarda ou uma prova de cobrança não
  concedem acesso irrestrito ao pagamento alheio.
- Crédito de curso deixou de ser apenas regra pura: fontes, reserva/uso único, histórico durável,
  consentimento e primeira cobrança receberam correções e composição nos achados15/16/21/22/29/39/40/49.
  Permanecem os limites expressos de recorrência e rollout de cada seção; não presumir cobrança
  produtiva ou reutilização do meio de pagamento por outro adulto.
- Devolução anual por componente e extras recorrentes foram recebidas e corrigidas, incluindo
  conciliação59/60, leitor66 e fechamento65–68/74. As provas locais vão além do cálculo puro;
  conciliação da operadora e operação comercial real continuam gates separados.
- Trilhas editoriais e bibliotecas no Família, guia, sugestões e consumidores Kids foram recebidos
  e corrigidos em73–86. Isso não qualifica automaticamente a demonstração adulta nem conferências
  automáticas cuja regra executável ainda não tenha composição e prova próprias.
- O aceite versionado dos combinados entrou em26. Sua operação e autoria continuam requisito de
  abertura da comunidade; mostrar o texto não equivale a registrar aceite. Links externos e imagens
  do corpo continuam neutralizados pelo renderer UGC, sem parser paralelo nem relaxamento.
- A Jornada compartilhada continua parcial; J2b-3 e os demais aceites não são substituídos por
  estes ajustes. Escola E/G/A/K/F não iniciada permanece fora de uma declaração de entrega.
- Domínio, migração produtiva dos compradores, aparelhos físicos, acordos de equipe e revisões
  jurídica/contábil exigem suas próprias provas e responsáveis. Nada disso foi presumido pelo CI.


## Integração FAM-03/04 e FAM-05

A capacidade parental preserva o propósito `organize_activities`, os filhos exatos, a janela
original e o estado da revisão até a transação. O timeout real de lock também preserva o código
`PARENT_AUTHORITY_UNAVAILABLE`, em vez de classificar o responsável como sessão infantil.
Provas integradas: infantil 26 testes/176 verificações; parental 22/147, sem falhas. São bancos
GUID próprios, migrations oficiais e limpeza, não dados da staging ou prova de aparelho físico.

O Mural foi incorporado de `a21cc7d0` como `b4d6840f9`: fonte Auth V2 com pedido/janela originais,
sujeitos qualificados e hash de correlação; leitura Hub usa a tupla inteira antes de LIMIT numa
RR readonly e conserva a guarda até o DTO. Não infere tipo pelo público da comunidade, não
adota publicação antiga sem classificação e não faz fallback V1. A coordenação repetiu 32 testes /
95 verificações em sete arquivos, inclusive Auth HTTP TCP e dois bancos reais. A projeção de
nomes nessa prova integrada é dublê declarado; não foi teste da rota Gateway implantada.

## FAM-19 — ordem dos eventos não decide se a família já assinou

RED confirmado: o Payments já tinha a primeira base familiar PAID, mas seu webhook não havia
chegado. Entregar primeiro o pagamento do retorno gerava bônus pendente de R$90; entregar o
primeiro depois não o removia. O histórico antigo procurava apenas `metadata.offerId`, que o
pedido familiar corretamente não usa, pois sua emissão fiscal é por componente.

A rota interna de histórico agora devolve também a existência factual de base familiar PAID,
do mesmo comprador e anterior ao pagamento corrente, usando o leitor canônico `familyBasis`.
O consumidor exige o campo explícito; fonte antiga/indisponível ou metadado familiar malformado
retêm a entrega para nova tentativa. Não acrescenta `offerId` genérico, não confunde biblioteca
recorrente e não inventa aquisição. O histórico antigo acima do orçamento também falha de forma
explícita, em vez de devolver um prefixo como se fosse completo.

Provas: controle negativo do novo teste produz uma conversão indevida; restauração fica verde.
Referrals 81 testes/283 verificações, Payments HTTP 95/358; PostgreSQL real descartável 4/11,
incluindo titular/case, data exclusiva, exclusão da própria compra, PAID/REFUNDED/PENDING,
metadado inválido e estouro do orçamento. Não houve bônus, cobrança ou estorno real.

## FAM-20 — destinatário ausente não bloqueia o restante da fila

RED da revisão independente: 201 avisos devidos, os 200 primeiros sem destinatário válido;
três ciclos de execução não tentam o 201º. A correção anterior tratava os já enviados, mas não
as falhas. A frente está implementando tentativa/lease/adiamento duráveis e seleção justa por
prazo (30 e 7 dias separados), sem registrar envio quando a fonte ou o envio falham. Migration
Funnel0035 reservada após integração das novas0033/0034, ainda sem aceite.


## Fechamento técnico integrado FAM-16/FAM-17

FAM-16 incorporada de `fe9eac573` como `736ba12e3`, preservando os novos caminhos de mensalidade e
estorno recebidos em `386ae0b38`. As chaves imutáveis apontam ao pagamento original; estado/valor
continuam no agregado, sem segundo livro financeiro. Migration oficial Payments0040 cria a
projeção;0041 faz backfill e guard de commit. Colisão histórica aborta a migration, sem escolher
um vencedor. Writer antigo já enfileirado na implantação também é recusado no COMMIT, sem efeito.
A coordenação repetiu 17 testes/86 verificações em PostgreSQL descartável (inclui histórico
FAM-19) e119/485 de serviço/HTTP, sem falhas. A inspeção de base remota continua gate do rollout.

FAM-17 incorporada de `9ff129ae8` como `1f8da2612`, conservando o ajuste de timeout parental.
Start/recomeço/entrada em dupla gravam tentativa e recibo de continuidade na mesma transação;
falha em qualquer parte desfaz tudo. A prova prende as fontes originais, versões e alocação, sem
substituí-las por fonte nova nem mover a data de início. A seleção do worker agora transporta o
recurso factual do grant e reconhece `digital_catalog` cobrindo a biblioteca pela regra canônica;
a continuidade criada cobre só a tentativa original. A tradução SQL tem teste de paridade Core.
Repetição da coordenação:15 testes/67 verificações em três arquivos, com banco real e sem skips,
incluindo rollback,30/90, fonte explícita e catálogo digital, revogação e propósito parental.


## FAM-20 e complemento FAM-14 — fila anual integrada

A entrega `30dd9dc51` foi incorporada como `d723d2518`, migration oficial Funnel0035. A coordenação
repetiu23 testes/107 verificações (SQL real, ciclo e unitários), sem falhas. Tentativas/leases
ficam separadas de envios aceitos; o ACK e o recibo são atômicos. Repetição após aceite remoto
perdido usa a mesma chave do Messaging. Não houve email real; esse transporte é dublê declarado.

A conferência final ainda reproduziu um complemento da FAM-14: Jornada sem capacidade familiar
ocupava o LIMIT e era descartada só depois. O filtro de capacidade agora precede LIMIT, como o
predicado canônico de base. RED→GREEN e regressão SQL/unitária19/92, sem falhas.

## FAM-21 — consentimento vigente na aceitação financeira

RED em PostgreSQL: revogar depois da leitura `live` ainda aceitava o pedido e reservava crédito.
O witness da família agora inclui as versões de consentimento; grant/revoke compartilham a
trava da aceitação financeira. Uma revogação confirmada antes do aceite impede pedido, reserva
e cobrança. Replay do pedido conhecido preserva o resultado já aceito, sem novo efeito.

A revisão independente apontou ainda relógio capturado antes da fila: uma concessão posterior
podia fazer a revogação falhar no CHECK e continuar viva. RED SQL23514 confirmado. O registro
agora usa instante efetivo após a trava, nunca anterior à concessão. CHECK preservado. Provas:
78 testes/576 verificações na bateria completa; depois do complemento,6/37 focais, incluindo
witness de espera real por pg_locks, troca/revogação e replay após revogar. Sem HTTP sob locks.

## FAM-22 — a fonte deve continuar liquidada antes da primeira mensalidade

Reprodução na composição de serviço/guard/agregado mostrou que fonte já REFUNDED com claim
EXECUTING ainda autorizava preparar cobrança reduzida. O caminho normal de estorno já bloqueia
EXECUTING: esta prova não demonstrou bypass HTTP, e esse limite é explícito. A fronteira agora
exige PAID e estorno ausente ou definitivamente REJECTED em todas as rechecagens. Preserva replay
de assinatura já criada. Entrega5e6157de→4079e3a95;28 testes/186 verificações e tipos Payments verdes.

## FAM-23 — repetição da pausa não reinicia a contagem

Repetir a pausa depois do fim pago substituía `pausedFrom` pelo dia atual e adiava o lembrete.
Agora a âncora persistida permanece; repetir30 mantém a data e trocar para60 usa a mesma âncora.
RED real→GREEN SQL5/26; unitários da pausa e HTTP do roster19/76. As duas asserções antigas
`.rejects` da prova PG foram trocadas por await/resultado explícito: Bun1.3.11 travava nelas,
escondendo a prova de posse/token. Não foi relaxado timeout, CHECK ou regra da plataforma.

## FAM-24 — retorno familiar factual, sem confundir recorrências avulsas

RED de produtor confirmou uma biblioteca recorrente, sem base familiar, oferecida como
pausável. O RED dirigido do domínio também confirmou assinatura não-base suprimindo o lembrete.
Extra coterminal isolada hoje é cobrança única: não atribuir a ela o trigger do produtor. A correção em preparação distingue a base, usa familyId
factual e consulta pedidos/financiamentos/períodos atuais, inclusive anual à vista e crédito
integral, sem transformar bolsa em compra ou criar PAID fictício. Lista truncada por email não
prova ausência; versão antiga, estorno incerto ou fonte indisponível devem adiar o lembrete.


FAM24 integrada de156f13f3c comoab590661a, sem DDL. A coordenação unificou o export do witness
com a cerca36, preservando uma única fonte de versões. Novo RED SQL da revisão: saída retornada
`not_active` era lida como encerramento só pela data. Agora essa resposta sem linhas é ignorada
como prova de corte, e contradição vai para indisponibilidade. Provas repetidas pela coordenação:
PG12/33, contratos/HTTP/worker29/163, sem falhas; incluem Gateway/Funnel/Payments TCP e bancos
reais, dono financeiro distinto do cliente da borda. Auth/Members/Messaging/Efí são limites
explícitos dessa prova. A nova prova SQL entrou nas duas listas canônicas de CI.

## FAM-25 — um calendário para base e extras do mesmo pedido

A entrega remota cf6ebea4c (primeiro mês por crédito integral) foi preservada no merge dd91a44f4.
Novo RED SQL: a base usava a data do crédito aplicado, a extra usava a do pagamento e os términos
não coincidiam. O planejador passa a usar o financiamento completo do grupo base+extras da mesma
compra/duração. Bibliotecas e oficinas não entram; ciclos, renovação agendada e coterminalidade
existente mantêm seus caminhos. Valores, paidAt, fundings e snapshot permanecem factuais.

Se já houver qualquer operação — inclusive pendente, pois um ACK pode ter se perdido —, seu
período não é movido. Divergência retém somente a entrega ainda faltante para revisão. Não
recria direito já entregue. Correção578f01bec, revisão independente sem bloqueador;82 testes/
603 verificações PG e13/70 de regras, sem falhas. Members é dublê nessa composição; o caso
purchase_component dele pode aceitar vigência desalinhada, por isso não foi alegada uma
recusa inexistente na fronteira real. A correção nasce no dono do planejamento.

Limite da entrega do mês zero: o período de um mês sem cartão/recorrência não é uma assinatura
automática. O PDF exige regularização se não houver meio válido e aceite; o caminho com mandato
válido e renovação automática após o mês zero continua pendente. Não anunciar esse caminho
como entregue apenas pela ativação sem cobrança. Não houve pagamento fictício ou bônus.

## Evidências adicionais e CI

Contratos comerciais dirigidos (preço, proporcionalidade, benefícios, cotação, anual e pausa):
73 testes/360 verificações; complemento do mês zero81/305. Entrega de aparelho:13/49, com
servidor/UI sobre dependências declaradas, sem novo achado confirmado; revogação real continua
obrigatória antes do redirecionamento. CI dd91: SQL9/9 verde, quatro grupos de tipos verdes;
Financeiro apontou só email opcional numa fixture de aviso, corrigida emd6b622c21 e PGfocal1/6.

CI1c77 já tinha ci/typecheck-0/typecheck-3 reprovados por fixtures antigas corrigidas. Foi
cancelada apenas essa execução comprovadamente reprovada para liberar o SHA corrigido; nenhuma
onda saudável de deploy foi interrompida. d6b622c21 está na staging remota com CI próprio em curso.
Auth em execução ainda é o deployment anterior: não confundir push com rollout aprovado.

## FAM-26 — aceite das regras antes de participar da comunidade

O PDF (página40) exige aceite antes da primeira participação. O fluxo entregue aceitava publicar
sem recibo. Correção isolada em andamento no Hub e no Família: versão/hash únicos no Core,
recibo do adulto atual e guarda transacional também em comentários, reações e edição própria.
Leitura, denúncia, remoção da própria reação e moderação não exigem aceite. Sem aceite fictício
para contas antigas. Migration Hub0033 integrada junto com o backend e a interface. Provas repetidas pela coordenação:
SQL12/61, contratos/BFF/Gateway/UI9/50, sem falhas; o wrapper UI roda quatro cenários DOM.
Auth e Hub reais; Gateway dessa prova usa headers declarados. A prova TCP entrou também nas
listas do CI, evitando que o banco fique silenciosamente fora da execução. Formatação corrigida
no arquivo de integração; a prova de navegador ampliada aguarda o CI, sem alegar execução local.

## FAM-27 — acervo administrativo completo

As listas do Admin terminavam nos200 primeiros registros de bibliotecas, atividades e materiais,
sem informar continuação. Correção em andamento: páginas limitadas, cursor com escopo e lookup
pontual, preservando os gates de autoria, materiais privados e publicação. Aumentar o limite ou
carregar tudo não resolve a causa. Design e reserva de arquivos registrados pela coordenação.

FAM27 integrada79340e18c→cf82a358e e browser600e60176→fe0a06c32. Repetição da coordenação:
PG6/176, UI/BFF14/108 e contratos5/139 verdes. Navegação até201 nas três listas e salvamento
com versão/SHA estão no roteiro de navegador preparado; execução real depende do CI e não foi
alegada localmente. Não houve DDL, fetch-all, novo direito, alteração de arquivo privado ou curso.

## FAM-28 — consumidor financeiro não é o nome do cliente da borda

RED de serviço e da composição Gateway real→Payments por TCP: a reserva e o início do crédito
funcionavam, mas a assinatura respondia400 se o Gateway re-assinava como consumidor diferente de
`funnel`. O guard da primeira cobrança confundia esses dois papéis. Removida apenas a suposição
do nome; continuam obrigatórios fonte PAID, estorno seguro, consumidor da fonte/reserva, pedido,
claim, cobrança, chave, valor e prazo exatos. A borda continua recusando outro serviço para as
rotas de crédito. Provas111 testes/531 verificações, sem falhas, incluindo reservar→iniciar→
cobrarR$100→aplicar→repetir sem nova captura. Repositórios e Efí são dublês declarados; o Gateway,
a autenticação HTTP e o transporte TCP do Payments são reais. Nenhuma cobrança real.

## Novo recebimento — saída anual

Remoto0a00874a5 incorporado emc6f682457: saída antecipada e devolução parcial por componente,
Funnel0036. Está sob revisão; o merge não é aceite da função nem da implantação.

## FAM-29 — devolução parcial também invalida a oferta de crédito do curso

A nova devolução parcial mantém o pagamento PAID. RED mostrou que o leitor ainda oferecia o
valor integral desse curso como crédito e o agregado permitia reservá-lo. Fatos e reserva agora
consideram devoluções parciais executando, pendentes, incertas ou liquidadas; só REJECTED é
recusa comprovada. A primeira cobrança repete essa conferência. A reserva antiga de troca de
plano também não pode reutilizar dinheiro comprometido numa devolução parcial. Nenhum PAID ou
valor histórico foi reescrito. Testes exercitam os cinco estados pelo domínio real persistido.

## FAM-30 — disputa da chave de devolução não aceita outro comando

Dois pedidos concorrentes com a mesma chave e valores diferentes recebiam sucesso depois de
um perder o CAS: a retomada consultava a chave vencedora sem comparar o comando. RED confirmado,
sem devolução dupla alegada. A conciliação agora verifica valor e motivo, inclusive após perder
o CAS. Mesmo comando conserva idempotência; comando divergente recebe conflito. Provas conjuntas
FAM29/30:57 testes/313 verificações em quatro arquivos, sem falhas; dois REDs antes dos ajustes.
O banco/provedor dessa prova são dublês declarados; nenhum pagamento ou estorno real.

## FAM-31 — retomada de saídas não prende o mesmo prefixo em falha

RED PostgreSQL com21 saídas: sem ACK do Members, toda volta selecionava as mesmas20; o item21
não era tentado. A seleção agora grava a tentativa na mesma transação, com SKIP LOCKED e ordem
estável, antes do RPC. Não marca liquidação, recibo ou conclusão; estado e endsAt permanecem.
Outro worker recebe linhas distintas e um processo reiniciado alcança o restante. Provas SQL2/23
incluem disputa de duas seleções e regressão da saída anual; unitários11/60 verdes. Sem DDL,
nenhum HTTP dentro da trava, nenhum estorno real.

## FAM-32 — coterminalidade não comprova base anual

O classificador aceitava toda extra de cobrança única coterminal como anual, embora esse formato
também exista na base mensal. Agora exige a definição anual factual do pai, na mesma família,
ligada à fonte entregue e ao mesmo término contratado. Compra no mesmo carrinho lê também o
financiamento do pai. Não infere anual por preço nem por dias restantes; base mensal e o mês
único financiado integralmente por crédito não entram. Fonte ambígua/ausente não autoriza.

RED puro→GREEN11/62; SQL2/26 inclui leitura real de contratos armazenados nas três modalidades e
regressão anual. Os contratos coterminais dessa prova são fixtures explicitamente armazenadas,
com schema/hash conferidos; não foi alegado um checkout/Efí real. Sem DDL ou devolução real.

## FAM-33/34/35 — autorização atual e retomada da saída

A revisão independente da entrega anual confirmou: headers de um JWT ainda vivo substituíam a
consulta ao papel/SID atual; o prefixo de100 fontes históricas podia esconder uma extra vigente;
a primeira entrega após mais de5 minutos de indisponibilidade ficava irretentável. Correção integrada bc4cecd17 e71f8ae5c6 na frente de identidade/Members. A retomada exige intenção durável autorizada, não
remoção da cerca de datas ou aceite fictício de registros antigos. Funnel0038 reservada para o
recibo fechado do aceite. A coordenação repetiu a prova real Auth/Gateway/Funnel/Members
em3bancos GUID:1/48 verde; também9/77 PG do Funnel e23/97 contratos/relógio. O encerramento
Members passou5/26, incluindo rollback dos grants e do ledger. Catálogo/Payments são dublês
declarados, nenhum estorno ou mensagem real. A primeira chamada retorna intenção requested
durável; o worker executa depois, sem manter sessão humana/RPC financeiro dentro da trava.

## FAM-36 — compra e saída da mesma família precisam compartilhar a cerca

RED PG confirmou nova compra aceita enquanto uma saída aguardava confirmação nativa. A aceitação
agora recusa esse estado antes de criar pedido, reservar crédito ou cobrar; replay conhecido fica
preservado. O witness familiar inclui também as versões das saídas. Prova inicial1/6 verde cobre
saída existente antes da leitura e surgindo durante o claim da cotação, sem cobrança extra.
O sentido inverso foi integrado com33–35: begin usa a mesma trava familiar e compara o witness
capturado antes dos fatos/aceite. A prova9/77 do Funnel inclui as duas direções; pendências e
renovações concorrentes não atravessam a cerca, e replays conhecidos continuam idempotentes.

## Regressões encontradas pelo CI — composição do acervo e do aceite

O CI d6b622c21 terminou reprovado só na contagem antiga de exemplos do Estúdio:191 exemplos,
incluindo os seis novos Jogo de Treino, eram comparados com185. A expectativa foi atualizada;
a passagem de TODOS os exemplos e a lista exata dos dois acima do limiar continuam obrigatórias.
Prova focal17/235 verde. Não mudou a implementação do editor nem seu limiar.

O SQL Hub26972f413 apontou a expectativa do recibo de exclusão sem a nova categoria de aceites;
os tipos apontaram dez acessos a JSON unknown em fixtures. Agora os contratos são parseados e
a exclusão declara a categoria nova, sem remover testes. Regressão20/104 em seis arquivos,
sem skips, com bancos GUID próprios; wrappers anteriores com variável ausente foram apenas
diagnóstico de harness, não aceite SQL. Biome45 arquivos verde. As fontes reais do Mural V2
entraram explicitamente no CI e receberam a variável de teste que antes as deixava ignoradas.
O deploy continua sem aceite enquanto o SHA integrado não passar e estiver de fato implantado.

## FAM-39 — disputa da chave da mudança recorrente

O remoto f084282a2/b057e4c61 foi incorporado em5e18e8368: alteração do valor da mensalidade e
componente da extra por ciclo. O novo serviço também aceitava a chave vencedora com outro valor
após perder o CAS. RED controlado com os dois snapshots iniciais confirmou dois aceites; o
catch agora compara valor e descrição da intenção antes de conciliar. Prova17/54 verde no
arquivo inteiro, sem mudança real na operadora. Um primeiro harness prendia a confirmação em
vez da reserva: foi corrigido para a versão inicial factual antes de qualificar o RED.

## FAM-40 — executor de alteração recorrente precisa ser único

RED confirmou que uma repetição podia enviar outro PUT e confirmar a alteração enquanto a
chamada do primeiro executor ainda estava pendente. Uma alteração seguinte podia então disputar
o valor com essa chamada antiga. Correção integrada43fcbd730: execução durável única por CAS por intenção,
sem repetir PUT incerto, SDK singleAttempt sem retry5xx/rede/401 nesse caminho, confirmação
só após ACK persistido e leitura do valor, mantendo revisão quando não há prova. A coordenação
repetiu48 testes/128 checks de serviço/domínio/SDK e13/53 PG(compostos com funding), sem falhas.
EXECUTING abandonado por crash e ACK que não commitou continuam bloqueados para conciliação
operacional explícita: preço e tempo não provam ausência de efeito. Nenhum PUT financeiro real.

## FAM-37 — aviso anual precisa respeitar encerramento efetivo

A entrega de saída anual não atualiza o período histórico de fulfillment. A fila de avisos
continuava tratando esse período como vigente;200 encerradas ainda podiam esconder a vigente201.
Também faltava rechecagem depois de obter contatos. RED PG0/3 confirmado pela frente. Integração
612d70e79→d3bf6c580 filtra antes do LIMIT e consulta o claim original antes de enviar, sem renovar
lease. Extra encerrada isoladamente e `not_active` não cortam o aviso da base; fonte/corte
precisam corresponder. Erro SQL não confirma envio. A coordenação repetiu27 testes/129 checks
nos dois arquivos, sem falhas; contatos/Messaging são dublês, não houve SMTP ou provedor real.

Prova adicional da integração financeira: PostgreSQL Payments8/28 verde para funding e novo
valor recorrente recebido. Esse resultado não aprova a concorrência40 ainda em correção.


## FAM-41 — devoluções parciais liquidadas entram nos indicadores de caixa

As leituras financeiras ignoravam SUCCEEDED parcial porque o pagamento permanece PAID. A projeção
agora soma os fatos nativos liquidados no PostgreSQL, conserva a coorte/receita bruta e a data de
cada saída, e limita o estorno integral ao restante (sem somar parcial + integral além do pago).
PENDING/UNKNOWN não são caixa liquidado; presença malformada falha explicitamente em vez de virar
zero. Contas de teste e filtros de público/oferta continuam aplicados. A coordenação repetiu os
9 cenários SQL/70 verificações em banco GUID próprio, sem falhas. Isso não é escrituração fiscal.

## FAM-43 — retirada de extra mantém a autorização original até a transação terminar

O remoto683d308ab/b01a21f5f foi integrado sem substituir a revisão. RED real no PostgreSQL
confirmou: a retirada esperava a trava da família; depois de a conferência de autoridade vencer,
a transação ainda mudava a extra para leaving. A fonte Auth agora é mantida em capacidade privada
obrigatória, incluindo tempo do RPC e orçamento original de dois segundos, conferida em cada
fronteira SQL e antes do commit. A leitura também fecha após o store, inclusive na porta da conta.
Nenhum RPC ocorre dentro da trava. O teste usa Auth/Payments dublês declarados e banco real;
não representa uma alteração de mensalidade na Efí. Provas e aceite integrado serão atualizados
após as verificações do SHA composto.


## FAM-44 — extras vigentes não podem sumir atrás das cinquenta históricas

RED PostgreSQL: cinquenta linhas encerradas ocupavam todo o limite, escondendo a extra ativa
na Conta. O filtro nativo agora elimina as encerradas sem período pago futuro ANTES do limite;
a encerrada com fulfillment ainda vigente continua visível. O limite do contrato é conferido
com sentinela51; inventário inconsistente acima dele responde indisponível, sem lista truncada
plausível. Não se aumentou o limite para encobrir o problema. A regressão composta dos pedidos
familiares passou91 cenários/715 checks, incluindo43 e44; a conferência final da sentinela é
registrada no log focal. Histórico armazenado da prova é fixture nativa, não pagamento real.

## FAM-45 — a Conta não anuncia a retirada antes da confirmação financeira

A nova interface dizia “não renova mais” e o toast anunciava conclusão no retorno leaving, que
significa pedido durável ainda aguardando Payments/Efí. Agora esse estado informa confirmação
pendente; joining com leaveRequestedAt também mostra retirada solicitada, sem convidar a repetir
ou anunciar inclusão. Só ended permite a frase definitiva. O período pago permanece visível.
BFF+UI:12 testes/98 checks verdes. A prova local usa transporte simulado; não prova mudança de
fatura na Efí. O tratamento de uma cobrança já emitida/próxima do ciclo continua exigindo aceite
operacional do fluxo de extras; mensagens honestas não substituem essa prova financeira.


Revisão independente de43–45: dois argumentos de matcher acidentais corrigidos emfd284e302;
a fonte Auth podia ter validUntil menor que2s, então remainingMs agora é obrigatório no port e
vem do prazo real do atestado, incluindo o RPC. A cerca SQL usa o menor dos dois orçamentos.
A prova de constraint diferido revelou que um erro só depois da transação não desfaz o efeito;
as verificações diferidas são executadas dentro do statement budget antes da guarda final.
RED reproduzido com estado leaving já persistido; GREEN3/22 PG e27/127 contratos/adapter. O delay
só existe no trigger temporário do banco GUID de teste, retirado no finally; não foi introduzido
atraso ou timer de permissão na plataforma. Copy REVIEW também deixou de pressupor “nenhuma
mudança”: a equipe confere o resultado, que pode estar incerto no provedor.


## FAM-38 — atribuição de estorno e ajuste do bônus da primeira base

Bloco1 integrado2e6de0973: a cobrança PIX única guarda a alocação imutável do caixa por componente;
o Payments resolve papel/valor/hash da fonte, sem confiar no motivo ou num papel enviado pela tela.
Recibos novos são V2 qualificados; V1 não recebe atribuição inventada. Guard0042 protege o mapa e
o histórico contra escritores antigos. Eventos próprios de parciais usam o ID do outbox, sem
simular estorno integral e sem perder a segunda parcial/transição. Fonte privada factual é mínima,
completa, com orçamento original e consumidor financeiro distinto do chamador. Revisão independente
somente leitura não confirmou novo defeito. Root repetiu14/98 SQL(composto com41) e12/55 contratos.
O novo guard impede gravar fixtures corrompidas; o teste41 agora semeia APENAS legado inválido no
GUID com trigger temporariamente suspenso e restaurado ANTES das leituras reais. Produção mantém
sempre o guard. Bloco2 Referrals/ledger/visão integrado depois em17b15aac8, com correção adicional58 eme28e4c008.
O primeiro bloco isolado nunca representou autorização de venda/pagamento do bônus. Guia próprio
e provas finais ficam nas seções38/58 e em bonus-e-devolucoes.md.

## FAM-47 — janela temporal não se reabre com ajuste do relógio civil

Revisão independente: os três contextos novos da saída anual mediam apenas Date e podiam reabrir
após uma falha temporal. RED0/7 confirmou extensão/reabertura. Integração71f8ae5c6 mede tempo
monotônico desde antes do RPC, combina com o prazo civil original e fecha permanentemente após
expiração/retrocesso. Não há relógio público novo, lease rearmável ou takeover. Prova23/97 de
contratos e9/77 PG do Funnel verdes. Na integração também se reproduziu a expiração durante
constraint diferido: resposta503 após COMMIT não revertia fontes/aceite. As verificações diferidas
agora rodam antes da guarda final, sob orçamento e rollback; Members5/26 inclui before+deferred,
com grants/períodos/recibos intactos na recusa. O trigger de falha só existe no banco descartável.

## FAM-48 — falha nos inscritos não pode confirmar publicação do pagamento

O handler antigo enfileirava o dono e engolia erro da busca dos demais inscritos; o outbox era
confirmado sem chegar a Referrals/Fiscal. Isso também atinge as aquisições e devoluções integrais
da proposta. RED0/2 reproduzido. Agora o erro mantém a mensagem publicável; a entrega já criada
ao dono é deduplicada quando a busca volta, e cada inscrito recebe uma única entrega. O handler
novo das parciais foi preservado. Prova4/11 verde, serviço/publisher reais sobre repositórios
simulados, sem fornecedor financeiro ou mensagem real.

## Limite de ativação — operação fiscal após devoluções parciais

O limite inicial de um consumidor restrito a paid/refunded foi superado: o código atual também
consome `payment.partially_refunded` e relê o valor financeiro atual. As correções70/71/API72,
integradas e qualificadas abaixo, persistem o XML antes do envio, preservam o valor/payload já
alocado, recusam DTO parcial ausente/incoerente e oferecem ajuste explícito ao líquido pelo fluxo
de substituição. O código desses caminhos não permanece pendente.

Estorno parcial continua distinto de refunded integral; não cancelar toda a nota por esse atalho.
O resultado financeiro não prova, por si, a correção/cancelamento da NFS-e. A ativação ainda exige
orientação contábil, responsável e roteiro por pagamento, tratamento dos legados em conferência e
conciliação com o provedor. Testes locais de API/PG/assinatura não são emissão na prefeitura,
norma fiscal ou aceite contábil; domínio, oferta vendável e aceites humanos mantêm seus gates.


## FAM-46 — a visão de saída usa elegibilidade e histórico completos

Quatro REDs nativos confirmados:200 bibliotecas não anuais ou200 saídas antigas escondiam a base
anual201; uma saída além do histórico mostrado voltava a oferecer a tupla principal ou uma fonte
encerrada junto com a base. Integraçãof42997c13 percorre keysets com microssegundos na mesma RR e
janela original e exclui saídas comprovadas de TODO o histórico antes do limite. O201º elegível
recusa explicitamente, sem aumentar o cap nem truncar resultado plausível. O histórico exibido é
rotulado como até200 mais recentes e não decide elegibilidade. Root repetiu5/9 PG sem falhas.

## FAM-49 — sessão da Conta revogada não pode continuar mudando cobrança/benefício

O remoto31ca71cb4 (merge4e8f3f2da) acrescentou autorização do crédito à mesma porta JWT da Conta.
RED atual Auth PG+Login JWT+Gateway+Funnel confirmou: SID revogado ou usuário suspenso, com token
ainda válido/recente, alcançava list/leave. A fonte OwnRegular já recusava; a nova porta não a
consultava e validava só o carrier. Família/billing e store dessa prova são dublês positivos,
nenhum Payments. Correção das ações de extras/crédito integrada emd3eb2c795: capacidade nominal atual
obrigatória, ligada à conta/SID/comando e propagada por SQL, locks e constraints diferidas, sem
rearmar prazo nem substituir a fonte por boolean. Root repetiu6/61 Auth+crédito SQL e36/153
contratos. A extensão do atestado OwnRegular ao consumidor Referrals foi exercitada com HMAC
pelo Gateway e Auth reais:2/54, incluindo fonte recusada e consumidor não autorizado403.
O remoto6f07/eb66 acrescentou depois a criação/acompanhamento de assinatura. A extensão49 a
essas ações entrou em09ef8c53b: antes do aceite durável, a sessão atual vale até o commit.
Execução do pedido já aceito conserva hash e idempotência próprios. Root compôs o HTTP e
qualificou105/807 SQL+46/230 contratos, conforme seção integrada abaixo; CI final ainda pendente.

## FAM-50 — revogar autorização de crédito não desautoriza pedido já aceito

A nova Conta dizia que o crédito “volta a ser só seu”, embora pedidos já aceitos preservem o
consentimento da aquisição. O texto agora distingue autorização para novos pedidos dos aceites
anteriores, no estado, na confirmação e no retorno da ação. Nenhuma reserva ou crédito foi
apagado. BFF/estado/UI9 testes/100 checks verdes. É correção da explicação do contrato existente,
sem mudança de regra financeira ou nova cobrança.


## FAM-51 — extras da compra inicial precisam ser individuais e renovar pelo inventário

RED confirmou duas falhas: uma quantidade2/3 virava um único componente não removível por
criança, e extras mensais da contratação inicial não criavam riders, continuando na renovação
original mesmo após a retirada. Integração52b3f1d99 divide os componentes na cotação canônica,
qualifica cada tupla oferta/revisão/produto no claim e cria as linhas iniciais pelo ciclo factual.
O valor recorrente retira as extras originais antes de somar as linhas ativas, sem duplicar as
incluídas depois. Uma retirada conserva o período pago e só interrompe sua própria renovação.
Prorrata nova por criança arredonda cada linha e soma; não reescreve quote antiga aceita. Sem DDL.
Provas da frente: Catalog37/188, Funnel10/124 e unidades70/350; Auth/Payments/Members dublês
explicitados. Revisão independente sem defeito novo; composição com49 qualificada em105/807 SQL abaixo.

## FAM-52 — aceite de termos não pode sobreviver à troca de cotação

A tela nova de assinatura mantinha o checkbox marcado ao trocar extras ou recotar por vencimento.
RED2/2 reproduziu a associação indevida do aceite anterior aos novos termos/preços. A marcação
agora se liga ao quoteId mostrado e é retirada ao começar nova cotação. Sem nova confirmação,
nenhum pedido é enviado. BFF/UI18 testes/131 verificações verdes; transporte de teste simulado,
sem cartão, Pix ou cobrança reais.


## FAM-53 — checkout aceita o aceite de cada criança extra

A composição da cotação individual51 com a tela nova deixou o request limitado a dois aceites.
RED2/2 no BFF confirmou400 para base+2/3 extras, sem chegar ao pedido. O limite agora acompanha
1+FAMILY_EXTRA_PROFILES_MAX, mantendo uma aceitação por componente e a conferência nativa da
cotação, sem agrupar extras. A resposta do pedido já admitia esses componentes; não foi alterada.

## FAM-54 — acompanhamento recupera falhas temporárias

Depois de uma consulta bem-sucedida, um503 deixava o estado antigo visível e interrompia o
polling, sem mostrar o erro. RED reproduzido. Cada consulta concluída agora agenda a próxima
quando o pedido ainda pode mudar, inclusive depois de falhas repetidas. A tela informa a falha
e identifica os dados da última confirmação. Falha da primeira consulta não oferece novo pedido
como solução para resultado desconhecido. Não se inventa pagamento confirmado por timeout.

## FAM-55 — pagador/cartão e ACK tardio ficam presos ao adulto que iniciou

RED confirmou que trocar viewerId conservava o pagador anterior e que um ACK recebido após
unmount alterava a URL para o pedido da conta antiga. O estado da tela é recriado pela identidade
da conta; operações assíncronas não apresentam resultados nem mudam URL depois de desmontar.
O servidor mantém x-sz-viewer e a fonte atual49. Isso não tenta cancelar um pagamento já aceito.

Composição53–55:23 testes/304 verificações BFF/UI verdes. Transporte simulado; não é prova da Efí.
Revisão51 independente não encontrou novo defeito no recorte financeiro (somente leitura). Root
repetiu Catalog4/27 e Funnel3/37 em bancos locais GUID, inclusive extras iniciais+coterminais.

## FAM-56 — cadastro novo precisa preparar a família antes de cotar

Revisão da nova entrada429a51ee5: register/login e boas-vindas não criam família, enquanto a
cotação exige família ativa com manage_billing. Sem o passo explícito, a nova conta fica presa
no409. Correção em andamento: ausência comprovada permite preparar a família pelo writer Auth
já existente; GET/SSR não cria família e indisponibilidade/ambiguidade não significam ausência.
Nenhuma flexibilização da autoridade de compra foi aprovada.


## FAM-57 — cadeado distingue cancelamento mensal e término anual

Remotofe6d4771c preservado no mergef4d54bb87. A tela nova do pacote dizia, para todos os planos,
que cancelar pela Conta conservaria o período pago. Esse controle é da renovação mensal; a
saída antecipada anual tem outro cálculo/fluxo e ainda não tem aceite de autosserviço. O texto
agora distingue interrupção mensal, término anual sem débito automático e ajuda para saída
antecipada, sem prometer botão inexistente nem suprimir a política de devolução. A lacuna de
autosserviço anual permanece gate de abertura, não foi mascarada com implementação fictícia.
Pacote/ferramentas/continuidade36/137 verdes; Mural5/23 isolado verde. A primeira execução conjunta
teve timeout de import do Mural após5s; não se aumentou timeout ou suprimiu teste para aprovar.
A repetição isolada concluiu em897ms. Nenhum estado de compra ou acesso foi alterado pela copy.


## FAM-58 — constraints posteriores ao guard não podem gravar bônus após a janela

A revisão independente confirmou novo RED no bloco38: sem desligar guard ou timeout,900ms antes
do INSERT e900ms numa constraint posterior aos guards reais ultrapassaram o JWT original1500ms,
ainda dentro da fonte Payments2000ms. A aplicação respondeu indisponível, mas `paid`/26000 e o
recibo tinham commitado. A correçãoe28e4c008 força todas as constraints sob budget antes da guarda
final interna, sem afrouxar0018. O delta inclui isolamento GUID dos dois novos testes: a primeira
composição completa falhou63/4 por fatos nativos que contaminavam helpers legados, não por um
motivo para enfraquecer a checagem de contexto financeiro. A coordenação repetiu o full Referrals na mesma base externa:70 testes/427 verificações
verdes, incluindo os dois arquivos novos em GUIDs internos e o tail diferido. O URL-base não
recebe os dados/triggers dos novos testes.

## FAM-59/FAM-60 — fechamento manual da mensalidade precisa preservar executor e sessão

Remotob3c1c8cff recebido depois do snapshot anterior; ainda em revisão. A decisão TEAM_RESTORED
podia liberar nova intenção enquanto o executor original UNKNOWN continuava incerto, usando só
o valor observado como prova. A rota também confiava apenas no ator/papel do JWT. A correção
está reservada à frente de identidade: UNKNOWN/EXECUTING continuam bloqueados; confirmação
exige ACK durável do executor e fonte da operadora; restauração não inventa NOT_SENT. Todo ato
novo exige administrador regular atual, vinculado à operação/comando até a transação, usando a
fonte Auth existente. Nada foi conciliado ou alterado na Efí durante a revisão.

## Qualificação integrada49/51 e correções de integração

A extensão da sessão atual49 à assinatura entrou em09ef8c53b. HTTP da coordenação passa a mesma
capacidade obrigatória para quote/order/status. O aceite durável do pedido exato ocorre sob essa
janela e compartilha a transação, hash e chaves existentes. Execução financeira posterior é do
pedido aceito; não alonga Auth2s para45s nem cria cartão persistido. Crash antes do send continua
exigindo reenvio explícito do mesmo corpo. Root repetiu105 testes/807 verificações PostgreSQL,
incluindo bloqueio/deferred, sessão Auth atual e toda a bateria de pedidos;46/230 contratos HTTP.

O CI antecipado779 identificou tipos na composição (Location DOM importada indiretamente pelo
Catalog, Headers sem DOM.Iterable, array readonly e fixtures antigas). Corrigidos com contratos
estruturais, Headers.forEach e dados explícitos, sem adicionar DOM ao backend ou casts de fuga.
A nova prova FAM36B deixava um pedido pendente no banco compartilhado: RED com o par36B+batch
reproduzido (lote5 seguido de2, esperava1); cleanup/relógio foram corrigidos, preservando o lote5
e a regra financeira.105/807 também cobre essa correção. FAM24 foi requalificada12/33 após o
novo aceite33, distinguindo fixtures históricas de writers atuais autorizados.

A fonte OwnRegular de Referrals foi agora exercitada com o cliente nominal real pelo Gateway
e Auth SQL/login reais: papel atual admin permite; papel retirado, SID revogado e suspensão
recusam.2/68 verificações após a extensão ao consumidor Payments, com resultado resolvido/negado
para os consumidores autorizados e403 para o outro. Rotas Gateway4/67 verdes. Ainda não se declara uma
única execução com Auth+ledger+operadora; efí/SMTP continuam ausentes das provas sintéticas.


## FAM-56/61/62/63 — família inicial e retomada sem criar cadastro em leitura

Correções integradas050b893c6/b0d46570b/3ad0f916f. A preparação inicial é explícita e atômica no
Auth, com sessão regular atual e o vencimento original do JWT, inclusive sob trava e constraints
diferidas. GET/SSR não cria família; ausência difere de falha/ambiguidade. A presença de uma só
família ativa também permite ao segundo adulto chegar à autoridade real de cobrança (62), sem
conceder permissão pelo estado da tela. Um pedido histórico válido abre diretamente (63), sem
forçar a criação de família só para consultar uma compra antiga. Auth/Gateway reais com SQL:
10 testes/39 verificações verdes; setup BFF/UI14/84; SSR real com fontes controladas3/46 e harness1/1.

## FAM-64 — resposta antiga não pode desfazer uma confirmação mais nova

RED reproduzido: consulta manual lenta de pedido pendente retornava depois de um polling já
confirmado, trocando a tela liberada por cobrança Pix. Sequência de consultas descarta respostas
anteriores, inclusive erros/finalizações; recomeçar invalida a consulta anterior. A guarda de
adulto também invalida retornos após a troca de sessão/desmontagem. Composição da interface:
39 testes/394 verificações em cinco arquivos, fontes HTTP controladas; não é cobrança real.

## FAM-59/60 — correção integrada, operação real ainda não aceita

Delta5390d4acd integrado89896a61e: fechamento só usa executor original durável; UNKNOWN não vira
NOT_SENT por coincidência de preço. Administração exige fonte Auth atual com SID/JWT originais,
ação e corpo vinculados, até a guarda final SQL após constraints. Provas da frente:20/87 PG e
171/639 contratos. O cliente nominal recebeu depois a prova Auth/Gateway real2/74 indicada na
qualificação08f; o leitor66 e a composição65–68/74 também foram repetidos, conforme seções abaixo.
Inventário de recibos históricos e operação produtiva não são inferidos dessas provas.
Nenhuma operadora real foi acionada.

## FAM-58 — testemunha SQL portável no CI

O CI reprovou três testemunhas que não alcançaram o bloqueio antes de terminar o polling, sem
indicar persistência incorreta na fonte atual. Delta2eac15a4f usa advisory lock dedicado e PID
bloqueado, em vez de contagem de polls/texto da consulta. A mesma prova acusa os três defeitos
no repositório anterior e passa na correção (3/17; full70/427 da frente). Repetição integrada
no CI ainda pendente; não aumentar timeouts ou declarar verde por teste que não chegou à trava.

## Recebimento dos lotes — registro histórico e fechamentos posteriores

Recebidos7e65689fa (fila de extras),697c34e56/5ce038a95 (devolução parcial/fiscal/bônus) e7ed8be17f
(trilhas editoriais). Naquele checkpoint,65–68 foram reservadas para autoridade atual, encerramento
com prova Payments, comando original e paginação. Esse bloco foi integrado em5a84ff1a2 e repetido,
como descrito abaixo; trilhas foram corrigidas em73, e Fiscal em70/71/API72. A colisão da migration
Referrals0017 com a sequência da revisão foi resolvida oficialmente em69, preservando a remota.
O recebimento não representou aceite automático dos lotes, nem estes fechamentos abrem venda.


## FAM-69 — um único cálculo de bônus por componente e migrations ordenadas

Remoto697c34e56 introduziu cálculo pelo total bruto e mutação de bonus_cents. Isso reduz o bônus
ao devolver só extras, e conflita com a imutabilidade/ledger38. A composição mantém um único
domínio financeiro qualificado: o novo evento payment.partially_refunded chama a mesma
BonusReconciliationService, que relê base/alocação/execução na fonte Payments. Não se reduz o
original, não se inventa estorno integral e nenhuma devolução real foi executada. Os eventos de
estado38 e liquidação remota coexistem; idempotência continua no ledger/recibo.

Migration0017_sad_sinister_six remota e snapshot foram preservados. As migrations de revisão,
ainda não implantadas, foram regeneradas oficialmente como0018_bonus_reconciliation e0019_guard,
com carimbos reais crescentes após a0017; SQL custom guard preservado. Não editar timestamps nem
aplicar a sequência antiga da branch review em ambiente. A coluna remota histórica permanece
inerte; a fonte atual usa coordenadas imutáveis/ledger. FullReferrals70/427 verde após a composição;
naquele checkpoint, a prova adicional do novo evento com ledger real ainda estava em andamento.
Ela foi posteriormente qualificada em71/433 (seção Qualificação cloud08f). Payments34/129 e
Fiscal46/117 eram as provas da composição inicial; a revisão fiscal posterior resultou nas
correções70/71/API72 e nas repetições integradas abaixo, sem aceite fiscal produtivo.


## FAM-70/71 — DPS durável e fonte financeira fiscal estrita

Revisão independente confirmou: uma DPS numerada/autorizada com ACK perdido poderia ter sua linha
reduzida após parcial e recuperar a nota antiga pelo mesmo ID como se tivesse o novo valor.
Correção integrada em b0d828a84: XML assinado persistido antes do envio e reuso byte-exato;
sem XML legado, recuperar prova ou manter conferência, sem remontar payload sob o mesmo ID.
Também confirmado71: campo ausente de parcial não prova zero, pois o produtor anterior já suportava
parciais. DTO agora recusa ausência e total devolvido acima do pago. O fechamento de código e
suas provas integradas constam abaixo; operação fiscal/contábil permanece um gate próprio.

## FAM-72 — ajuste fiscal só de valor precisa ser uma ação explícita

A rota/tela de substituição exigiam mudar cadastro/descrição para corrigir apenas o valor após
parcial. Admin agora oferece escolha explícita adjustToNetPaid, desmarcada ao abrir; não envia
centavos nem muda o comprador. Sem escolha/campos continua desabilitado. A API integrada confere
PAID, parcial liquidada e 0<líquido<nota, recusando sem criar se não houver redução. RED da interface
original1/1 reproduzido; composição inicial37/109 verdes (harness + NFSe), com HTTP controlado.
O fechamento posterior70/71/API72 inclui a API e a correção do BFF que descartava o flag, não só a tela.

## FAM-73 — trilha editorial preserva início sem aula concluída

Novo7ed8be17f perdia continueLessonId e mostrava Começar agora para a primeira aula já acessada.
RED2/1 na SSR real reproduzido; a página conserva a referência de Meus cursos e o cartão comum
oferece Continuar. Acesso atual continua obrigatório, curso fechado segue ao pacote e conclusão
não é inventada. Prova20/68 verdes em quatro arquivos; SSR3 casos com transporte controlado.

## Qualificação cloud08f e autoridade real59/60

SQL47460141618 e interfaces47460147256 concluíram verdes no SHA08f2546d0. Referrals71/433 locais
incluem novo evento de liquidação no consumidor e ledger real, extras sem redução indevida;
Payments lookup66 repetido7/29. Cliente nominal RecurringReviewAuthorityClient também exercitado
pelo Gateway HMAC e Auth/login/SQL reais, com papel retirado, SID revogado e suspensão:2/74.
Não confundir com uma execução composta de fornecedor real. Correções de tipos das fixtures
Auth/Funnel entraram em1dc2594a4; aguardam novo gate. Produção e venda continuam fora deste aceite.


## FAM-74 — a fila Payments também precisa alcançar o101ºcaso

A fila de extras68 não cobre a fila das assinaturas Payments. O produtor manual b3 cortava em100,
sem cursor; casos UNKNOWN retidos podiam esconder todos os seguintes. RED no produtor anterior
confirmou retorno100, sem avançar. Consulta agora paginada (50 padrão/100 máximo), cursor opaco
validado e ordenação imutável created_at/id com os microssegundos PostgreSQL preservados. Uma
leitura RR substitui o N+1. A fonte Auth atual vincula também a consulta normalizada; não se
reaproveita autorização de outra página. Rota rejeita duplicação/consulta desconhecida/cursor
torto antes de consultar dados. Sem aumentar limite ou fechar desconhecidos para alcançar a fila.

Prova nativa2/9:101 assinaturas UNKNOWN permanecem Review, todas alcançadas50+50+1, timestamps
no mesmo milissegundo; autorização de limite50 não vale para1. HTTP/motor111/480 verdes.
Admin/BFF paginados foram integrados em5a84ff1a2; ver fechamento65–68/74 abaixo. Isso não declara
CI completo nem integração com a operadora.


## FAM-70/71/API72 integradas e repetidas pela coordenação

ac8f014c integrado em b0d828a84. A coordenação repetiu88 testes/247 verificações de aplicação,
HTTP real Fiscal e adaptador de assinatura XML (chamadas de rede controladas),16/75 no PostgreSQL
privado, typecheck Fiscal limpo. A prova não enviou nota à prefeitura nem alterou pagamento real.
XML assinado é persistido antes do POST; retry preserva bytes/competência/valor. DPS legada sem
payload é recuperada por leitura ou fica para conferência; nenhum PDF/e-mail fictício é gerado.
Auditoria da parcial e confirmação da emissão são atômicas, também na substituta; falha forçada
reverte ambas. Fonte financeira não aceita campo ausente nem devolução acima do total como zero.

BFF72 também descartava o novo flag e retornava400 (RED qualificado). Rota e cliente Fiscal do
Admin foram corrigidos: passam apenas adjustToNetPaid:true, nunca valor/consumer arbitrários;
string/false/ausência não acionam ajuste. Composição Admin38/110 verdes; fixturesBFF/UI isoladas,
transporte de Gateway controlado. A APIFiscal88/247 cobre a validação financeira real desse pedido.

Fiscal entra no retorno antecipado SQL com banco próprio e modo obrigatório; o CI global já tinha
a pasta inteira e agora também recusa pular a prova se o banco exigido estiver indisponível.
O rollout deve concluir Payments (DTO explícito) antes do Fiscal e encerrar os workers antigos
antes da troca de versão; a versão antiga não conhece a guarda de payload alocado. Operação
produtiva, valores de clientes e prefeitura continuam fora deste aceite.

## Revisão independente74 e tipos da composição

Revisão independente do produtor74 não confirmou outro defeito: RR única, cursor com microssegundos,
mesma autoridade nominal da consulta e orçamento original. Identificou a continuação ausente
no Admin, posteriormente corrigida no mesmo bloco65–68/74. Payments typecheck local passou;
dois casos SQL2/9 e HTTP111/480.
CI global47461384716 encontrou ActClaim sem mode em duas fixtures Família, além do nome errado
em fake49. Foram corrigidos pelo contrato real, cobrindo suporte readonly/write,11/106 verdes.
Após ci obrigatório e typecheck-3 falharem, o restante desse run obsoleto foi cancelado; não era
execução saudável nem qualifica o SHA final. O run tipos08f terminou com os mesmos erros das
fixtures; run tipos671 também já tinha financeiro reprovado e foi cancelado. Não se cancelou
CI verde/saudável para publicar código. A composição final terá um novo gate completo.


## Recebimento contínuo9eca4a796/282ce5475 — bibliotecas e Atividades

Novo lote9eca foi integrado em9bb24d75d: catálogo parental, guia, sugestões, Members0254 gerada.
Kids282ce5475 chegou depois, com Para fazer, e foi incorporado; as correções posteriores incluem
1fc93ac53 e a composição6904a4691.
A revisão acompanha os novos lotes por orientação explícita da direção, sem transformar suas
publicações em aceite automático. Members76/77/78/81 foi integrado em4d48da6da e requalificado em
PG pela coordenação, conforme fechamento abaixo.

## FAM-75 — bibliotecas isolam também o adulto que fez o pedido

O novo BFF aceitava sugestão sem qualquer vínculo com o adulto que originou a tela; depois da
troca da conta, uma intenção antiga podia usar os cookies novos. RED sem viewer/de outro adulto
retornava200 e alcançava o Gateway. Agora as rotas novas exigem x-sz-viewer igual ao usuário regular
lido no servidor; é apenas cerca de intenção, nunca autorização ou substituto de Auth/licença.

A tela é isolada por adulto+filho, com invalidação síncrona de epoch e retornos após desmontagem;
lista/retirada antiga não atravessam a nova conta nem fazem consulta posterior nela. Guia respeita
o cancelamento também no retorno bem-sucedido. Testes reproduziram os dois retornos na interface
anterior, e a composição atual passou11/54 no Família e6/25 no BFF. Fontes de rede controladas;
backend atual da guarda/licença continua obrigatório e foi requalificado76/77/78/81 abaixo.
O complemento85 também fecha a troca de SID da mesma conta, além da troca de adulto75.

## FAM-65/66/67/68 e Admin74 — conferência atual, comando durável e filas completas

Bloco integrado em5a84ff1a2. A conferência de extras deixou de confiar somente nos headers de papel:
65 captura a própria sessão regular atual, SID e vencimento original, exige TEAM para ler e
ADMIN para aceitar a ação, e vincula finalidade e corpo exatos. A menor janela vale também na
espera das travas e até a guarda SQL após constraints, sem HTTP financeiro sob a trava.

66 separa consulta de execução: o encerramento lê o recibo Payments pelo comando COMPLETO
original (assinatura, chave, valor e descrição), sem pedir nova mudança, PUT ou execução na
operadora. Só `ABANDONED` com resultado original `NOT_SENT` correlacionado permite encerrar;
UNKNOWN, missing, legado sem resultado e fonte indisponível mantêm a extra em conferência.
O período já pago não muda. O writer também recusa prova financeira insuficiente, não apenas a UI.

67 preserva o comando financeiro original no recheck, sem repricing. O aceite administrativo
fica durável e imutável em `rider_review_acceptances`, com ator atual, ação, corpo e comando
financeiro; o worker recebe essa intenção aceita, não uma sessão humana fabricada. Legado sem
comando suficiente permanece em Review. As migrations oficiais Funnel0039/0040 incluem o
registro/guard de imutabilidade e permitem conservar o comando pendente em Review.

68 pagina a fila de extras por cursor com microssegundos, sem deixar os primeiros100 retidos
esconderem o101º. O complemento Admin74 propaga os contratos estritos de consulta e resposta
das DUAS filas (Payments e extras), mantém cursores independentes e oferece continuação real.
Erro na próxima página preserva os itens já conferidos; uma mudança UNKNOWN não é encerrada
para liberar espaço. A ausência de continuação no Admin, apontada na revisão independente74,
não permanece pendente.

Repetição da coordenação:109 testes/920 verificações no conjunto de pedidos PostgreSQL em três
arquivos (`.tmp/fam65-74-root-full-orders.log`); focal65–68,7/45 (`fam65-68-root-pg.log`);
unidades/HTTP/cliente28/120 (`fam65-68-root-unit.log`); Admin2 wrappers/2 verificações externas,
BFF e UI (`fam65-74-root-admin.log`). Os casos internos não devem ser confundidos com somente
duas operações comerciais reais.

Limites das fontes: o focal de papel/SID usa serviço Auth, login e PostgreSQL reais; outros casos
de trava/paginação usam capacidades sintéticas declaradas. A consulta financeira é fonte
controlada nesses cenários, e o cliente TCP/HMAC usa produtor de teste. A prova separada de
Payments66 e a fronteira Auth/Gateway real constam na qualificação08f acima; não se afirma uma
única execução com Auth real, aceite, worker e operadora real. Nenhuma cobrança foi realizada.

## FAM-76/77/78/81 — sugestões com prazo, continuação e progresso factual

Commit da frente376e70596 integrado em4d48da6da, somente Members; o contrato Core78 e os
consumidores foram compostos pela coordenação. Não foi alterada a migration0254.

76: o GET de sugestões retornava200 com JWT expirado e depois de uma leitura SQL que atravessava
o lease original. Agora exige o vencimento original e uma autorização atual `read_progress`
correlacionada ao mesmo ator/SID/perfil. Esse propósito não concede `organize_activities`.
Sugestões, fatos de tentativas e títulos são lidos na mesma RR cercada, com orçamento antes de
cada SQL e guarda até a resposta; guia e consultas posteriores à escrita também usam executor
cercado. A guarda atual não é inferida de vínculo financeiro, conta criadora ou sugestão.

77: um trigger diferido posterior à última guarda conseguia terminar o COMMIT depois da
expiração: caller503, mas sugestão e ledger persistidos. O writer agora força `SET CONSTRAINTS
ALL IMMEDIATE` sob o orçamento original e reconfere a capacidade DENTRO da TX. As provas de criar
e retirar prendem a fase diferida por advisory lock exato e confirmam rollback integral de
estado e recibo. Não é uma recusa somente depois de gravar.

78: o produtor real aceitava201 sugestões, mas os dois leitores mostravam apenas200 sem cursor.
Agora a página tem no máximo20, `hasMore` e `nextCursor` obrigatórios/coerentes, com perfil,
timestamp UTC6 e ID. A ordem existente DESC data/ASC ID foi preservada; a continuação parte da
última candidata varrida, não do último item visível. Página infantil toda filtrada por licença
continua avançável, sem virar prova de inventário vazio. Cursor de outro perfil, campos estranhos
e limites inválidos são recusados. Não há quota200 nem expansão de todo o inventário.

81: depois de51 atividades iniciadas, a primeira sugestão dizia `not_started` e a criança recebia
`attempt:null`, embora a tentativa existisse como `created`. A origem era a página GLOBAL50 de
tentativas. A projeção agora consulta somente os activityIds da página, no mesmo RR/budget:
estados DISTINCT reais do enum finito e última tentativa por perfil/atividade. Reaplica a função
pura `suggestionProgress`; não aumenta limite nem inventa estados ou conclusões.

A coordenação repetiu20 testes/297 verificações em cinco arquivos PG/HTTP
(`.tmp/fam76-78-81-root-pg.log`), incluindo201 publicações/sugestões pelo fluxo real, µs no mesmo
milissegundo,51 tentativas, revogação, retirada por segurança, espera SQL e constraints diferidas.
A frente isolada registrou também6/10 de unidade e Biome limpo nos nove arquivos entregues.
Members, PostgreSQL, migrations, autoria/aprovação, grants, tentativas e rotas HTTP são reais;
Auth é o dublê expressamente declarado do harness P1-11. Essas provas não qualificam Auth real,
aparelho físico, geração histórica ou a experiência completa no browser.

## FAM-79/80/82/83/84/85/86 — intenção, variante e documento nos consumidores

Correções Kids integradas em1fc93ac53; paginação e fronteiras do documento foram compostas em
6904a4691. O comportamento de UI não substitui a licença individual e a sessão/guarda atuais no
backend:

- 79: Para fazer descarta retornos do sujeito anterior, inclusive A→B→A, desmontagem e o intervalo
  entre render e effect, mesmo quando o transporte ignora abort. Continuar também é isolado pelo
  sujeito; falha ou resposta fora do contrato aparece como indisponibilidade, sem falso vazio.
- 80: `closed_pending_validation` aparece como **Aguardando validação**, sem anunciar conclusão,
  registrar XP ou alterar a decisão do servidor.
- 82: a SSR da ficha valida e preserva a variante preferida; preferência inválida ou sessão ausente
  não abrem a ficha. É preferência de navegação, não licença, material privado ou autoridade.
- 83: trocar o seletor não permite começar com o conteúdo da variante anterior enquanto a nova
  ficha está em voo. Começar só fica disponível para a variante efetivamente confirmada.
- 84: Para fazer, Continuar, Join e Start Kids usam `sessionFetch` canônico. A prova do documento
  acompanha o request; trocar a sessão de estudo entre abrir a página e agir recusa409 antes de
  chegar ao backend, mesmo que o perfil seja o mesmo. Não modifica o corpo financeiro/pedagógico.
- 85: Família publica a referência da sessão no layout e usa Boundary/`sessionFetch`; o BFF confere
  também o SID do documento, além do viewer75. Mesma conta com outro SID não reaproveita a intenção
  da página anterior nem chega ao Gateway. Isso continua sendo cerca de intenção, não fonte Auth.
- 86: o cliente compartilhado do player ainda usava fetch nativo em save/load e recebia409 sem a
  prova de documento. O transporte canônico foi aplicado: teste TCP pelo proxy real confirma o
  caminho positivo200 e a troca de estudo409 antes do backend, sem mudar projeto/corpo da operação.

Provas locais da coordenação, sem somar wrappers como se fossem os casos internos: Kids40/143
em quatro arquivos de UI (`.tmp/fam78-84-root-kids-ui.log`); HTTP/proxy interno4/23
(`fam84-86-root-http.log`); SSR2/5 com dependências controladas e processo isolado
(`fam82-root-ssr.log`). Os wrappers correspondentes passaram2/2
(`fam78-86-root-kids-wrappers.log`). Família UI12/71 (`fam78-86-root-parent.log`) e BFF8/30
(`fam78-86-root-bff.log`) incluem continuação até a201ª e recusa do SID antigo.

Componentes/SSR/BFF e o roundtrip HTTP foram executados; fontes Gateway/backend, cookies/JWT de
teste e parte do router são controlados conforme cada fixture. O proxy real não transforma esses
cenários em login Auth real ou teste de browser/aparelho em produção. Os fechamentos acima são
locais e limitados ao código integrado; não declaram CI aprovado, deploy ou autorização de venda.


## FAM-87 — duplas parentais conservam o documento e a vida da tela

A revisão independente encontrou o caminho legado das duplas sem a prova da sessão. Reprodução
HTTP real pelo BFF: as quatro rotas chegavam ao Gateway controlado com cookie de outro SID.
O factory agora exige Request, viewer e SID em opção/criação/lista/retirada, sem alterar a fonte
da guarda no Members. O portador parental legado e a leitura de suporte continuam tratados
explicitamente; suporte não recebe permissão de criar/retirar. No Família, o viewer vem da SSR,
`sessionFetch` leva a prova original e cada vida da tela cancela e descarta leituras e ACKs antigos.
Falha de leitura não aparece como lista vazia. O convite aponta corretamente para Kids > Atividades.

Delta eb29515b4 integrado em53236770f. A coordenação repetiu UI8/68, SSR via wrapper1/1,
BFF14/48 (inclui regressões das bibliotecas), HTTP interno4/44 e Kids27/100. As provas de upstream
são controladas; HTTP/TCP/BFF/carriers assinados são reais, não Auth/guarda implantados.

Uma segunda revisão identificou a desmontagem total entre commit e cleanup passivo. O teste
anterior desmontava por RTL/act e só depois entregava o ACK; não provava esse intervalo. Root
acrescentou uma prova no layout da tela seguinte: antes da correção o sinal continuava ativo;
com cleanup síncrono por useLayoutEffect ele já está abortado, e nenhum GET novo é disparado.
A bateria passou9/70. Não foi acrescentado método de teste ao código do produto.

## FAM-88 — leitura parental de duplas conserva a autoridade até a resposta

Código integrado em `c4552c3c1`, a partir de `aa3b84d56`. A lista de duplas agora captura o
vencimento original do JWT ANTES da consulta Auth, admite somente `read_progress` correlacionado
ao mesmo ator/SID/perfil e conserva a menor janela. Sessões, participantes e revisões são lidos
com a mesma transação RR e `beforeSql`; a conferência final também ocorre após o término da TX.
Não há sessão Study fabricada nem guarda derivada de titular financeiro ou criador histórico.

A coordenação repetiu **18 testes/78 verificações**: PG12/45 em
`.tmp/fam88-root-guardian-read.log` e probe nativo6/33 em `.tmp/fam88-root-native.log`. O primeiro
grupo cobre dupla preenchida, JWT vencido, lease Auth/JWT durante espera SQL, projeção final,
timeout real, ausência de efeitos e expiração entre a TX e a resposta. Nesse harness PG, Auth
continua sendo dublê explicitamente declarado.

O segundo grupo usa dois bancos GUID, `LoginService`, JWT assinado/verificado, SID persistido,
fonte de guarda Auth, Gateway e Members/PG reais, com tráfego TCP. O hasher de SENHA é o
`fakeHasher` de teste da fixture, e a chave de assinatura/issuer/audience são sintéticos: a prova
não qualifica o algoritmo de senha ou credenciais de produção. A autorização não é um frame Auth
inventado; lê contas, sessões, permissões e revogação persistidas. O responsável B é distinto do
criador A. Há casos de leitura/guia/sugerir/repetir/retirar, headers forjados, retirada da permissão,
SID revogado e indisponibilidade Auth sem novos efeitos.

Limite da composição: a lista de DUPLAS no probe com Auth real está vazia; a projeção de dupla
preenchida e as esperas SQL estão no grupo PG com Auth dublê. Grants e contas são dados locais
sintéticos, sem compra, avaliador, R2, operadora, login de criança ou geração histórica
qualificados por essa prova. A revisão independente somente leitura não encontrou novo defeito
confirmável no recorte88, nem erro claro de índices opcionais/interop; não substitui CI completo.
O fechamento88 é de autoridade/prazo, não de inventário completo da lista.

## FAM-89 — reprodução inicial do corte em 50 (registro histórico)

**Estado na reprodução inicial, superado pelo fechamento abaixo.** A coordenação criou51 duplas abertas pelo fluxo
real, mas pai e criança receberam somente50, sem cursor. O limite herdado do leitor continuou
presente após88; a paginação de sugestões78 não cobre duplas/convites. Não tratar a ausência na
primeira página como inexistência, nem retirar duplas para alcançar as seguintes. Ainda faltam
o delta e as provas de continuação completas; nenhum fechamento de código ou aceite é atribuído89
neste registro.

## CI de67d e correção de inferência das fixtures87

No SHA `67d01c20b`, SQL terminou verde nos11 grupos, interfaces nos dois jobs, e os gates de
imagem Auth e SSH também ficaram verdes, conforme apuração da coordenação. São resultados
daquele SHA e de cada gate; não qualificam automaticamente as alterações posteriores.

Tipos e CI global falharam na inferência do novo `pairs-current.test.tsx` de87. A correção
`e62bfb641` tipa as fixtures e os controles de retirada pelo contrato real, sem mudar o produto
ou reduzir verificações. Repetição local UI9/70 (`.tmp/fam87-fixture-types-green.log`) e TSC focal
em cerca de5s, com zero erros (`.tmp/fam87-target-types.log`). Isso não é um resultado verde do
workflow global de tipos. Os jobs restantes do global foram cancelados após a falha confirmada,
não considerados aprovados nem usados como evidência de execução.

As correções posteriores, inclusive88 e a89 ainda em curso, exigem sua composição e gates
próprios. Esta atualização não encerra a revisão, não declara deploy concluído e não autoriza
venda, cobrança ou operação fiscal real.


## FAM-89 — correção integrada: duplas abertas depois do prefixo 50

51 duplas ABERTAS foram criadas pela API, com operações diferentes; não havia quota que
justificasse limitar o inventário. Pai e criança recebiam50, sem cursor, escondendo a primeira
atividade ainda acessível. O RED0/2 foi qualificado em PostgreSQL real antes de alterar o código.

Delta3f1b0f62c integrado em761f9c67f,20arquivos e nenhumaDDL. Há páginas20+sentinela, timestamp UTC6
lido diretamente do SQL e desempate porID. Cursor prende perfil e finalidade; continua sendo
navegação, nunca autorização. Pais conservam todo o histórico; a criança conserva o filtro
original de convites/participações atuais. Hidratação e títulos usam a mesma RR/budget, preservando
88 e a identidade Study original. Perfil/finalidade trocados e consultas estranhas são recusados.

O histórico no Família tem filtro explícito por qualquer filho do diretório, título/vazio dessa
criança e botão de continuação. Criar continua escolhendo duas crianças. Troca do filtro invalida
retornos inclusive A→B→A, sem recarregar um histórico antigo pelo ACK. No Kids, catálogo e convites
têm consultas/cursores independentes, com sessionFetch e prova do documento; o agregado home não
transporta outro inventário cru de duplas. Lookup de licença/join não depende da primeira página.

Revisão independente somente leitura não confirmou outro defeito. Repetições Root: SQL22/114
em quatro arquivos (paginação, guarda88, regressão das duplas e Auth/Gateway/Members real),
Study9/47, Família17/94, Kids50/180, BFF17/62 e Core/Gateway3/16. Wrappers/subprocessos estão
identificados nos logs, sem soma artificial como cobertura única. A checagem TypeScript focada
na fixture Família, com flags estritas herdadas e tipos Bun, terminou exit0 com heap limitado1GB.
Os bancos e processos locais foram encerrados; nenhuma migration ou dado de cliente foi alterado.

A inclusão explícita do probe88 nas duas matrizes SQL já está na composição325d9e252; o novo
PG89 entra pelo globtests/db existente. O navegador das duplas percorre51 itens por cliques;
passou nas duas rodadas de interfaces b65552664 e 6ea991d13. Tipos325d9e252 terminaram
verdes nos cinco grupos, antes do delta89. CI global e runtime da composição final seguem pendentes.

## Integração de materiais: R2 e configuração reais, sem novo achado de protocolo

A leitura da documentação oficial não confirmou incompatibilidade do checksum SHA256 do B5.
A coordenação fez também uma prova real, isolada, no buckettestes-privado: PUT correto200,
bytes alterados com a mesma assinatura400/BadDigest, conteúdo original preservado, DELETE e
HEAD404 confirmando limpeza. O preflight da origem real do Admin staging retornou204 e permitiu
PUT/cabeçalhos. CORS não precisou mudar; bucket de produção não foi alvo. A comparação derivada
entre Admin/Gateway confirmou a mesma chave HMAC sem exportar os segredos ou registrar os tags.

Protocolo, fonte e limites estão em[protocolo-r2.md](protocolo-r2.md) e nas evidências sanitizadas.
Não é login/Admin completo nem teste de arquivos grandes; não amplia os resultados de dublês
para toda integração. Não foram inventadas proteções alternativas nem alterados pagamentos,
notas, mensagens, variáveis ou produção.

## CI composto: permissão do retorno da pausa no Gateway

O CI global de `6ea991d13` passou nos quatro grupos de tipos, mas o passo de testes dos
serviços encontrou uma expectativa antiga no boot real do Gateway. Ela fixava somente as
quatro capacidades de comunicação do Payments; a consulta da base paga no retorno da pausa
acrescenta uma quinta capacidade, já coberta pelo fluxo financeiro.

A coordenação conferiu a rota e o consumer reais antes de ajustar o teste: segredo próprio,
somente POST, HMAC exclusivo do Payments, corpo limitado e destino Funnel. A reprodução
local apresentou 63 testes verdes e um vermelho. Com a expectativa corrigida e as novas
asserções de restrição, os 64 testes passaram, com 427 verificações. A regressão do Gateway
terminou com 514 testes verdes e 6.374 verificações; os dois casos que exigem Redis ficaram
explicitamente sem execução local. Não foi alterada nenhuma
permissão de produção para fazer o teste passar. SQL, tipos e interfaces daquele SHA estão
verdes, mas o CI completo permanece reprovado e não implantou serviços.

## Conferência adicional dos serviços: fixtures de combinados e saída antecipada

Antes de repetir o CI completo, a conferência sequencial encontrou mais duas expectativas
antigas. Elas foram reproduzidas e corrigidas no teste, preservando as recusas do produto:

- Hub: o cenário do seed tentava publicar no Clube adulto sem aceite dos combinados. Agora
  participante e administração recebem primeiro 409 `COMMUNITY_AGREEMENT_REQUIRED`, aceitam
  pelo endpoint HTTP e só então publicam. As verificações de isolamento entre públicos e
  de canal exclusivo da equipe continuam. Com a regressão dos combinados: 3 testes/39 verificações.
- Members: a borda da saída antecipada ainda recebia o comando V1. A fixture usa o envelope
  V2 e uma fonte sintética de intenção aceita, com os hashes canônicos e o prazo original.
  O port de persistência exige o objeto qualificado do serviço. Comando cru, campos extras,
  data inválida e hash divergente continuam recusados, sem segunda chamada de persistência.
  Com a regressão da entrega: 4 testes/66 verificações.

São provas de borda com repositórios/fontes identificados como dublês. Não substituem o SQL
nem qualificam cobrança ou aceite humano real. Nenhuma rota, permissão ou serviço do produto
foi alterado para acomodar essas fixtures.

## Qualificação do Kids: mocks de atividades contaminavam outros testes

Quatro arquivos novos registravam mocks parciais de Next Link, navegação e mascote no processo
compartilhado do Bun. As propriedades ARIA, os estilos e os marcadores da trilha eram descartados;
outros arquivos também perdiam os exports `usePathname`, `redirect` e `ZAPPY_SRC`.

A composição catálogo + botão Voltar reproduziu a falha: o link existia, mas perdia o nome
acessível. Os quatro corpos passaram para fixtures em subprocessos, com preload explícito
e uma única instalação de DOM por filho. Uma comparação automática com o Git confirmou que
casos e asserções ficaram iguais; só os imports relativos mudaram. O wrapper exige saída zero,
casos efetivamente executados e ausência de timeout. O filho tem deadline, encerramento próprio
e drenagem dos logs com tamanho limitado, para uma falha DOM não esgotar a memória do coordenador.

A composição corrigida de dez arquivos passou com 39 cenários e 150 verificações externas,
incluindo os quatro wrappers e as telas anteriormente afetadas. Os casos internos dos filhos
não são somados novamente como testes únicos. Revisão independente somente leitura não confirmou
defeito no delta. A regressão completa do Kids e os gates remotos ainda precisam terminar;
a execução global de 62e4d364e foi cancelada por estar superada por este defeito reproduzido.
SQL e tipos dessa versão terminaram verdes, sem implantação. Nenhum componente do produto,
regra de acesso ou timeout original dos casos foi alterado.

A regressão local completa após o isolamento terminou com 1.848 testes aprovados e um
timeout no cenário de abertura de oficina. Esse cenário passou isoladamente em 844 ms,
mantendo o limite original de 15 s. A bateria completa continua registrada com exit 1;
o focal não a transforma em execução aprovada. Os três timeouts locais do Família também
passaram isoladamente nos prazos originais. O relatório da conferência distingue esses
limites de máquina das recusas de contrato efetivamente reproduzidas e corrigidas.
O helper e os wrappers passaram na checagem TypeScript estrita focal (exit 0), e o Biome
dos nove arquivos passou. A composição final de dez arquivos foi repetida: 39/150 verdes.

## FAM-90 — o Mural da família não permite alcançar o 49º jogo

**Corrigido no código; CI e implantação finais pendentes.** No código publicado 5c68fae3a, o serviço pede 96 linhas,
deduplica e devolve no máximo 48; contrato, cliente e aba não têm continuação. Com 49 jogos
distintos qualificados, o mais antigo não aparece, e recarregar repete a mesma página.
Muitas republicações ainda podem ocupar a margem e esconder outros jogos distintos.

A correção cobre a mesma aba de ponta a ponta, mantendo o limite por página,
com deduplicação antes da paginação e identidade/autoridade atuais em cada leitura. Não
basta ampliar o teto. A revisão não recebe aceite final enquanto esse delta e seus gates
não estiverem integrados e qualificados. Na abertura, a constatação era por código e não
havia reprodução PostgreSQL; os resultados executados posteriormente estão descritos abaixo.

O delta congelado bf9ab69f6 foi integrado em f8d78dc4d, abrangendo Core, Hub, BFF e Família.
A página busca jogos distintos antes do keyset UTC6/ID e usa sentinela, sem quota total.
Cursor prende viewer e hash estável de visibilidade, sem nonce/clock do atestado. Mudança
de guarda devolve 409, limpa todas as páginas e permite reinício sem o seed antigo. Cada
leitura conserva a captura Auth original, a mesma RR, o orçamento SQL e os guards finais.

A coordenação repetiu PostgreSQL e regressões com 11 testes/43 verificações, incluindo um
probe Auth/Hub TCP em dois bancos próprios. A prova de 49 jogos/100 republicações e as corridas
SQL usam a fonte Auth de protocolo explicitamente declarada; o probe nativo não qualifica
sozinho toda a paginação, o login humano ou a fonte de nomes. Core/BFF e documento da biblioteca:
7 testes externos/42 verificações, sem somar novamente os casos internos do wrapper.

A revisão final da coordenação encontrou uma borda adicional: SSR novo com conteúdo igual
não invalidava ACKs porque a vida era identificada pelo JSON dos dados. A nova prova chega
à leitura do JSON, troca o objeto de seed por outro idêntico e entrega a resposta anterior:
RED 7 aprovados/um reprovado. A correção usa identidade do seed e geração por viewer/SID,
com guard por objeto e cleanup de layout. GREEN com a regressão do presenter: 15/42; TSC
estrito focal da interface exit 0. SSR sem prova regular local também omite o RPC familiar,
mantendo indisponibilidade; é fechamento de fronteira, sem alegar bypass Auth demonstrado.
Revisão independente somente leitura confirmou o ajuste. Nenhuma migration ou variável nova.

## CI da base 5c68fae3a: fixture do worker fiscal

Os tipos e as interfaces da base passaram. O CI geral encontrou uma expectativa antiga em
`emission-worker.test.ts`: seu override de `emitDps` descartava o segundo argumento, que leva
o `beforeSend` responsável por persistir o XML. Assim, a segunda nota ficava corretamente
agendada, sem XML durável. Além disso, a exceção injetada era tratada pelo serviço e não
exercitava o catch por item do worker, embora esse fosse o objetivo declarado do teste.

A fixture agora injeta a exceção inesperada na chamada do serviço para a primeira nota e
delega a segunda com seu claim original. Exige a sequência dos dois itens, a primeira ainda
agendada, a segunda emitida uma única vez e o XML persistido igual ao enviado pelo gateway
de teste. Datas distintas tornam a ordem determinística. Nenhuma regra fiscal foi afrouxada.
RED: 7 testes verdes/um vermelho; GREEN: 8/25. Pacote fiscal: 166 aprovados, 18 cenários de
banco não executados nessa rodada, zero falhas/519 verificações. TSC focal exit 0 e Biome
aprovados; revisão independente somente leitura não confirmou defeito no delta.

O CI global 47485685375 permanece reprovado, sem deploy. A rodada documental b0da0a686 foi
cancelada por repetir o mesmo teste obsoleto. A próxima composição inclui esta correção e
a FAM-90, ainda sujeita ao CI completo e à confirmação da implantação.


## CI final — isolamento do teste SQL de prazo do bônus

No SQL47492851323, a operação podia rejeitar por `statement_timeout` enquanto o teste
observava o lock do INSERT, antes do `await pending`. O runner encerrava o caso por
rejeição não tratada e a continuação encontrava a fixture seguinte já truncada.
A correção anexa o tratamento imediatamente e sempre aguarda o término após liberar
o lock, antes do teardown. Os mesmos200ms passam a começar depois do DDL/lock da
fixture. O witness do INSERT, o prazo original, a rejeição, o ledger vazio e a base
nula continuam obrigatórios; nenhum guard ou fonte financeira foi alterado.

RED: GitHub69b6b9115, job145589293477:70/1 e1erro entre testes. GREEN local:
71/433 em8arquivos, PostgreSQL descartável próprio limpo, sem erro entre testes.
Biome1arquivo verde. Revisão independente estática confirmou o isolamento e a
preservação das assertions, sem executar testes ou modificar arquivos.


## FAM-91 — Jogo de Treino sem caminho no catálogo do Zappy

A extensão já pertencia ao editor e ao SERVER_BLOCK_CATALOG, mas faltava no array
de categorias oficiais percorrido por paletteMap.ts. Os40 blocos sz_jt_* ficavam
sem caminho, impedindo a orientação correta de onde encontrar o bloco. A fixture
de conformidade também omitia essa extensão; as três molduras já mapeadas não
apareciam na toolbox real usada pela prova.

Correção: acrescentar trainingGameToolboxCategory, importada diretamente do módulo
puro de blocos oficial, aos dois arrays. Sem nomes/caminhos copiados manualmente,
sem importar editor/runtime no servidor, sem mudar gates, níveis, asserts ou skips.
As molduras continuam em Áreas do projeto.

RED: global69, job145591659976, e repetição local3/2/6. GREEN:5/6 com as mesmas
assertions gerais (caminho completo, cobertura de frames e catálogo), Biome2 verde.
Revisão independente estática conferiu os quatro acréscimos e a pureza do import.
O global69 aprovou os dezesseis demais jobs e todos os testes dos pacotes web e
serviços, mas NÃO foi aprovado nem implantou: parou na suíte do Estúdio. O Fiscal
antigo permaneceu ligado. A rodada3bf contém a mesma omissão e será substituída.

TSC focal do grafo Studio terminou por exaustão do heap local1GB (exit134),
sem resultado de aprovação; a checagem completa fica no GitHub. A execução global
3bf47494277464 foi confirmada cancelada antes de qualquer deploy, por conter a
mesma omissão comprovada no global69. A compilação não foi dispensada no CI.


## FAM-92 — verificação dos exemplos presa à contagem anterior

O global eb244694c passou nos outros16jobs, nos tipos completos e nos serviços, mas
a suíte Studio parou em serverExamples.test.ts: esperava185 itens e recebeu191.
A igualdade completa com o builder já passava; os seis adicionais são as receitas
oficiais do Jogo de Treino, não duplicatas ou deriva do gerado.

Correção exclusiva da prova: mantém exatamente185 exemplos fora dessa extensão,
confere as chaves Jogo de Treino pelo catálogo oficial e mantém o teste do gerado
e todas as verificações de metadados. RED local1/1/2; GREEN2/576. Nenhum catálogo
foi alterado ou regenerado para satisfazer o teste.

### Eficiência da conferência sem reduzir gates

O executor Studio encerrava na primeira falha de grupo: a FAM-91 impedia descobrir
a FAM-92 na mesma rodada. O loop agora mantém descoberta, ordem, isolamento Bun,
argumentos e execução serial; acumula falhas e reprova ao final. Erro de spawn
continua interrompendo imediatamente. Nenhum workflow, gate ou prazo foi alterado.

Quatro testes Node verificam sucesso, falhas múltiplas, sinal e erro de infraestrutura;
rodam antes da mesma suíte pelo packageScript. Duas mutações locais foram detectadas
(2falhas em4testes cada): interromper no primeiro grupo e aprovar grupo falho.
A descoberta anterior e atual retorna os mesmos1035arquivos/189processos. Biome5
verde. Revisão independente estática confirmou preservação e ausência de aprovação
indevida. A suíte pesada completa continua no GitHub; não foi executada localmente.


## FAM-93 — prova de conflitos não incluía o sexto runtime

O global47501422008 executou todos os189grupos Studio. O runner reuniu uma única
falha: extensionsAdapter.test.ts comparava conflitos com cinco runtimes, enquanto
a fonte central e os seis manifests já incluem Jogo de Treino. Nenhum problema
funcional novo foi confirmado na regra de incompatibilidade.

A fixture independente agora enumera os seis runtimes (sem derivar o oráculo da
função sob teste), confere os conflitos simétricos exatos e exercita installExtension
nos30pares ordenados. Todos devem recusar sem gravar no store. Nenhuma alteração
no adapter ou nos manifests. RED local7/1/668; GREEN8/733; Biome1verde.

Todos os outros grupos Studio, os serviços e os dezesseis jobs paralelos passaram
nesse SHA47. A execução global, contudo, foi reprovada e não implantou. Nenhuma
parada Fiscal ou mudança de produção foi realizada.

Revisão independente estática confirmou o oráculo independente e os30pares reais,
sem alteração produtiva nem relaxamento das assertions anteriores.


## FAM-94 — isolamento do editor e vida da demonstração adulta (937af931d)

**Confirmado; correção de interface local qualificada, integração completa pendente.**
O adapter de persistência retido pelo Estúdio consultava uma referência mutável à
fonte seguinte: um salvamento do projeto A podia atingir B, inclusive antes de B
carregar; ACK de A podia confirmar B. A transição para somente leitura também
precisava cercar adapters já emitidos. Cada editor agora captura sua própria fonte,
revisão e operação, com instância por alvo e permissão atual daquele alvo. O flush
final que o Estúdio executa ao sair continua salvando exclusivamente A.

A tela também ignorava sua saída/troca de sessão depois de JSON ou Blob, permitindo
reabrir informação privada ou iniciar download atrasado. A instância e a sessão
agora cercam essas continuações. Entrar em Jogar consulta a revisão salva atual;
o cache da edição não dispensa a leitura do projeto que outra aba pode ter salvo.

Provas: host real do editor com runtime pesado explicitamente simulado, quatro
casos no processo isolado; fonte antiga RED1/3 e fonte corrigida GREEN4/0.
Interface da demonstração: fonte antiga937, com DTO da composição atual, RED5/4;
fonte corrigida GREEN9/0,39assertions. Estúdio/player são dublês nesta prova.
Nenhuma dessas provas declara R2, login real ou navegador físico qualificados.

## FAM-95 — cerca de exclusão e prazo das leituras da demo (937af931d)

**Confirmado; correção local qualificada, continuidade/limpeza em fechamento.**
A demo adulta não participava da cerca de remoção da conta; um novo início após
a classificação podia reintroduzir dados. O writer passou a tomar a trava da conta
e a cerca adulta antes das travas da biblioteca. Leituras find/latest agora usam
a transação original e seu orçamento SQL. Sugestão para criança não é bloqueada
pela cerca que se refere somente ao namespace do adulto. PostgreSQL real:10casos,
48assertions; provas negativas de purge e locks reproduziram os defeitos antigos.

## FAM-96 — continuidade e remoção privada da obra adulta

**Confirmado; implementação em andamento, sem aceite.**
O acesso da demo exigia sempre início coberto na biblioteca da criança, mesmo para
o próprio trabalho já salvo após fim comercial. Não havia origem factual para
a continuidade30/90 nem integração com limpeza privada/retention12meses.
Reservadas Members0256/0257, com owner adulto separado do beneficiário infantil,
fontes revalidadas atomicamente, ledger de chaves emitidas e limpeza confirmada
antes do recibo de exclusão. Não inventar início retroativo nem apagar por createdAt.


## FAM-97 — critério nativo sem projeto era convertido em declaração

Confirmado no lote4866: um native_check na reflexão passava pela publicação e
virava autodeclaração na execução. A autoria agora exige vínculo com etapa de
projeto; o derivador também recusa o estado incoerente. RED11/1; GREEN12/37.
Nenhuma tentativa histórica foi reclassificada.

## FAM-98 — reabertura, prazo e adapter adulto retido

A revisão da FAM-94 confirmou mais três transições: readonly→edit rearmava o
adapter antigo; retry após503 podia remontar cache antes da resposta; prazo
expirado durante JSON não era requalificado. Owner novo por permissão, sequência
de abertura e prazos já vencidos agora cercam essas transições. Host real do
editor: cinco casos no processo isolado. Demo UI:14/59, com dublês explícitos
do editor/player/transporte. Revisão adicional somente leitura sem novo achado.

## FAM-99 — trabalhos próprios desapareciam com o catálogo coberto

A tela só permitia descobrir demos por bibliotecas ainda habilitadas para novos
inícios. A lista privada Meus experimentos usa guarda atual e owner adulto,
independe da licença de novo início e requalifica o trabalho ao abrir. São páginas
20+sentinela, cursorUTC6 vinculado a owner/perfil e filtro antes doLIMIT. Provas
SQL incluem21trabalhos; UI4/18 cobre continuação, erro e vida de sessão; BFF19/93.
O progresso/recibo da criança não é adotado pelo adulto.

## FAM-100 — continuidade, retenção, aviso e exclusão privada integrados

Fecha a implementação local da FAM-96. Owner adulto fica separado do perfil
beneficiário; não existe origem retroativa. A fonte factual projeta30/90; outra
fonte ativa preserva. Associação posterior a outro filho começa agora. Segurança
não concede graça. Retenção de12meses calendário exige aviso entregue e30dias
mínimos após essa entrega; fila/sent não são entrega. Lookup do intent recupera
ACK perdido sem enviar novamente. Auth confere o destinatário adulto atual.

As0256/0257 oficiais registram owner e cada permissão de objeto antes doPUT.
A exclusão captura inclusive envios não confirmados e só publica recibo V5 após
ACK de todos os tombstones CAS, na mesma chave, com lease/manifest/owner exatos.
V2 e legado mantêm seus workers/retries nativos e os recibos históricosV2–V4.
O corte de emissão é ação explícita de operador, identidade runtime conferida
antes da conexão SQL, e recusa qualquer origem não vazia.

A revisão também encontrou ledgers de continuidade e o aviso com email/nome fora
da exclusão inicial. A remoção agora apaga seletivamente starts/derivadas/aviso
e impede recriação por worker atrasado. Compra e criança, inclusiveUUID igual,
continuam preservadas. PG desta unidade:28/236; Root repetiuGC8/54 na composição.
Auth finalizaçãoV5:1/10PG, recusando hash/operação/conta divergentes. R2 real CAS
qualificado separadamente, sem simular um fluxo completo. Interface composta
32/166; nenhum teste local declara tablet físico.

## FAM-101 — cotação avulsa precisava corresponder à condição escolhida

No novo lote59ca, a cotação aceitava libraryBinding ausente, nonces divergentes
e anual com duração diferente. Agora exige ID+slug e quote/context gerados,
mensal subscription/billing_cycle/interval1 e anual one_time/fixed12. Quatro
negativos reproduziram RED12/4 e passaram após a correção. A composição final
do Funnel19/75 inclui transporte e lookup; cotação mensal e anual da biblioteca103
foi provada com Catalog real e PostgreSQL local. Nenhuma cobrança foi realizada.

## FAM-102 — vitrine truncada e lookup dependente da primeira página

O catálogo retornava até100bibliotecas/200condições sem continuação. A paginação
agora corta grupos porlibraryId, qualifica oferta antes doLIMIT, busca as duas
condições e avança pelo último grupo examinado. Uma página filtrada vazia pode
ter continuação. Lookup exato por ID+slug independe da primeira página. Ambos
osPOSTs internos usam corpo assinado, consumidor Funnel exclusivo e no-store;
a borda vincula o cursor à conta/família/busca. Não houve aumento de teto ou
fetchall. Prova PG5/29 com103bibliotecas/206condições; UI cobre carregar mais,
retry, trocas A→B→A e desmontagem.

## FAM-103 — documento antigo reconduzido para outra sessão da mesma conta

A revisão do lote59ca mostrou que o BFF comparava só viewer. Com cookieSID2,
um documentoSID1 da mesma conta passava à loja. O helper comum das cinco ações
(assinatura, pedido, acompanhamento, vitrine e cotação avulsa) agora confere o
SID original pela primitiva parental existente antes de qualquer upstream.
RED16/1; GREEN17/154. Corpo e chave de idempotência financeira não mudaram.

### Situação da rodada94–103

Código e provas dirigidas locais concluídos; tipos amplos, CI completo, nova
implantação, corte explícito e operação da fila nova ainda são gates pendentes.
A base61c implantada não qualifica automaticamente as mudanças posteriores.


## FAM-104 — imagem operacional e responsividade da lista própria

O Dockerfile do Members não copiava o inicializador e seu validador de contexto,
impedindo executar o corte pelo caminho documentado. Ambos agora integram a
imagem como entradas operacionais, sem executar no build ou no boot. O CI também
identificou a opção Drizzle readOnly inexistente no leitor do aviso; foi trocada
por accessMode read only, com nova prova Auth PostgreSQL5/22. Fixtures Catalog
e Members foram corrigidas por tipos concretos/parse do contrato, sem casts de
objetos nem alteração de regra.

A nova prova de navegador preencheu 21 experimentos e reproduziu overflow320
com título longo. A grade/cartão agora permite encolhimento e quebra em qualquer
ponto; Chromium com CSS/fontes reais passou em320/390/768/1024/1440, incluindo
continuação exata para o item21. Captura768 inspecionada. Transporte controlado,
sem reivindicar login real ou tablet físico. Node executa o harness nativo; uma
tentativa pelo Bun ficou sem progresso no PostCSS e foi interrompida, sem ser
contada como aprovação.


## FAM-105 — compactação agendada sem rota no Gateway

O tail oficial observou o disparo automático */5 de 05/12 às13:30UTC: o
endpoint staging respondeu200, mas tombstoneCompactionFailed=true. A rota
POST /members/creations/tombstones/compact existia no Members e era chamada
pelo worker, sem registro correspondente na borda. O pedido nativo assinado
reproduziu404. Foi registrada rota literal, antes dos padrões de criação,
com HMAC exclusivo member-shell, corpo até1KB e identidade do navegador
descartada. JWT e outro consumidor não alcançam o upstream.

RED0/1 por404; GREEN da borda2/47, incluindo as cinco operações privadas
anteriores. A rota/serviço Members existente passou em sua provaHTTP1/7,
limitando a compactação ao lote fora da retenção. Não muda a política nem
compacta tombstones privados das demos, que pertencem a outro ledger.
A borda usa upstream controlado nessa prova; o efeito remoto ainda exige
a próxima implantação. O agendador não foi publicado nem acionado manualmente.


## FAM-106 — falhas no controle de custo liberavam chamadas de IA

O novo serviço tratava falhas de reserva e configuração como permissão para
chamar o fornecedor, reservava zero sem preço e truncava custos altos. A reserva
agora precisa ser durável; configuração/pausa indisponível bloqueia inclusive
chave familiar. Preço desconhecido com teto finito e incerteza sem valor não
viram zero. Micros são inteiros seguros, sem truncamento a US$1000. JSON schema
entra na estimativa. O teto controla admissão por estimativa, sem garantir a
fatura externa. Migrações AI0001–0002 oficiais; AI0000 e Members0258 intactas.

## FAM-107 — concorrência e identidade atual na administração da IA

Duas telas podiam sobrescrever configuração; o papel do JWT não provava que a
sessão continuava válida. CAS obrigatório vincula versão esperada ao save e
preserva o rascunho em409. Leituras e gravações consultam a fonte Auth existente
own_regular_session pelo Gateway/HMAC exclusivo ai, sem novo propósito de Auth.
O cap local vincula ator/operação/comando e mantém o menor prazo original de2s,
JWT e Auth até queries, restrições diferidas e guarda dentro da transação.
Rebaixamento, SID revogado, eco inválido e outage não autorizam. A UI desabilita
campos enquanto salva e ignora respostas após desmontagem. O Gateway só permite
ao consumidor ai essa consulta nominal.

## FAM-108 — retomadas e contabilização da IA perdiam a origem

Reserva/settlement compartilham lock do fornecedor; replay terminal divergente
não reabre resultado. Pausa curta atrasada não encurta a maior. A janela do mês é
conferida pelo relógio real após lock, e o painel usa o período de cada fornecedor.
Members registra cada tentativa com seu fornecedor/modelo e recusa mudança no
replay, em vez de atribuir todo custo ao último elo. JSON repair preserva funding,
pin, preço máximo e prazo total. Abort anterior não despacha; erro de áudio400
não autoriza fallback; reset após envio é incerto. Sem duração, áudio não ganha
custo confirmado inventado. Nova chamada HTTP não tem deduplicação por prompt.

## FAM-109 — formulário e provas da IA eram incompletos

A edição apagava a vírgula do segundo modelo, confundia nenhum modelo com padrão
e podia salvar o teto anterior quando o campo era inválido. Texto em edição é
preservado, terceiro modelo/estado inválido bloqueia save, e traço representa
explicitamente nenhum. Falha de leitura de gasto não deixa valores antigos com
aparência atual; recuperação limpa o alerta. A prova de navegador inclui duas
telas concorrentes, ACK atrasado, campos bloqueados e retorno após falha. Sua
qualificação Linux continua pendente nesta publicação; não é prova com serviço
ou fornecedor real.

Provas locais coordenadas: AI70/204 em seis arquivos com fornecedores simulados;
AI PostgreSQL16/39 + Auth/Gateway reais6/30, rodados juntos pela coordenação22/69
em bancos GUID removidos; Admin helpers6/22; configuração Gateway1/7. Contratos
e Members têm provas próprias descritas na entrega. Nenhuma chamada de fornecedor,
cobrança, e-mail real ou alteração em produção. Tipos globais, navegador e deploy
seguem obrigatórios: estes resultados não aprovam a etapa2 nem a oferta comercial.


## FAM-110 — rodada atrasada contava na etapa seguinte da biblioteca

Os novos passos reutilizavam o palco do jogo apenas por revisão. Duas etapas
com revisão1 compartilhavam iframe, permitindo que mensagem da primeira contasse
como partida da segunda. RED comportamental confirmou uma participação indevida.
O palco agora pertence à tentativa+etapa+projeto+revisão, destruindo a janela
anterior na troca. A prova usa player nativo e um editor leve declarado; não é
execução de jogo real no tablet. Os mocks foram isolados pelo helper existente,
sem afirmar que a composição anterior reproduziu contaminação do player público.
A faixa de orientação e a lista de pendências podem repetir texto legitimamente;
a prova de navegador agora confere a faixa pelo seu escopo sem remover o aceite.

### Qualificação incremental da composição AI

O grupo SQL AI47531291656 passou. O tipo RequestInfo de DOM no teste da fonte
nominal não existe no tsconfig Bun; trocado por Parameters<typeof fetch>[0], sem
cast nem alteração de contrato. A prova de navegador identificou nome acessível
variável do modelo quando aparece o aviso de preço. O campo ganhou rótulo explícito
por fornecedor/uso, preservando o aviso. A nova rodada de navegador e o CI global
continuam obrigatórios; não declarar aceite com base na correção de fixtures.


## FAM-111 — autorização e significado dos contadores agregados

O loteb82114892 de medição entrou durante o review. A gravação soltava a
autorização antes do INSERT: o PostgreSQL confirmou que uma espera podia gravar
fora da janela. A leitura nominal e o write precisam compartilhar cap original,
guardas de tentativa/revisão/retirada, prazo e guarda final na própria transação.
O lote também classificava rodadas antigas como posteriores à conclusão pelo
horário do envio. A fase deve ser capturada em cada item no player, sem virar
prova independente de aprendizagem. Somar90dias com castint32 derrubou o relatório
com duas linhas diárias válidas; valores devem conservar soma segura sem truncar.
Tempo em fatias não é média por visita: a tela passa a mostrar tempo visível
registrado, sem inferir visitas, pessoas ou eficácia. Correção concluída no código:
Core/BFF/timer/service18/62, Kids15/70 e Admin3/6GREEN. A coordenação repetiu PG6/27
em GUID descartável: rollback por expiração antes do INSERT e no trigger diferido,
e soma2,4bilhões. Auth do harness é sintético; não é uma sessão Auth remota.
Reutilizado o lock canônico de retirada, sem nova prova concorrente de retirada.
0259/schema/journal publicados permaneceram intactos; não houve nova migration.

## FAM-112 — custo factual de transcrição era descartado

O adaptador de áudio ignorava usage.seconds/usage.cost, documentados na
[resposta STT oficial do OpenRouter](https://openrouter.ai/docs/guides/overview/multimodal/stt).
Um custo factual zero ou positivo virava desconhecido; uma resposta com duração
podia ganhar estimativa diferente da cobrança informada. Agora custo factual
válido prevalece, confirmado e sem rótulo de estimativa. Na sua ausência, duração
válida×preço continua estimada. Sem ambos, a transcrição é entregue com custo
incerto. Duração inválida ou overflow não lança erro depois de receber o texto.
Valores negativos/não finitos/fora do inteiro seguro não viram custos factuais.
Sem mudança de preços, teto de admissão ou contrato HTTP; nenhum fornecedor chamado.

O teste de adaptador reproduziu o descarte e a duração inválida;27/69GREEN com
fetch simulado no SDK instalado. Motor/review36/190GREEN em portas declaradas.
A composição final e os gates remotos continuam separados dessas provas locais.
O painel também distingue fila salva de disponibilidade no instante do pedido:
pausas, preço e teto são decisões do despacho, sem falsa promessa de fila atual.


## FAM-113 — catálogo parental, disponibilidade e progresso

O loteaa31bd1f6d acrescentou cursos para pais ao Família. O ramo do catálogo
parental ainda calculava hasAccess pelo papel do JWT e não conferia SID atual.
Auth+Members/Hub e PostgreSQL reais reproduziram papel antigo admin com acesso
virtual e sessão revogada retornando200. O ramo agora usa LearningOwnIdentityService
existente e papel factual, com a projeção ListCatalogService já existente numa TX
RR readonly, orçamento original antes das consultas, clock DB final e guarda após
retorno. Não há endpoint, política comercial ou propósito Auth novo. hasAccess é
metadado do catálogo; não substitui a autorização nativa de entrega.

No Família, falha do catálogo parental não comprova ausência nem bloqueio para
vender o pacote. Curso/aula propagam indisponibilidade; Aprender distingue as duas
fontes e continua mostrando a disponível; vazio só com ambas disponíveis. Pacote
recusa leitura desconhecida/incompleta antes de anunciar bloqueio. Progresso e
retomada são casados pelo ID imutável, conservando troca de slug e impedindo atribuir
progresso a outro curso que recebeu o endereço anterior.

Root repetiu a composição Auth/SQL10/58 em GUIDs removidos. Os headers de Gateway
são declarados no harness; não é uma nova prova JWT/Gateway. Os6novos cenários e
4regressões incluem papel atual reduzido/elevado, SID revogado, perda da fonte,
JWT curto atravessando a última query e compra parental sem família/criança.
Frontend25/69 em3arquivos, mais wrapper de prévia nativa1/1 concluído em10,17s,
sem ampliar prazo. SSR tem5casos declarados num subprocesso; renderer controlado,
sem alegar navegador/login real. Nova composição remota ainda precisa de gates.

## FAM-114 — rascunhos parentais confundem curso e dono

A aula parental abre pela autorização nativa, mas o curso físico continua classificado
Kids/parents. Upload, retomada e consumidores da criação comparavam essa classificação
com o namespace adulto do dono e recusavam a obra legítima. O encadeamento alcança
Studio/Pinta/Molda, envio em dia, entrega da galeria e contexto/runtime do Estúdio.
A correção separa o dono nominal do curso: o adulto mantém seus arquivos no espaço
adulto; a identidade infantil continua separada mesmo com UUID igual. Mudar a cloud
para Kids ou inferir autoridade de um parâmetro não resolve a causa. Root repetiu64/429 em sete arquivos Members, com portas de identidade declaradas.
BFF5/24 e regressão Pro1/10 verdes na frente. Essas provas qualificam a separação de
namespace, não o transporte nativo de gravação: o achado115 é independente e segue aberto.
Galeria/Pinta usam harness legado que não transporta request.storage; não alegar que
esse harness prova a recusa Study com UUID igual. Upload/runtime cobrem a recusa.
Sem alteração de preço, currículo ou liberação de ferramenta livre.


## FAM-115 — sessão revogada ainda alcança gravação legada de aula adulta

O caminho real do Família para os rascunhos ainda usa os endpoints JWT legados.
Eles recebem a identidade adulta do JWT sem conferir o SID atual; não passam pelo
NativeLessonCreationsService preparado. Corrigir apenas o namespace114 não fecha
esse desvio. Fachada adulta com autoridade atual, sobre as mesmas tabelas/keys/CAS,
em implementação conforme plano2026-12-05-parent-lesson-current-owned. Não ativar
canonical global, importar histórico por inferência ou criar propósito Auth novo.

Inventário readonly do runtime Members61 às16:23:31UTC:47 itens adultos (27Studio,
18Pinta,2lesson-studio),45livres+2de aula;23+10+2vivos e4+8apagados,0pending e
0account divergente. Piso Pinta1. Bindings0; todos47sem classificação persistida.
Nenhum projeto, nome, conta ou conteúdo foi extraído. Essa coorte exige revisão
explícita de proveniência antes da liberação no novo caminho, inclusive ferramentas
livres do mesmo dono; GET/login não classifica nem adota o passado. A implementação,
provas Auth/SQL/transportes e corte operacional ainda não receberam aceite.

## CI47534690921 — duas falhas de composição confirmadas

298/299 testes Kids passaram. A travessia de volta da ponte Faísca ficou mirando
água e atingiu90s. O teste agora usa seis pontos pelo corredor real com as setas;
sem teleport, prazo ampliado, skip ou enfraquecer assert. Prova focal2/2 com cena
atual e CSS compilado do trace CI; o fixture Windows oficial travou em PostCSS antes
de executar. O RED é o trace remoto; o percurso antigo também passou localmente.
Duas fixtures Family também omitiam os novos exports de catálogo parental: corrigidas
com a fonte parental vazia disponível, preservando os cenários adultos originais.
Root2/2wrappers verdes. O CI geral precisa ser repetido na composição publicada.


## FAM-116 — moldura de transmissão ocupa o tablet na oficina presencial

Os lotes c44dbec42c/4a2167d920 introduziram modalidade e salas presenciais, mas
substituíam a transmissão por um aviso ainda em16:9, fixo e potencialmente flutuante.
A aula reservava uma coluna de transmissão mesmo quando só havia o editor. O aviso
presencial passa a compacto: sem proporção de vídeo, sem fixação ou flutuação. O slot
compartilhado leva a escolha ao Kids, Família e prévia da professora. A orientação e
a ferramenta usam a régua adaptativa já existente; não se força coluna única nem se
monta outra plataforma. Online mantém a transmissão e o comportamento anteriores.

Core3/19 e serviço5/22 qualificam modalidade/capacidade/mídia recusada. Kids51/189
em2arquivos (inclui wrapper isolado3casos presenciais), regressão online13/65 e
Admin29/134 verdes. Focal final1/5 confere o componente de aula compacto, ferramenta
presente e ausência da moldura/fixação. Portas de mídia/serviço dos testes são dublês
declarados. Ainda não é prova de tablet físico, operação de oficina ou transmissão
real; os respectivos gates da proposta permanecem. Capacidade oficial8online/20
presencial não comprova carga nem libera sala Escola40. Reuso de cursos gravados e
atividades pela autoria das oficinas ainda exige o restante da frente.


### FAM115: fechamento da implementação e limites de aceite

Fachada privada por autoridade atual, sobre o mesmo store/keys/CAS, concluída no
código ec004febbd. Sem novo propósito Auth, migration, corte canônico ou inferência
de autoria. Cercas recusam sujeito adulto também sem audience ou com audience=kids;
o Pinta S2S não sobrescreve o tipo do ator com o público do ticket. Kids legítimo
continua identificado pelo contexto de perfil, inclusive com UUID igual à conta.

Provas: Core3/9, Members59/321 e SQL4/16 em bancos descartáveis. Retirar somente o
guard final reproduziu erro depois do COMMIT com linha persistida (RED0/1); restaurado,
row/bindings/generation zeram por rollback. Auth real3/21: login/JWT/SID reais,
revogação mantendo assinatura válida, aliases legados recusados, expiração original
sob lock e Auth TCP indisponível. Gateway do probe é declarado; a borda real foi
qualificada separadamente pela Root2/68, incluindo quota por conta em vez do BFF.
BFF22cenários/160asserts internos, HMAC e codecs reais; Auth/Members/R2 são dublês
nessa prova. Root repetiu wrapper+UI+Kids Pinta18/59, preservando esses limites.
Revisão cruzada Core/Members não encontrou novo defeito; a revisão do BFF/UI achou
um toast global tardio. Root reproduziu3/3RED no componente real em StrictMode,
corrigiu lifetime também no catch/finally e qualificou wrapper1/1 com três cenários:
conta nova, SID novo da mesma conta e desmontagem. Erro da tela atual continua visível.
Editores/celebração são dublês declarados dessa prova de lifecycle, sem teste de tablet.

**Limites comerciais:** o store V1 preserva consulta/exportação próprias e exige
acesso vigente na reserva; isso NÃO entrega a política30/90 de novos cursos adultos
prevista em D22. Não inventar concessão infantil ou FREE para adaptar UUID adulto.
Esse encadeamento é gate para abertura da nova fonte comercial, junto com o histórico
47itens sem binding e retenção apropriada. A venda permanece desligada: leitura do
runtime Funnel61 em17:10:13UTC confirmou FAMILY_COMMERCE_ENABLED ausente/defaultfalse.
Correção de SID não equivale à conclusão comercial dos cursos adultos.

## FAM117 — consentimento e retenção das gravações recebidas em73c888fd30

Recebido com ad9c8d4e09 e incorporado no merge e4efb7c06b. Revisão independente
confirmou cinco problemas: pagador antigo decide sem guarda atual; política1dia
pode virar90 antes do POST; resume atrasado pode superar stopped da revogação;
retenção nasce no ACK usando política mutável; URL pode ultrapassar retainUntil.
Correções concluídas no código, aguardando a composição qualificada. A enumeração
privada reutiliza OwnParentSession/GuardianService, sem forjar headers de Gateway.
Principal e segundo responsável atuais podem decidir por P, preservando o pagador A;
guarda/SID revogados e Auth indisponível recusam. Política vista e texto são comparados
na transação; snapshot fica durável antes do primeiro POST e stopped vence resume
atrasado. Replay privado de oito campos limita assinatura por acesso, retenção,
sessão original e duração factual da autoridade, antes/depois do signer.

Provas da frente:57/303 unit/HTTP,29/172 PG legado,3/9 PG novo e3/13 Auth/Gateway/PG
com dois responsáveis atuais. Root qualificou borda2/11 e Auth fonte7/35 separadamente.
Root repetiu BFF15/124 e política7/42; wrapper UI3/12 com oito casos internos após
corrigir uma inversão de escolha: 409 seguido de decisão concorrente podia transformar
"retirar" em "autorizar". RED0/1, corrigido preservando a escolha até novo clique
explícito. Não houve aceite automático. Uma primeira execução conjunta da UI morreu
no import em20s; repetição isolada passou sem ampliar o prazo ou usar retries.
O lote de GC físico chegou depois, em fd5a98689e, e permanece sem revisão integrada
nem aceite operacional. Nenhuma gravação ou mensagem real foi criada por esta revisão.

## FAM119 — diferença de relógio amplia uma autorização curta entre serviços

Reprodução isolada RED0/2 no Core e no BFF: fonte com checkedAt um segundo à frente,
validade factual100ms e resposta observada1050ms depois do início era aceita. Comparar
apenas o vencimento absoluto com o relógio do consumidor ampliava a autorização.

CurrentLearningActor agora prende também o tempo monotônico antes do primeiro RPC,
reduz o orçamento pela duração de cada fonte e pelo JWT e projeta esse limite no
deadline local usado pelos consumidores SQL. Recapturar não renova a operação;
expiração e recuo de relógio a encerram definitivamente. A leitura privada de aula
aplica a mesma duração factual antes/depois da assinatura. checkedAt do contexto
continua sendo início local, sem se apresentar como carimbo factual do Auth.

Core8/20 verdes (cinco cenários novos e três de contrato); wrapper BFF1/1 com três
cenários internos verdes. Relógios são controlados nestas provas determinísticas;
não equivalem a Auth/Postgres/R2 integrados. Regressões de transporte, SQL, CI e
implantação ainda devem qualificar a composição. O mesmo caso foi comunicado à
frente117 para o recibo privado de replay e a janela original da gravação.

Complemento Root no117: o JWT também precisa reduzir a duração factual quando o
relógio do Auth diverge. A janela Live recusava a observação inválida mas podia ser
reusada. RED1/3 (dois defeitos reproduzidos), GREEN4/7 após limitar JWT−checkedAt,
projetar deadline local e fechar a janela definitivamente. Sem aumentar2s.
Relógio UTC que salta além do orçamento projetado também recusa conservadoramente;
o positivo usa relógios coerentes e preserva checkedAt factual/50ms restantes.
Root14/77 na composição janela/oficina/HTTP115, após esse complemento.

## FAM118 — objetivo de memória aceita caminhos booleanos impossíveis

Novos hotfixes da Jornada foram incorporados, mas os testes anteriores não cobriam
condições contraditórias. Projetos SZIRV2 válidos passavam com `pegou !== pegou`
como única reação; outra reação impossível no ramo sem item podia reprovar solução
válida. A análise agora acompanha fatos booleanos por caminho, inclusive atribuições
ativas e elseif, com limites explícitos. Unknown não prova independência nem ausência.

Revisão Root encontrou ainda elseif ignorado na decisão principal: reproduziu tanto
falsa aprovação como falsa recusa e foi corrigido pela mesma normalização de ramos.
Prova final66/1318 em quatro arquivos; Root repetiu14/40 com IRs validados pelo schema
real do Estúdio, em2D/3D. Não executa JavaScript arbitrário nem substitui a conferência
de efeitos. Não houve edição de curso, projeto de aluno ou progresso. A perda histórica
de um projeto do Jardim é investigação separada e não recebe conclusão por esta correção.

## FAM120 — atendimento automático não confronta o modelo real com a avaliação

Com a fila dinâmica da etapa2 da IA, conferir apenas o modelo configurado na hora da
publicação não garante qual modelo escreveu a resposta. Fila pode mudar e voltar
durante a inferência. PostgreSQL real reproduziu duas publicações indevidas: resposta
de modelo diferente e resposta sem tentativa concluída (RED0/2).

Complete exige agora exatamente uma tentativa concluída com o modelo atual avaliado,
reconferindo política/avaliação na mesma transação após validar as fontes. Ausência ou
divergência transfere ao humano, sem mensagem automática. Os positivos conservam a
telemetria factual e sombra não publica. GREEN37/134 na bateria PostgreSQL completa,
GUID descartado ao terminar. Primeira repetição teve36pass/1falha de hook de5s; segunda,
após formatação, passou sem alterar prazos, retries ou asserts. Fontes/modelos são
controlados; nenhuma inferência, mensagem ou e-mail real foi enviado.

## FAM121 — reparos de IA renovam o prazo e repetem desfechos desconhecidos

Etapa2 recebida: o laço estruturado renovava o prazo por reparo; transporte desconhecido
podia iniciar outra inferência e propagar erro bruto. JSON inválido podia levar texto
privado no SyntaxError. O reparo semântico do Zappy tinha ainda uma segunda janela.
RED5+1 comprovados. Agora o orçamento monotônico original e cancelamento cobrem os
reparos, o restante segue ao serviço, resposta tardia é recusada e erro de transporte
desconhecido não repete. Parse final não carrega conteúdo privado no erro.

Fechamento89/654 em seis arquivos; Root15/61 em Pensa com preload do pacote. Uma
tentativa Root pela raiz não carregou esse preload e falhou por HMAC ausente: falha
de preparação corrigida pelo cwd do pacote, sem modificar produto, prazos ou asserts.
Três positivos Python usavam chave sintética de11caracteres, fora do contrato>=20;
o literal do teste foi adequado ao contrato. Nenhuma chamada real de IA/PG/Gateway.
Revisão dos demais consumidores foi interrompida conforme a direção; não recebe aceite.
