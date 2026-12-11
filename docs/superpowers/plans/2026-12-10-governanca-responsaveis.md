# Gestão equivalente dos responsáveis — decisão confirmada

Para perfis menores de18 anos, a retirada de outro responsável exige concordância dos dois. A equipe intervém somente em disputa ou recuperação. A saída própria é permitida quando outro responsável permanecer. Decisão expressamente confirmada pelo usuário em10/12/2026.

O pagamento e a posição histórica de primeiro responsável não conferem poder unilateral para retirar o outro. Permanecem obrigatórias a sessão regular, a prova nominal vigente, a revalidação na escrita e no replay, o controle de concorrência e o registro de quem concordou com qual alteração. Nenhuma concordância pode ser inferida de silêncio ou fabricada pela aplicação.

A implementação deve revisar também a cadeia de convites: a autorização não pode sobreviver à retirada da prova que a sustenta, nem introduzir ciclos ou depender de consulta ilimitada. A saída voluntária de um vínculo e a revogação de prova por fraude são eventos distintos.

O titular tem autonomia a partir dos18 anos conforme o plano de continuidade. A regra de concordância parental não permite veto à autonomia do titular adulto. Esta decisão resolve a dúvida de produto de F17; não representa implementação ou qualificação concluída.

## Preparação em11/12, ainda isolada

- A cadeia nominal agora confere todos os antecessores, recibos de convite aceito,
  permissões, finalidade, revogação, prazo e política inicial. Caminhada por PK,
  sem ciclos, até8 convites; emissão/aceite reservam um nível para o destinatário.
  A saída voluntária do vínculo conserva a prova; revogação da prova por fraude
  invalida os descendentes. Não retirar as restrições de função antes dessa base.
- RED479599/48702821777: três negativas SQL reproduzidas. A regressão completa
  encontrou fixtures sem recibo real; `companion` passou a usar emissão e aceite
  reais. A única diferença remanescente foi a ordem canônica das permissões.
  GREEN4f89788a1e/48705167218: família durável e tipos Core/Auth aprovados.
- RED e59305/48706063005:355 casos aprovados e um recusou prazo incorreto:
  origem termina em500ms, resposta terminava em2036. O prazo efetivo foi
  compartilhado por todos os leitores identificados. A âncora SQL é qualificada
  para não perder a correlação em SELECT de tabela única. GREEN379953a414/
  48706585925 aprovado em seis arquivos SQL e tipos Core/Auth; recolher contagens
  do job149719194013. Nenhum desses recibos publica F17.
- Contratos `family-identity/guardian-governance`, porta e serviço preparados.
  O comando não aceita ator, sessão, autorização ou concordância no corpo.
  A saída própria não seleciona outra pessoa. Focais6/22 aprovados; o repositório
  deverá reconferir a autenticação recente real, independentemente do booleano
  da borda. Ainda sem DI, rotas ou telas públicas.
- Schema aditivo `guardian_changes` preparado. Migration0064 foi gerada pelo
  comando oficial, sem editar SQL/journal/snapshot. Tem prova nominal composta
  para cada pessoa, versões, SID de quem assinou, hashes de comando/resposta,
  conclusão e CAS. Não contém nome civil, contato ou texto livre. A exclusão
  definitiva do perfil remove essas linhas antes das provas e do perfil.

## Próximas escritas e integração

1. Compartilhar as cercas ordenadas de contas e permitir orçamento SQL antes de
   cada trava/consulta, sem acrescentar consultas aos chamadores existentes.
   O novo fluxo precisa travar também as contas dos possíveis responsáveis que
   permanecem. Ler candidatos antes de travar o perfil e reconferir a lista
   depois: mudança de conjunto pede nova tentativa, sem inverter a ordem.
2. O comando começa uma `createAuthorityWindow` de2s antes da transação; renova
   somente os timeouts SQL com o restante, sem renovar a janela. Travas de contas
   → perfil → sessão regular → pedido. Usar `readCurrentRegularSession`, recusar
   suporte, desktop e Escola, exigir autenticação recente real e estreitar pelos
   vencimentos nominais. Conferir antes e depois do commit; traduzir timeouts só
   depois do rollback. Não fazer HTTP dentro das travas.
