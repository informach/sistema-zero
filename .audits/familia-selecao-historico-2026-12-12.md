# Seleção do histórico na Família — implementação em andamento

O titular entra com sua conta regular D e escolhe seu perfil histórico P. A seleção é intenção:
o Members deve obter do Auth a titularidade atual em toda operação. `SessionUser.id` continua D.
P conserva o criador A, a autoria, os objetos, as aulas e o histórico existentes.

- URL por aba: `perfilDeEstudo=P`; nenhum cookie global de perfil.
- Links e navegação preservam a seleção. Trocar a seleção abre outro documento completo,
  encerrando filas e solicitações da montagem anterior.
- A borda valida a intenção e usa a constante Core `x-learning-profile-id`. O documento fixa
  perfil e SID; chamadas do navegador levam ambos. O gateway não transforma isso em autoridade.
- `LearningDeliveryActor` usa `owned_learner_profile`, mantendo conta D e sessão regular.
  Refresh preserva a intenção e recusa troca do SID, inclusive dentro da mesma conta.
- O namespace físico dos artefatos de P continua infantil. A apresentação e a autorização
  pedagógica são adultas. Isso não cria token, matrícula nem vaga infantil.
- Chaves locais, filas, caches e rascunhos precisam distinguir D/P/SID. Cabeçalhos documentais
  continuam separados dos identificadores físicos devolvidos pelas provas privadas.

Implementado: construtor do ator selecionado e duas pontes de sessão; 28 testes passaram.
Helpers de URL, extração de intenção e chave D/P/SID; transporte fixa a seleção no documento,
rejeita SID/perfil divergentes e não envia a seleção a destinos externos. 13 testes/50 asserções
passaram na prova de domínio e transporte. A meta documental ainda não é emitida pela interface.
Pendente: integrar seleção HTTP/URL na borda, navegação, contexto e chaves do cliente,
correlação das provas e integração visual com a continuidade.

Pontos concretos encontrados: `captureFreeToolAccessRead` ainda constrói somente o ator da conta;
`captureCourseDownloadRead` exige que o sujeito seja `SessionUser.id`; a porta causal do Pinta
confunde apresentação com audiência física. Corrigir esses contratos antes de liberar a seleção.
O namespace do R2 só vem da identidade atestada pelo Members, nunca da seleção do navegador.

Continuação: leitores HTTP agora correlacionam URL/header/SID, preservando as recusas de sessão
e os caminhos restritos a Study. NativeFree captura o ator selecionado e o conserva na resposta
privada até upload, download, confirmação e prova dos bytes. Os correlacionadores de ferramenta
e material aceitam Owned somente quando a intenção exata acompanha a conta regular atual.
A porta causal do Pinta separa catálogo adulto de coordenadas físicas infantis; o teste de leitura
do objeto antigo passou sem mudar a chave, o criador ou a conta autenticada.

QA de d15753597c e 60eb23408f encontrou falhas nos testes de componente sem documento autenticado.
A investigação reproduziu normalização de URL relativa sem SID, antes do transporte comum,
e uma ausência documental guardada como definitiva durante montagem tardia. Ambos tiveram
provas unitárias RED. O retorno sem SID voltou a ocorrer antes da normalização; o caso de exclusão
do titular passou no teste de componente focal. A captura de SID e seleção usa um único elemento:
`meta[name="sz-session"][data-learning-profile]`. Ausência antes de a meta existir não vira fonte,
e seleção nula de um documento capturado permanece nula. Mudança posterior encerra os envios.
O tipo da fixture de sessão foi corrigido com `satisfies SessionUser`, preservando os campos
concretos exigidos pela comparação estrita do teste, sem casts.
Ainda não ativado no layout/gateway/navegação. Fluxos legados devem recusar seleção quando não
atendem ao sujeito escolhido; não podem usar silenciosamente a conta D no lugar do perfil P.

Os quatro pontos de captura de anexo/e-book agora recebem o ator da seleção original. A
confirmação de download confere tipo de autenticação, principal, SID e sujeito após refresh;
rotação do JWT na mesma sessão não troca o sujeito. Provas locais: 18 testes/66 asserções,
incluindo material do perfil P na conta D e recusa de outro perfil sem entregar o endereço.

Qualificação obrigatória: conta própria/Owned/Kids/suporte separados, seleção malformada,
troca de SID/perfil, refresh, outra aba, cancelamento e ACK tardio, acesso independente da licença,
catálogo, aula, progresso, criações, rascunhos, download/exportação e histórico após o corte.
Esta auditoria não declara a interface concluída nem implantação em staging.

