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
| FAM-07 | Gate | Cursos parentais Kids/parents ainda não aparecem no Aprender | Etapa 3 explicitamente pendente; ponte anterior preservada, sem regressão confirmada |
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
| FAM-18 | P2 | Lista infantil corta bibliotecas em 24 antes de conferir cobertura | Confirmado na fonte; reprodução e paginação em desenho |
| FAM-19 | P2 | Evento de retorno entregue primeiro gera bônus indevido | Corrigido; histórico factual do Payments independe da chegada dos eventos |
| FAM-20 | P2 | Falhas no prefixo de avisos anuais bloqueiam os demais | RED confirmado; adiamento e seleção justos duráveis em correção |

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
dublês explicitamente declarados. Complemento parental separado ainda não recebe aceite.

## FAM-06 — anexos livres na comunidade parental

A reprodução HTTP enviou arquivo ao `clube-dos-criadores-adulto` e recebeu 201. O servidor
agora recusa anexos em novos tópicos e respostas nesse espaço canônico, inclusive de equipe;
texto continua funcionando. Não altera anexos de outros espaços nem os arquivos dos jogos
do Mural. A tela esconde os dois uploaders e informa a regra. Hub: 8 testes/32 verificações,
incluindo posse, acesso, moderação e anexos dos demais espaços. A renderização da conversa
confirma que o comentário permanece e o uploader só desaparece na comunidade parental.

## FAM-07 — migração de cursos parentais ainda não entregue

Triagem adicional encontrou a delimitação explícita nos consumidores e no plano: trazer os
cursos físicos `Kids/parents` ao Aprender é da Etapa 3. `ParentCoursesCard` conserva o acesso
pelo endereço canônico `/kids/pais/cursos`; a ponte, os detalhes e as aulas Kids continuam
presentes. O teste da página real de Minha família confirma o link, inclusive sem filhos.
Portanto, não converter cursos nem alterar audiências nesta revisão como se fosse regressão
comprovada. **A proposta completa continua sem aceite nesse requisito** até a entrega da
Etapa 3 e sua prova de catálogo, detalhe, aula, materiais, retomada, lista e certificado.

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
A consulta por claim antigo também deixa de encontrá-lo. A prova RED está preservada fora do
CI enquanto se define a correção durável; não declarar esse contrato idempotente aceito.

## Funcionalidades parciais e gates, separados dos defeitos

- Gestão do pacote pelo segundo adulto: convite/guarda já existem, mas falta o contrato familiar
  de cobrança/cancelamento com confirmação e aviso aos dois, preservando compras pessoais,
  cartão e dados fiscais do titular. Não resolver concedendo acesso irrestrito ao pagamento alheio.
- Crédito de curso: regra pura e alocação estão no Core; produtor factual entrou depois do
  snapshot inicial (`a77775e6a`) e será incluído na revisão. Reserva, uso único, consentimento
  do outro titular, reversões e entrada pública precisam de composição demonstrada.
- Devolução anual por componente e entrada das extras no acordo recorrente ainda têm partes
  explicitamente pendentes. Não declarar completas apenas pelo cálculo puro ou cobrança inicial.
- Trilhas editoriais e bibliotecas no Família, guias, sugestão e demonstração adulta não estão
  fechadas. Conferência automática ainda tem regras não compostas; bloquear qualificação dos
  percursos que dependem delas.
- A aceitação versionada dos combinados na primeira participação e sua autoria operacional
  continuam requisito de abertura da comunidade; mostrar o texto dos combinados não equivale
  a registrar aceite. Links externos e imagens do corpo já são neutralizados pelo renderer UGC;
  não foi introduzido um parser paralelo nem relaxada essa proteção.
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