3. Pedido de retirada: iniciador com `manage_consents`, destinatário com prova
   nominal atual, outra pessoa, menor de18. Guardar as duas versões e provas;
   prazo máximo7 dias, limitado pelos vencimentos das provas e pela autonomia.
   Não alterar a guarda nessa etapa. O consentimento durável do iniciador não
   depende de ele manter a sessão aberta até a outra pessoa responder, mas a
   sua prova nominal e sua versão precisam continuar válidas na conclusão.
4. Só o destinatário confirma ou recusa com sua sessão atual; só o iniciador
   retira o pedido. Conferir hash, versão e estado. Na confirmação, ambas as
   provas e versões devem coincidir e outro responsável válido deve permanecer.
   Remover apenas o vínculo e os acessos de estudo emitidos por essa pessoa para
   este perfil; conservar conta, financeiro, criador, histórico e prova nominal.
   O helper de revogação de estudo também recebe orçamento antes de cada SQL.
5. Saída própria: um comando separado, com consentimento do próprio ator e outro
   responsável válido presente. Serializar saídas concorrentes para impedir
   deixar a criança sem responsável. Conservar a posição histórica de quem fica,
   sem promover função, versão ou prova; não muda pagador ou criador. Revisar todos os usos da função
   de perfil para que ela não dê autoridade adicional: a autoridade vem das
   permissões e da prova. Não alterar `familyAccounts.principalUserId` como
   consequência de sair da guarda de uma criança.
6. Replay devolve somente o recibo exato do comando assinado e com sessão própria
   atual. Não executa de novo nem retira vínculo reativado depois. Conferir as
   versões resultantes e a prova nominal preservada; revogação por fraude e
   substituição incompatível continuam recusando. Guardar hash da resposta e
   nonce do ator para impedir trocar aprovação por recusa ou por outra pessoa.
7. View paginada, com capacidades derivadas no servidor. Adaptar gestão/convites
   equivalentes, rotas Auth/Gateway/BFF e interface. O DELETE unilateral antigo
   precisa recusar; não deve fingir retornar sucesso ao criar um pedido pendente.
   Não acrescentar campos incompatíveis ao DTO antigo durante ondas mistas.
8. Equipe somente em disputa/recuperação, com sessão de operador atual, caso e
   auditoria próprios; não fabricar aprovação dos pais ou prova nominal. Completar
   esse caminho e as regressões de migração, concorrência, rollback e exclusão,
   depois CI completo, navegação real e rollout. Não ativar uma entrega parcial.


## Atendimento excepcional — desenho de execução, ainda sem implementação

O protocolo normal passou444 testes SQL e os cinco tipos em14a08/48718247682;2da315 conserva integralmente o registro de quem permanece. Interface90f2/48717454203 aprovada nas cinco larguras. A integração3ccfc53 incorpora voz e a fase operacional2984b3 sem trazer F08/F17 ao staging. Esses recibos não encerram F17: falta o caminho de equipe abaixo e a revisão das demais restrições históricas por função.