Continuação: 3b2cd62a3d centralizou a janela física de leitura entre rascunhos e ferramentas.
O relógio monotônico é capturado antes do RPC e segue pelo recibo privado até a assinatura;
relógio UTC parado ou adiantado não prolonga sessão nem fonte curta. Os bytes já aceitos mantêm
seu prazo próprio e exigem confirmação nova. Prova local: 49 testes/409 asserções. QA cloud
48973568946 aprovou os 19 grupos, incluindo PostgreSQL16/18, tipos e interface.

7104d480c3 liga a intenção HTTP nativa ao produtor real de titularidade, com captura nominal
e proveniência original. A conta autenticada continua D e o sujeito físico continua P; não há
sessão Kids, prévia administrativa ou matrícula inventada. A prova unitária usa produtores Core
reais sobre respostas Auth sintéticas; a integração HTTP Auth completa desta seleção ainda falta.
Foram 57 testes/258 asserções locais; QA48974165506 aprovou os 19 grupos.

A borda agora tem configuração explícita para normalizar a seleção por URL da página ou pelo
documento da API. O gateway exige capacidade explícita do método, SID nas mutações e recusa
ausência do contexto de request. Cabeçalhos extras do caller não podem substituir a seleção.
Esta configuração AINDA NÃO foi ligada no Família: faltam consumidores, layout, links, caches
e filas. O protocolo antigo de rascunhos continua exclusivo da conta e recusa seleção P; essa
recusa protege a integridade, mas não conclui a continuidade dos rascunhos históricos.

O CI completo48978916556 em d0c295d379 aprovou os quatro shards Chromium e as baterias do
Estúdio, Firefox, WebKit, armazenamento macOS e desktop Windows. Falhou na política do índice
Auth, na chamada de investigações incompatível com a janela capturada e no caso SQL/BFF de
arquivos históricos. As duas primeiras correções passaram nos19 grupos do QA48981746386
em457ace45a6, incluindo o plano real com20mil históricos sem Seq Scan/Sort, índice online
interrompido e definição alheia preservada. Isto ainda não é CI completo verde.

O último caso da BFF criava P por admissão nativa e depois esperava licença V1 paga por C.
Seu propósito é histórico: A/C sem login, guarda B atual e arquivos/autoria existentes.
A fixture passa a usar `prepareHistoricalChild`, com a admissão legada e revisão real dos
quatro domínios, e confere ausência de intenção nativa. Mantém reserva, bytes, PUT, confirmação,
ACK e revogação; o produto continua exigindo alocação verdadeira para perfis nativos.
O cenário agora também roda na bateria rápida PostgreSQL16/18. Sua nova execução é pendente.

QA48983293920 em f2238519bd aprovou os19 grupos, incluindo o cenário de arquivos pela BFF
nos dois PostgreSQL. O CI completo48983375572 dessa árvore está em execução.

A varredura dos demais `prepareChild` encontrou o mesmo modelo contraditório em U2,
`p1-02-free-tool-access.test.ts`: cria intenção nativa e espera licença V1 paga por C.
O primeiro caso passa a usar a ponte histórica e confere ausência de intenção nativa;
o caso de equipe continua usando conta própria. Essa suíte estava ausente da lista explícita
de Proposta no CI oficial e foi adicionada ali e na matriz rápida16/18. As provas de C nulo,
exportação própria independente de licença e revogação permanecem iguais.
A prova estrutural do CI passou em7 testes/407 asserções; a nova execução SQL ainda é pendente.

QA48984590860 em71a122641e aprovou todos os19 grupos, incluindo U2 agora executado
com banco PostgreSQL16/18. O CI focado falha pelo limite documentado de pacotes, sem
alterar esse limite. O CI completo48983375572 encontrou quatro fixtures de member-shell
incompatíveis com o contrato documental atual: stub sem getAttribute/reset; código
FORBIDDEN do filtro obrigatório antes da comparação do documento; dois testes de cleanup
que trocavam a meta e esperavam RPC autorizado mesmo assim. A produção não foi relaxada.
As fixtures comprovam cleanup sob o documento original e DELETE409 sem novo fetch após
troca da meta. RED reproduzido nos quatro; GREEN23 testes/108 asserções em seis arquivos.
Não há ainda CI completo verde desta árvore nem deploy privado em staging.

## Rascunhos legados do titular: extensão em validação
CurrentOwnedLesson admite agora conta própria ou owned_learner_profile regular, sem aceitar
Study/Kids/suporte. O produtor Members revalida o ator nominal Auth; preserva P/criadorA/audience
físico kids e emite recibo regular_profile. A conta adulta mantém a forma privada antiga, sem
novo campo obrigatório. Só o perfil selecionado inclui sua identidade de origem privada.
A BFF correlaciona P, SID, contaD, recibo, identidade, chaves e tickets antes de assinar; esse
recibo não é enviado ao navegador. As coordenadas físicas comuns foram centralizadas no Core,
removendo a cópia da persistência Members. Nenhuma migração/cutover/clone foi adicionado.
A janela original, revogação e confirmação fresca após bytes demorados continuam obrigatórias.
A checagem adulta repetida de chaves no upload não se aplica ao transporte nominal, que já
correlaciona todas as chaves e partes; a checagem do protocolo JWT antigo segue igual.
Pinta selado usa as coordenadas físicas privadas para conferir ticket e limpar temporários.
RED do novo cenário Members reproduzido: schema recusava Owned. GREEN direcionado:
36 testes233 asserções BFF/codec/clock (inclui namespace errado/identidade ausente/outro perfil),
8 testes85 asserções Members e13 testes34 asserções Core. Configuração Família ainda OFF.
Novo cenário real P1-02 usa admissão/ponte histórica, convite do responsável e claim com OTP
consumido pelo repositório real, após25, seguido de CRUD/ausência de cloneD/revogação.
Fixture de stack passa a compor a rota Owned real do Auth, antes ausente; não simula resposta.
Esse cenário e a suíte SQL current-owned foram adicionados ao QA rápido; resultados pendentes.

A primeira execução real3a043619fc expôs uma incompatibilidade na fixture SQL após a admissão:
Drizzle compõe o mesmo cliente postgres-js e instala serializers JSON transparentes (driver
local instalado, linhas21–22); chamadas posteriores sql.json(objeto) deixavam objeto cru no
Bind. A fixture agora declara JSON codificado e cast jsonb nas duas escritas SQL, funcionando
antes e depois da composição. A comparação dos dados usa array de linhas, sem exigir que o
esperado seja RowList com metadados do driver. Produção e asserções factuais permanecem iguais.
QA48986828730: tipos Auth e histórico16/18 falharam nessas fixtures; nova qualificação pendente.

QA48987257738 em69aca6645a expôs o caminho real: autorização curricular Owned construía
actor.userId=D embora o contexto nominal fosse P. Teste unitário agora usa LearningOwnIdentityService
real (fontes e currículo ainda sintéticos): RED AccessDenied no Owned; GREEN22 testes231asserções
após propagar P como sujeito e D/SID como autenticação. A captura ancestral original acompanha
resolve/capture, evitando perder relógio físico e fatos financeiros ou criar ciclo de restrições.
A correlação inclui explicitamente o scope Owned e somente adulto de conta usa prévia da equipe.
A fixture SQL usa parâmetro text com cast text::jsonb: o cast jsonb direto ainda fazia o driver
sem Drizzle serializar novamente uma string JSON. Nenhum serializer global foi alterado.
A prova real completa desse ajuste ainda aguarda nova execução PostgreSQL16/18.

Prova real d222a108f8/QA48987934628: histórico16/job150675616110 e18/job150675616191
SUCCESS, incluindo CRUD Owned após25 com convite/OTP reais e revogação. Log18 em ops externo
qa-d222a108f8-historical18.log (40 casos0falhas +BFF arquivos1caso0falhas).
O CI completo f223/48983375572 terminou: todos os demais grupos passaram, ci-pacotes falhou
nas quatro fixtures corrigidas em b56; agregador corretamente falhou. Não há fullgreen atual.
QA d222 ainda encontrou três erros de tipos na fixture negativa BFF (opcionais SessionUser
em esperado estrito e mutação de campos readonly). Esperado agora passa pelo schema real;
o recibo adulterado é outro objeto, sem mutar valor readonly. Mesmas36 provas233 asserções
passaram; nova qualificação de tipos pendente. Nenhuma asserção factual foi retirada.
Ramo público staging avançou de65d a0c71fe7ff6 (393arquivos,412commits alcançados pelo merge,
sem migrations/schema novos nesse delta). Runtime Members lido continua em65d/cddf66c6.
A integração desse novo delta público e sua qualificação ainda são pendentes.