1. Criar um caso canônico próprio de responsabilidade no Auth, com finalidade explícita, motivo `dispute` ou `recovery`, perfil, pessoa afetada, operação proposta, versões/provas da origem, sessões reais de quem pede/revisa/aceita e hashes dos comandos e da inspeção. UUID de ticket ou booleano enviado pelo cliente não é uma decisão da equipe. O novo registro é o próprio caso auditável; não se faz passar por caso do Helpdesk. Não copiar conversas, documentos de guarda ou dados de saúde para esse ledger.
2. Entrada parental de disputa exige a guarda nominal corrente e `manage_consents`. Recuperação própria exige sessão regular e histórico nominal daquele mesmo usuário/perfil; não permite selecionar outra pessoa. A equipe pode preparar reconhecimento em disputa/recuperação de pessoa ainda sem vínculo, para atender inclusive famílias que ficaram sem responsável ativo. Preparar não concede acesso.
3. Operações excepcionais: encerrar vínculo preservando a prova; invalidar explicitamente a prova nominal em disputa, com efeito nos descendentes; reconhecer/restaurar responsabilidade nominal após análise. A invalidação de prova não é disfarçada de saída voluntária nem de concordância de outro responsável.
4. A inspeção mostra os fatos atuais e devolve hash da análise. A decisão exige versão do caso, o hash efetivamente conferido, autenticação recente real e confirmação explícita de revisão. Mudança de escopo pede nova inspeção. Papel/status/SID da equipe são relidos no banco e mantidos até o commit; suporte, sessão escolar, perfil infantil e sessão antiga não passam. O operador não decide se é pessoa afetada ou tem vínculo pessoal com o perfil/família. O emissor de um caso de equipe pode revisá-lo se não tiver conflito pessoal; não exigir uma segunda pessoa da equipe sem regra de produto.
5. Encerramento excepcional exige outro responsável nominal válido remanescente. Reconhecimento/restauração fica aguardando aceite da pessoa identificada, na própria conta e com sessão regular recente; só então grava a prova `manual_review`/`verified_transfer` e o vínculo. Nunca se grava aprovação parental no `guardian_changes` para representar a equipe. A permissão proposta aparece antes do aceite e fica presa à versão do caso. Recuperação própria não amplia automaticamente as permissões anteriores; ampliação pede análise explícita da equipe.
6. A prova nova referencia o recibo durável da revisão e do aceite, perfil, usuário, escopo e política próprios. Sua leitura e a de qualquer cadeia de convite conferem esse recibo. O prazo do caso limita revisão/aceite, sem fazer uma responsabilidade já validada terminar porque o prazo da fila acabou ou o operador saiu da equipe. A retirada/invalidação explícita permanece possível e auditada.
7. Usar a mesma janela factual de2s, cercas ordenadas de contas → perfil → sessão → caso, timeouts físicos e rollback dos comandos normais. Nenhum HTTP sob travas. O término de estudo deve ser um lote por perfil/pessoas afetadas, compartilhado com o helper existente, para não introduzir cinco consultas por responsável ao invalidar uma cadeia. Sessões regulares, financeiro, histórico e outras crianças permanecem independentes.
8. Caso e responsabilidade respeitam a autonomia: conhecer e conferir idade antes de reconhecer guarda; aos18, decisões parentais não concedem controle. Não usar o atendimento para contornar a continuidade adulta, mover a autoria ou criar outra identidade do aprendiz. Nenhum aceite de caso confere vaga adulta paga, licença ou cobrança.
9. Expor as operações no Auth, Gateway, BFF e telas próprias: pedidos/status do responsável, aceite do destinatário e fila/inspeção/decisão da equipe. Dados privados do caso ficam na equipe autorizada; o portal mostra estado e decisão necessários à pessoa, sem expor provas, sessões ou outras pessoas do caso. Reusar componentes de confirmação/feedback e fronteiras de sessão; não implementar outro sistema de login ou outra aprovação silenciosa.
10. Gerar a migration oficialmente; considerar exclusão do perfil e conservação mínima do recibo que sustenta a prova. Testar SQL real, negativas de caso/pessoa/versão/escopo, falta de aceite, conflito de interesse, papel e SID revogados, expiração, duas operações simultâneas, timeout/rollback e invalidação em cadeia. Qualificar tipos, interface, CI completo e staging antes de ativar. Não criar casos reais nem enviar mensagens reais para obter essas provas.

O detalhamento acima é uma decisão de engenharia dentro da regra já confirmada para a equipe. As provas do protocolo bilateral normal não qualificam o atendimento excepcional.

Preparação seguinte, ainda isolada: contratos estritos de caso, revisão e aceite escritos; ledger aditivo `guardian_review_cases` gerado oficialmente na0065. As CHECKs e FKs separam pedido, revisão, espera de aceite e resultado; prova e pessoa são compostas com o perfil. O apagamento definitivo remove o caso antes das provas. A revogação de estudo individual compartilha agora uma seleção em lote de cinco consultas, com cerca e orçamento fornecidos pelo comando. Provas SQL preparadas para escopo, idempotência e rollback do lote e negativas do ledger; não rodadas localmente. Focais de contratos/serviço9 testes59 asserções aprovados e verificação oficial de migrations aprovada. Repositório, composição pública e telas excepcionais ainda não implementados; esses contratos e DDL não conferem autoridade de equipe nem ativam a entrega.

Checkpoint99d205/48727936989: os cinco tipos passaram, SQL447 testes2956 asserções, sete arquivos, zero falhas66,99s; borda/contratos27 testes370 asserções, seis arquivos, zero falhas483ms. Inclui três casos novos do ledger e do lote. Não qualifica decisões da equipe, que foram implementadas depois.

Na etapa seguinte, serviço/repositório do caso, inspeção privada, decisão e aceite foram escritos e aguardam SQL real/tipos. A0066, gerada oficialmente, prende também a prova/versionamento do solicitante parental; as duas migrations são inéditas e só estão na branch isolada. A prova manual nova usa política `guardian-review-v1` e exige recibo final de revisão e aceite em todos os leitores nominais e nas raízes de convites; recibos/provas históricos conservam sua política. Fim da fila ou desligamento posterior do operador não revoga uma revisão concluída. Replays conferem o resultado sem reativar vínculos. A invalidação alcança convites derivados mesmo após saída voluntária da origem, revoga estudos em lote e conserva o instante histórico de um vínculo já encerrado.

Refinamento de implementação do item7: a invalidação não reescreve automaticamente a custódia nem elimina `familyId`. A CHECK existente de `recovery_pending` exigiria retirar a família financeira, misturando os dois propósitos. Com todas as provas invalidadas, os leitores já recusam a administração e a ponte pelo dono legado; o caso mantém a recuperação auditável, sem alterar licenças, compras ou autoria. O reconhecimento também não cria vaga financeira. Rotas, DI e interfaces excepcionais permanecem por implementar e não foram ativadas.

Checkpoint e02c93/48730566195/job149798594908: SQL455 testes3042 asserções, sete arquivos, zero falhas62,95s; borda/contratos27 testes370 asserções, zero falhas472ms. Os oito novos cenários usam casos e sessões reais descartáveis: decisão/aceite, cadeia manual, falta de recibo, desligamento posterior do operador, invalidação após saída voluntária, histórico/financeiro preservados, recuperação própria, papel/SID/conflito/fatos, concorrência, fila vencida e rollback de auditoria. Tipos Auth149798595165 reprovaram somente a asserção de teste que comparava `string|undefined` com `string|null`; comparação booleana explícita corrigida, sem cast. A nova tipagem ainda exige recibo verde.

Rotas Auth e DI foram conectadas depois desse checkpoint: páginas próprias, pedido de disputa, recuperação própria, aceite, fila/abertura/inspeção/decisão da equipe. Gateway registra nove caminhos JWT, status ativo, limites por pessoa e papéis admin/superadmin para a equipe; escritas auditadas, aluno negado. Dois testes HTTP com banco real foram preparados e ainda aguardam execução. Focal de contratos/serviço/borda12 testes353 asserções aprovado. BFFs e telas ainda não conectados; F08/F17 continuam fora do staging.

Para o aceite ser nominal e encontrável, a página própria passou a listar casos de toda a conta, com filtro opcional de perfil, sempre restrita a solicitante/destinatário. Uma pessoa sem guarda ainda consegue encontrar o reconhecimento que lhe foi destinado. A0067, gerada oficialmente, guarda somente o nome de apresentação do perfil que o caso precisa mostrar, em snapshot privado: após aprovação de reconhecimento, o nome conferido fica preso à versão apresentada no aceite. Renomear o perfil depois não muda esse texto nem dá veto a outro responsável. O destinatário de reconhecimento ainda não aprovado ou recusado vê apenas «Responsabilidade em análise»; não recebe a identidade privada antes da conferência da equipe. Fila e inspeção mantêm sua finalidade exclusiva de equipe. Novas negativas de nome, escopo da caixa e estabilidade do nome foram acrescentadas e aguardam SQL/tipos. As0065–0067 não foram aplicadas em staging nem possuem escritores publicados; a0067 adiciona NOT NULL à tabela nova e ainda vazia nessa implantação conjunta.

Checkpoint938e30/48732528007: os cinco tipos passaram; SQL457 testes3067 asserções, sete arquivos, zero falhas77,28s; borda28 testes452 asserções, sete arquivos, zero falhas678ms. Inclui as duas rotas HTTP reais e os nomes/escopo da caixa. A lista de perfis do candidato sem vaga financeira recebeu uma regressão adicional depois desse recibo.