## Isolamento local do rascunho histórico em preparação
O namespace local aceita contaD/perfilP distintos, conservando o namespace anterior quando
não há seleção. O SID pertence à operação/montagem, sem fazer rascunhos sumirem no próximo
login da mesma conta e perfil. Seleção local não concede autoridade no servidor.
O escopo adulto captura uma cópia das opções e do mapa de marcas; seu flush final conserva
D/SID/P mesmo se o chamador mutar o objeto original. Ausência de seleção também fica fixa:
cabeçalho posterior é descartado e query divergente/repetida recusa antes do fetch.
ACK, download, conflito e conclusão tardios continuam impedidos depois do fechamento.
R2 não recebe os cabeçalhos documentais acrescentados no transporte relativo da API.

A fila legada transporta a seleção documental separada do viewerD. O leitor do Pinta completo
usa P/kids para conferir a chave histórica, conservando x-sz-viewer=D na chamada ao servidor.
O teste do codec baixa gzip real, preserva o documento e recusa chaveD/adult antes de outro GET.
A troca entre fonte legada/canônica conserva essa seleção e as mesmas marcas de sincronia.
RED: opções mutadas mudavam o viewer paraB; cachesP/Q colidiam na mesma conta. GREEN41casos/
175asserções em cinco arquivos (inclui os testes anteriores de fonte/cancelamento/codec).
As provas BFF/escopo/namespace foram acrescentadas ao QA rápido. Família ainda NÃO fornece
essa seleção ao layout/player: navegação, produtores, editores livres e catálogo histórico
seguem pendentes. Isto não é liberação visual nem deploy nem aceite de F08.

QA229665180c (já integrado com0c71fe7ff6):18grupos passaram; só tipos member-shell falhou
porque o próprio receipt é readonly. A fixture agora retorna um novo envelope inteiro no
caso adulterado.36provas/233asserções permanecem verdes; tipos da próxima árvore pendentes.
Railway leitura seguinte: Members/Auth/Gateway já SUCCESS em0c71, Família ainda65d na página
recente; há onda pública em andamento,27serviços sem falhas informadas. Nenhum deploy privado.

## Navegação contextual em preparação (sem ativar a interface)
Provider local D/P/SID, LearningLink e useLearningRouter preparados no member-shell.
Sem substituir fetch/history globais. Um mesmo P continua em Next; transição D/P ou saída
para conta/cobrança/área dos responsáveis usa documento completo, sem prefetch misturado.
URL explícita conserva seus demais parâmetros, repetições e âncora. Objetos URL respeitam
search sobre query e não são mutados; aliases devem conservar o mesmo sujeito do destino.
Links HTTP absolutos sempre usam documento completo: podem apontar ao mesmo app, e uma
transição SPA sem query não poderia reter o layout de outro perfil. Não se acrescenta P
em links externos. Fragmentos e links de email conservam seu comportamento.
Handlers do consumidor e cliques com modificadores/download/outra janela são preservados;
onNavigate pode impedir a transição. Rota/seleção malformadas falham antes da navegação.
16provas75asserções de intenção URL/escopo passaram. Testes dos eventos React/Next reais,
consumidores/layout e tipos desses módulos ainda são pendentes. Nenhum import existente foi
substituído ainda; Familia continua com seleção OFF. O provider fica em components conforme
o export .tsx do pacote, sem exceção de resolução ou novo alias.

QA48989722742 emd42 terminou todos19SUCCESS. FULL48989752938 dessa mesma árvore ainda em
execução, sem falhas na última leitura. QA48990559937 emcce também concluiu19SUCCESS.

Navegação: fixture isolada usa React DOM e o Link instalado do Next, com hooks de roteador
explicitamente controlados (não é servidor Next/Flight nem Auth nem navegador real).
5casos20asserções passaram: href/ref, alias com transição explícita para outro perfil, veto
onClick/onNavigate, modificadores e push/replace/prefetch/gesture, sem alterar instâncias globais
na aplicação. A fachada cobre também experimental_gesturePush; campos do Next não são copiados
cegamente. bfcacheId é um getter atual do roteador, evitando congelar o segmento num memo.
Back/forward/refresh delegam ao original. A fixture e o wrapper isolado entram no QA rápido.
Ainda faltam consumidores, layout, sessão Pinta/local free-tools e verificação final na aplicação.