BFFs e interface do Família conectados em seguida, ainda isolados: fronteira documental/origem/corpo limitada compartilhada, cinco aliases mínimos, caixa independente da lista de guardas, foco no caso devolvido pelo pedido e confirmação nominal das permissões. O nonce permanece na confirmação após falha; reautenticação não é tratada como aceite. O pedido parental não retira vínculos. A recuperação de um encerramento próprio passa pela análise e pelo aceite novamente. Datas compartilham um único formatter. Focais25 testes261 asserções, seis arquivos, zero falhas997ms. Prova de navegador preparada com componentes/fontes/CSS reais em cinco larguras e transporte controlado; aguarda execução remota.

Separação de finalidade: o caso aberto por um operador no trabalho não vira um caso pessoal dele no portal Família. A consulta própria usa um predicado compartilhado entre página e leitura: destinatário, ou solicitante parental. O operador usa fila/inspeção e mantém a exigência de papel atual. Nova negativa SQL preparada. Interface e BFF do Admin ainda faltam; não ativar F17 com apenas o Família.


### Checkpoint — inspeção e decisão pelo Admin (11/12/2026)

- A caixa da Família e as duas provas visuais passaram no runner em `525478029b` e
  `a7d8101d3c`: cinco larguras, aceite nominal, reautenticação, disputa e recuperação,
  respostas perdidas com a mesma operação. A correção de 320 px quebra os textos das
  ações; o rodapé compartilhado dos diálogos acomoda os botões sem recorte.
- `a7d8101d3c` passou SQL, bordas e seis dos sete typechecks. O typecheck do Admin
  identificou inferência excessiva de UUID no parâmetro de um teste negativo, corrigida
  com o tipo verdadeiro `string`, sem cast. Não foi uma falha de autorização do produto.
- A tela `/admin/responsabilidades` abre a fila e a inspeção privada, exige resultado e
  conferência explícitos, conserva o comando após resposta perdida e descarta a inspeção
  após conflito. Reconhecimento aprovado continua aguardando aceite na conta destinatária.
- A confirmação de identidade foi extraída da virada das criações para um componente
  compartilhado. O novo fluxo transmite o SID da página também na prova e no pedido de
  código. Troca de conta em outra aba é recusada antes de encaminhar senha/código.
  A prova continua indo uma única vez, sem refresh-on-401, preservando o refresh vigente.
- As rotas da confirmação agora leem no máximo 8 KiB do stream e conferem origem.
  Prova negativa anterior à correção reproduziu o encaminhamento indevido com SID antigo;
  as regressões dirigidas posteriores passaram, incluindo as da virada das criações.
- O DOM de testes removia o cabeçalho Origin ao substituir Request globalmente:
  reprodução mínima mostrou Origin presente no Request nativo e nulo no do DOM.
  As provas HTTP e de interface agora rodam em processos próprios, com o mesmo auxiliar,
  preservando os módulos e APIs nativas de cada cenário. As asserções internas permanecem.
- Verificação local dirigida mais recente: 32 testes externos, 241 asserções, oito arquivos,
  sem falhas; fixtures internas executadas e verificadas pelos processos. Tipos completos,
  SQL e navegador continuam sendo qualificados no runner sobre a revisão nova.
- Ainda em andamento: preparação nominal de caso no Admin com seleção de pessoas e perfil
  sem exigir UUID/versão técnica; composição completa de F08; revisão restante dos fluxos
  destrutivos e demais itens da auditoria. Nenhuma migração F08/F17 foi aplicada a staging.

### Checkpoint — preparação nominal e qualificação completa (11/12/2026)

A preparação nominal do Admin está implementada: busca privada paginada de perfil e pessoa,
prévia dos fatos atuais e confirmação explícita de operação, motivo e permissões. O preparo
nunca aprova o caso nem concede guarda. Resposta perdida conserva comando e nonce; conflito
descarta os fatos apresentados. A confirmação de identidade usa um único painel compartilhado.

Recibo `62239134b1` / execução `48747391305`, conclusão success: sete typechecks completos;
SQL real com460 testes e3093 asserções em80,46s; borda da governança34 testes/523 asserções;
Admin e regressões de sessão32 testes/241 asserções. Os três navegadores de gestão normal,
caixa da Família e preparação/decisão no Admin passaram. O teste determinístico de snapshot
antigo do agendamento também passou; a reprodução anterior havia falhado na implementação antiga.

F08/F17 seguem isolados, sem migrations aplicadas em staging. Continuam necessários a composição
completa de autonomia/dependência, os leitores e o encerramento das fontes por idade, a ponte de
experiência mantendo o perfil histórico e a revisão dos fluxos destrutivos. A regra de exclusão
definitiva/união de perfis com outros responsáveis afetados foi aprovada pelo usuário em seguida,
como registrado abaixo; é distinta da concordância bilateral para retirada de responsável.

Decisão posterior do usuário: exclusão definitiva ou união de perfis exige confirmação explícita
dos responsáveis afetados; equipe apenas em disputa ou recuperação. O requisito está aprovado.
Implementar consentimento específico da ação e proteção do histórico/acesso de cada afetado;
não liberar a ação unilateral apenas removendo a restrição legada ao responsável principal.

Integração de staging b4998a4700 preservada nesta branch. Sondagem somente leitura em
11/12/2026 12:59UTC no Members de staging:321 migrations,0319_multiplayer_parent_controls
presente pelo hash918e7288...,0319 isolada de F08 ausente pelo hash8ec3ea45... e nenhuma
das duas colunas de dependência criada. Recibo local members-continuity-inventory.json.
O checkpoint c7904bb072 foi preservado na tag qa-familia-continuidade-pre-multiplayer-20261211.

Os únicos conflitos de merge foram journal/snapshot0319. Foram escolhidos integralmente
os arquivos gerados já integrados/aplicados. A migration provisória não aplicada foi retirada,
e o gerador oficial produziu0320_family_dependency_allocations,when1796994042498,posterior
à0319 when1796978701627. A DDL nova é equivalente à anterior, e prevId deriva do snapshot
aplicado; nenhum SQL/journal/snapshot/when foi editado à mão. Colunas seguem opcionais para
o legado e o par novo conserva sua CHECK/índice; sem atualização de dados ou aplicação remota.
Focais27/80 em três arquivos passaram. O workflow isolado agora qualifica também Members,
chaves do Multiplayer, migrations no PostgreSQL18 e tipos Kids. Exige recibo remoto novo.
F08/F17 e o consentimento destrutivo continuam incompletos e não podem ser publicados.

## Concordância destrutiva: implementação e provas em andamento

A árvore6b86554c38 integrou a migration aplicada do Multiplayer e passou os13jobs isolados.
A prova de exclusão em bef8b4b02b/48790618548 reproduziu quatro falhas: arquivo imediato,
restrição ao principal, falta de nova concordância após mudança de guarda e ausência de
conferência dos demais signatários. A coleta passou a usar estadoawaiting_consents: o perfil
fica ativo, e os sete dias só começam no último aceite. A resposta pública pendente não traz
data de apagamento. Cada pessoa usa a própria sessão recente; a exclusão própria do titular
adulto segue independente. A interface permite conferir o mesmo pedido, sem inventar nonce novo.

A etapa c56fc2ae5b/48794360040 aprovou SQL471/3135, borda37/537, Admin32/241 e navegador.
Preparação do banco de authority levou4592.565ms e a de consensus624.522ms. A rodada anterior
62c747e871 parou antes dos casos de authority ao ultrapassar5s de preparação. O prazo de
preparação foi separado do dos testes; os comandos conservam a janela transacional original2s.
O job de tipos Família reprovou uma opçãoexact de Testing Library, retirada na etapa seguinte;
essa etapa não é qualificação integral verde.

69d69fe888/48795019277 reproduziu três falhas da junção: primeiro aceite liberava a fila,
outro afetado não podia conferir a prévia e nova guarda não bloqueava a cerca. O backend novo
guarda aceites parciais em pending_consent, sem marcar consentimento final. Todos conferem a
mesma prévia e escolhas, com hash específico da ação em cada recibo. As relações, versões e
provas são relidas antes da cerca, do vínculo e do propósito de aplicação; perda de escopo
aciona a volta existente. A volta continua possível após perda de autoridade, para restaurar
os dados pelos recibos reais. O trabalhador não exige que os signatários continuem conectados.