## Finalidade explícita da conta versus aprendizado
Antes de ligar o layout, a borda precisa distinguir metadados da contaD (apelido/login) do
sujeito atual de aprendizadoP. A opção privada provisória learningProfile:true foi substituída
por CallOpts.learningScope:'current_subject'|'account'; nenhum alias antigo permaneceu.
Sem finalidade explícita, intenção selecionada continua403. current_subject encaminhaP e o
produtor deve obter sua propriedade atual no Auth. account conserva o mesmo Bearer/D e não
encaminhaP; usa as mesmas recusas para Study/suporte/app e a mesma prova SID em toda escrita.
Não há escolha dessa finalidade no corpo/headers do navegador, nem nova autoridade de estudo.
O apelido público e getMe/getMeReadonly são consumidores explicitamente da conta, preservando
a memoização por request. Nenhum endpoint de curso foi liberado por essa finalidade.
RED: chamada explicitamente da conta era403; GREEN14testes81asserções na borda/seleção/proxy.
A ativação no Família e o inventário de métodos nativos seguem pendentes; seleção continua OFF.

## Montagem e armazenamento dos consumidores (ainda sem ativar o layout)
O player de aula passa P ao escopo de rascunhos, cuja montagem agora inclui D/SID/P/aula/fonte.
Uma prova real do componente com API controlada reproduziu erro tardio de P exibido após
troca paraQ na mesma conta/sessão; esse quarto caso passou após a correção, com os anteriores.
A resposta antiga não anuncia erro nem prêmio na nova aula; a ação atual continua utilizável.
Não se altera viewerId para simular outro token ou outra pessoa.

O provider remonta sua subárvore quando D/SID/P muda. Os cinco consumidores de armazenamento
do Estúdio/Pinta/Molda agora usam a seleção validada do documento na chave local; viewer/audiência
incompatíveis recusam. A chave permanece estável em novo login da mesma conta/P, conservando
os rascunhos. Progresso local da aula também distingue o documento antes de aceitar callbacks.
O teste React do provider/NextLink agora verifica P→Q, novo SID deQ e retorno à conta.
12casos/37asserções passaram no wrapper de navegação, namespaces e escopo de rascunhos.

Os produtores de acesso/unlocks legados e o contexto causal Pinta livre continuam precisando
integração explícita. Nenhum método legado foi liberado em lote; nem a meta P nem o layout
foram ativados. Isso não comprova abertura dos editores livres nem navegação autenticada real.

## Finalidades dos primeiros consumidores nativos
Auditados os handlers de cursos/detalhes/aula/progresso/classificação, persona própria,
gamificação própria e trilhas: usam curso/sujeito/ator atual, não o idD como atalho paraP.
O SDK agora declara current_subject nessas leituras e na classificação nativa do curso.
O catálogo público de nomes de faixas e os cursos para pais usam account; o parâmetro parents
continua sem impor audience=adult ao curso Kids para pais. Consultas readonly e memoização
por request foram preservadas. Nenhuma finalidade foi acrescentada a homeReadOptions.
RED comprovou as finalidades ausentes; GREEN5casos/36asserções no SDK e10casos/75asserções
de gateway/seleção/proxy. Os acessos antigos de ferramentas e unlocks continuam sem finalidade
e recusam uma seleção. O catálogo geral, outras escritas, ranking e Arquipélago ainda precisam
do inventário/integração corretos antes de ligar a interface. Tipos desta alteração aguardam CI.

A prova PostgreSQL/Auth/HTTP atual foi ampliada: depois do convite real do responsável,
OTP e aceite do titular de26anos, percorre as rotas gerais de detalhe/aula/progresso e posição
de um curso adulto próprio. Deve persistir learner_profile/P, nunca adult_account/D;
perfil alheio e SID revogado devem recusar leitura/escrita, sem alterar a posição aceita.
A etapa HMAC do Gateway continua declarada, não instanciada nesse stack; não há R2 nem navegador.
Resultado desta ampliação ainda pendente. O CI anterior apontou somente inferência string da
lista esperada no teste SDK; callback passou a declarar o próprio tipo learningScope, sem cast.

A primeira execução dessa prova HTTP recusou a coleção porque a fixture enviava
x-auth-account-id em sessão regular, header reservado a pfl no Gateway real. O login passou
a solicitar app=familia explicitamente e os headers regulares agora espelham esse resolvedor,
sem fabricar contexto infantil. A expectativa200 não foi alterada. Nova execução pendente.

GREEN3ebb2dcc97/QA48998246467/job150708488102 PostgreSQL18:40casos/zero falhas no stack
Auth/Members/Hub, incluindo a prova ampliada das rotas gerais. Detalhe/aula/progresso200;
posição12 persistiu somente learner_profile/P; perfil alheio403; após revogação, leitura e
posição24 recusadas e posição12 preservada. Login app=familia, SID e convite/aceite reais.
Log qa-3ebb2dcc97-historical18.log. Isso prova um curso adulto adquirido pelo titular nessa
rota; não comprova ainda catálogo completo de cursos históricos arquivados nem a interface.

## Repertório conquistado nos cursos — produtor nativo em qualificação
A leitura source=course de studio/unlocks ainda resolvia somente o id do header e não a
autoridade nominal atual. RED reproduziu200 mesmo quando a fonte atual negava o Study403.
Ela passa pelo NativeOwnGamificationService e armazenamento factual do mesmo sujeito,
com orçamento SQL e conferência original até a resposta. O produtor comum de união dos
blocos de curso (atuais+congelados) é reutilizado, sem duplicar SQL nem conceder novos blocos.
Esta finalidade não incorpora concessões silenciosas de faixa e não reconcilia/grava grants.
O SDK declara current_subject exclusivamente com source=course; a paleta completa padrão
permanece sem liberação de seleção até receber sua integração nominal própria.

GREEN44casos/133asserções de rotas/serviço, incluindo403 e503 atuais sem fallback;
SDK5casos/37asserções. A prova real após o aceite do titular agora semeia conquistaP/kids,
sentinelaD/adult e concessão de faixaP/kids, exigindo somente a primeira e403 após revogação.
Esta ampliação SQL e os tipos aguardam CI. Nenhuma migração ou liberação visual foi feita.

QA75eb364eaf/48998608268 terminou todos19grupos com sucesso antes desta ampliação.
FULL48998630753 dessa árvore já está em execução; ainda não inclui o produtor novo de repertório.

GREENb16074d5dc/QA48999525615:19grupos aprovados. PostgreSQL16/18 confirmaram o repertório
P/kids e a exclusão dos blocosD/adult e da faixa, mais a recusa após revogar o SID.40casos/zero
falhas no stack; log qa-b16074d5dc-historical18.log. A regressão HTTP leve sem identidade também
confere401 já preservado pelo gamificationActor; não foi necessário mudar o handler.

## Paleta completa — separação da reconciliação em andamento
Os planos aditivos de curso/faixa foram extraídos para studio-unlock-plan no domínio.
GetStudioUnlocksService conserva os mesmos leitores, ordem, união, persistência somente quando
cresce, congelamento obrigatório da faixa e tratamento existente do congelamento de curso.
37casos/68asserções de serviço/rota passaram antes de integrar a nova porta completa.
O plano não autoriza nem grava nada. A paleta padrão ainda não usa o contexto nativo;
a próxima integração deve revalidar dentro da transação de escrita, sem RPC sob trava,
preservar congelados e incluir somente o pacote pessoal publicado. Não substituir D porP
nos headers nem usar o snapshot do criador como autoridade atual.

A paleta completa agora usa o mesmo produtor nativo de ator/sujeito atual. O pacote essencial
vem da fonte publicada: adulto/Owned é Realizador; criança usa ageBand pessoal, nunca a faixa
efetiva da turma. Suporte lê o piso existente e não reconcilia. A fonte é injetada explicitamente;
o harness legado declara que não tem pacotes essenciais publicados, sem fingir produção.
O plano é lido em snapshot protegido. Sem crescimento, não entra em transação de escrita.
Com crescimento, relê o plano sob as cercas nativas e só então congela curso/faixa por união
atômica, no mesmo namespace físico e na janela original. Nenhum RPC ocorre sob trava.
O gravador de faixa foi compartilhado com o caminho anterior, que conserva suas próprias
cercas de owner/exclusão. A dependência morta getStudioUnlocks saiu do controlador e dos
respectivos argumentos de composição; o serviço antigo ainda é usado por outros consumidores.

RED da rota padrão também reproduziu200 com fonte atual negando403. GREEN45casos/
136asserções de serviço/rota e SDK5/37. O SDK agora declara current_subject também na paleta
completa. A prova SQL foi ampliada para exigir concessão Realizador somenteP/kids, piso antigo
preservado, ausência de blocosD, segunda leitura sem alterar xmin e celebração de curso ainda
sem concessão de faixa. SQL/tipos desta extensão aguardam CI; o layout continua OFF.