Os comandos compartilham contas → cercas da escola, quando aplicáveis → perfis → sessão/ação,
com ordenação, limite de um ou dois perfis e prazo físico original2s. Exclusão e junção não
podem iniciar efeitos concorrentes sobre o mesmo perfil. O leitor usa snapshot e orçamento
físico, e encerra a autorização por idade/prova. Contratos portáteis da junção foram separados
dos hashes de servidor para a interface poder validar respostas sem importar crypto do Node.

O ledger parental de exclusão fica privado no Auth em parental_consent. O propósito que os
pares recebem conserva o formato/hash parental anterior; eles não precisam dos SIDs e provas
de cada responsável. As migrations0068–0070 foram geradas oficialmente e permanecem isoladas,
sem aplicação em staging. Não houve renumeração manual nem aceite fictício do legado.

Prova local atual37/125 em quatro arquivos passou. A árvore nova precisa de SQL e tipos remotos.
Ainda falta terminar a interface/descoberta das concordâncias da junção, atualizar as fixtures
legadas com sessões/provas reais, conferir exceções nominais da equipe e concluir F08, além
dos gates globais, integração e staging. Nada deste bloco declara a revisão integral concluída.

Rodada0ca97913b8/48801353894: os13jobs passaram, incluindo SQL475/3151 e os nove
checks de tipos. A árvore824262fdc9/48804323366 passou SQL, navegador e oito tipos,
mas Auth reprovou a assinatura nullable do adaptador de sessão na fixture antiga do loteM.
O adaptador passou a recusar sessão ausente como o serviço canônico; não foi relaxada a
autorização. A suíte antiga do trabalhador, agora com login/provas reais, passou no jobSQL.

A interface tinha cinco regressões reproduzidas (22pass/5fail), e a descoberta tinha outras
três (28pass/3fail): espera afirmava execução, aceites fixos não eram apresentados, respostas
de outra junção/sessão podiam trocar a tela e falhas de consulta sumiam como ausência de par.
As correções usam contratos portáteis validados, escopo de instância/sessão, aborto e prazo
de transporte. Aceites pendentes usam consulta manual; preparo e execução mantêm o polling.
Reautenticação não submete o aceite: a pessoa deve marcar e confirmar de novo. Uma tentativa
com resposta perdida mantém o mesmo corpo e escolhas. O responsável de qualquer perfil
afetado pode descobrir o pedido existente, inclusive o iniciado pelo bilhete, sem criar outro.

Provas locais:43pass/130assert nos três arquivos da tela/BFF/bilhete; Core16pass/57assert
em contrato/hash e concordância. Adicionada prova Chromium com componentes reais, fontes,
320–1280px, reautenticação, resposta perdida, escolhas fixas e troca de sessão em voo.
Essa prova nativa e os tipos/SQL da árvore modificada ainda precisam de execução remota.
As exceções nominais da equipe, F08, integração e staging continuam em aberto.

Integração seguinte preserva a frente Conheça e staginge10bea1fb1. Sondagem somente leitura
no Members em11/12/2026 15:14:46UTC: fonte81a85e558e,322 migrations,0320_conheca_block
aplicada pelo hash94112677..., SQL privado de dependência ausente e zero colunasF08.
Recibo local members-continuity-inventory-v2.json. A árvoref785af9612 está preservada na
tagqa-familia-continuidade-pre-conheca-20261211. Resolvidos somente conflitos gerados:
histórico0320/journal integrado preservado, tema Família regenerado oficialmente a partir
do CSS combinado e migration privada não aplicada regenerada comdb:generate.
O resultado0321_family_dependency_allocations,when1797002148727, tem SQL idêntico ao
privado anterior (hash8ec3ea45...) eprevId apontando para o snapshot0320 integrado.
Sem edição manual de SQL/snapshot/journal/when, sem DML e sem aplicação em staging.

A prova nativaeccddd3df4/48809462315 reproduziu botão de concordância maior que o cartão
em320px (captura preservada). A base dos quatro estilos de botão Família passa a permitir
quebra de linha e largura máxima do recipiente, com altura/padding para o texto completo.
O tema de aula foi regenerado pelo script oficial e conferido. A rodada dessa correção e
da árvore combinada precisa de novos recibos; os13jobs deecc tiveram uma única falha,
justamente a geometria do navegador. Não foi declarada uma rodada inteiramente verde.
