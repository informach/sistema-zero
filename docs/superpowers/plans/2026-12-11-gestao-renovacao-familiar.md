# Gestão da renovação pelos dois adultos

F47 da revisão integral. Fonte: proposta completa, capítulo7, «Compras e assinatura».
Ambos os adultos administram o pacote e cancelam a renovação, com confirmação e aviso aos dois.
Novo pagamento depende de aceite de quem contrata. Cartão, dados fiscais e compras pessoais
continuam restritos ao titular. A instrução do usuário autoriza corrigir as lacunas encontradas;
esta correção não altera os preços nem cria regras comerciais adicionais.

## Desenho

O Funil possui o contrato familiar aceito, seus componentes, cobranças e fontes entregues.
O Auth possui a sessão regular e a permissão financeira atual, independente da guarda.
O Payments continua sendo o único executor do cancelamento perante a operadora.

A conta recebe uma projeção familiar privada e paginada, sem usar «minhas assinaturas» do
comprador. A confirmação referencia um contrato mostrado, mantém uma operação idempotente
e registra a autoridade atual antes de criar a intenção durável. O ciclo retoma essa intenção
sem inventar um comprador nem repetir novas compras. Os dois adultos atuais recebem aviso
idempotente; falha no aviso permanece na fila, sem desfazer o cancelamento solicitado.

Alternativas descartadas: ampliar o filtro por e-mail em Payments exporia dados privados;
usar a guarda como autoridade financeira confundiria propósitos; cancelar diretamente no
provedor pelo BFF duplicaria o executor e perderia seus mecanismos de reconciliação.

## Restrições

- Sessão própria regular, SID documental, origem, corpo limitado e confirmação de identidade
  recente nas ações sensíveis; perfil infantil, suporte e desktop não administram cobrança.
- Autoridade financeira atual `manage_billing`; janela original de2s, sem HTTP sob locks.
- Somente o pedido familiar aceito e sua cobrança original autorizam o cancelamento interno.
  Nunca aceitar subscriptionId arbitrário enviado pelo navegador como prova de propriedade.
- Acesso preservado até o período pago; cancelar não estorna nem retira guarda ou autoria.
- Tabelas e migrations oficiais; nenhum backfill inventado, nenhum lançamento em produção.
- Consultas e RPC em lote, páginas limitadas e fila com lease/CAS entre réplicas.
- Estados desconhecidos permanecem indisponíveis/em conferência, sem declarar sucesso falso.

## Execução

1. [ ] Contratos Core para página familiar, comando confirmado e recibo mínimo, sem cartão,
   identificadores da operadora, e-mail ou metadata financeira. Testes de fronteira estrita.
2. [ ] Projeção factual em lote no Payments e cancelamento interno restrito ao Funil,
   vinculando consumidor, pedido e cobrança aos metadados originais da assinatura. Reutilizar
   CancelSubscriptionService e o registro CUSTOMER com o ator real; sem novo dialeto de recibo.
3. [ ] Store no Funil: página limitada de contratos válidos pelo snapshot/hash, intenção
   imutável, destinatários atuais, fila de efeito/avisos com lease/CAS e timeouts físicos.
4. [ ] Aplicação e DI: compor sessão + família/participantes atuais antes da transação;
   executar fora dos locks e reconciliar respostas perdidas pela mesma intenção.
5. [ ] Gateway, ações familiares e BFF compartilhado, aliases mínimos; tela da Conta com
   confirmação, período preservado, pendência honesta e reautenticação sem auto-confirmar.
6. [ ] Provas negativas de comprador versus segundo adulto, terceiro, guarda sem permissão
   financeira, SID trocado, autoridade vencida, contrato alheio, snapshot corrompido, concorrência,
   repetição, perda de resposta e falha de entrega. SQL/Postgres e navegador reais no runner.
7. [ ] Qualificação completa, migrations e implantação oficial de staging; conferir fontes,
   saúde, efeitos e desempenho, mantendo as flags comerciais conforme o aceite editorial real.
8. [ ] Conferir cancelamento/pausa pela rota antiga do comprador e os encerramentos operacionais:
   não manter um caminho familiar que pule a confirmação/avisos, nem inventar ator parental para
   um evento da equipe ou da operadora. Preservar a pausa mensal e os lembretes previstos.
9. [ ] Tornar a recusa canônica needs_review encontrável e tratável pela operação com fatos
   atuais; não liberar novo efeito mediante simples edição de status ou clique sem prova.

## Estado

Fundação implementada e isolada: contratos estritos, projeção em lote e executor Payments
preservando a origem CUSTOMER e o ator real. A fronteira exige HMAC, token interno e finalidade
do Funil e recusa contexto humano. O consumidor financeiro vem da autenticação do serviço,
nunca do corpo. Core/Payments/Gateway passaram nos três tipos completos em c0231057d9,
execução48754005444; SQL3 testes/11 asserções, borda HTTP1/15 e focais13/60, sem falhas.

A primeira rodada e52aa19c24 passou nos três tipos, mas a fixture SQL tentou salvar de novo
um agregado com versão inicial já persistida (23505/subscriptions_pkey). A fixture agora relê
a versão gravada antes da alteração. A segunda rodada passou também esse cenário.

0043_family_renewal_requests foi gerada pelo script oficial, apenas uma tabela nova com índices
e constraints; journal43 posterior ao42. Nenhum schema, dado ou configuração deste item foi
aplicado a staging. A autoridade financeira compartilha o leitor atual do Auth com os demais
fluxos; nove testes focais/38 asserções aprovados. Store, ciclo, avisos e interface permanecem
em implementação. F08/F17 seguem em branch independente.

Checkpoint09576e88f1/48759796183/job149896456720:25 testes SQL/117 asserções, zero falhas,
16,57s, incluindo seis cenários novos da intenção. O bloqueio real foi observado e o pedido
reverteu em510ms na janela original de500ms. As migrations0043/0044 só rodaram no banco
descartável. O ciclo, a composição e a borda documental estão sendo conectados; não publicados.

Checkpoint6cbc466450/48760860216:Auth SQL7/28 em2,15s e demais SQL aprovados; cinco dos seis
typechecks passaram. Funnel recusou a leitura de cursor opcional dentro do callback, corrigida
com uma constante local, sem cast. O diretório financeiro usa duas leituras limitadas, nomes
públicos e permissão atual, sem e-mail ou dados fiscais. A nova rodada ainda precisa qualificar
a correção e a composição acrescentada. BFF local:23 testes externos/186 asserções aprovados,
mais as asserções da fixture HTTP nativa. O preload DOM do pacote removia Origin; a fixture
HTTP agora roda fora desse preload, e o SSR conserva seu ambiente DOM no mesmo auxiliar.

Checkpoint6f5005b1dc/48763739170:26 SQL/132 asserções em9,17s, incluindo retomada real
da intenção com perda de resposta e aviso só ao destinatário pendente. Auth SQL e seis tipos
aprovados; o sétimo (Família) encontrou inferência opcional dos headers na fixture, corrigida
em b5e659f13b sem cast. Tela conectada em implementação: famílias e contratos paginados,
permissão/sessão atuais, confirmação explícita, reautenticação sem reenvio automático e
operação preservada na resposta perdida. Prova de navegador e tipos completos no runner
ainda necessários. Incorporados F48 e o isolamento das fontes APT da árvore geral.

Checkpoint c3ed2d7ee3/48767031691:todos os jobs aprovados, inclusive sete tipos completos
e a prova Chromium com componentes/CSS/fontes reais. A primeira prova c3bb82/48766478396
parou no seletor: seu nome acessível incluía as opções. O campo passou a usar rótulo explícito
separado; o teste conservou a busca pelo nome exato. Cinco larguras320–1440px, step-up sem
autoenvio, repetição da mesma operação, resposta atrasada de outra família e troca de sessão
passaram. Recibos/figuras no artefato renovacao-familiar-c3ed2d7ee3247c7cdbf18eccef01681acab3ce38.

Em qualificação adicional:pausa30/60 na intenção compartilhada, com0045 gerada oficialmente
e não aplicada. Lembrete preserva o destinatário titular do mecanismo já existente; o pedido
e o cancelamento avisam os dois adultos financeiros. As rotas antigas não podem mais cancelar
o contrato familiar diretamente. Regressão retirada/restaurada:RED1/1; GREEN28/125 em4 arquivos.
Ainda concluir:remover implementação e telas antigas de pausa que se tornaram inacessíveis,
ampliar casos HTTP/SQL/worker da pausa e qualificar o conjunto. Não publicar o lote parcial.

Limpeza posterior:removidos o envio e o diálogo antigos de pausa do comprador e o executor
financeiro redundante por e-mail. A entrada antiga conserva somente validação/posse e orienta
à gestão do contrato, para abas já abertas; nenhum efeito ou lembrete nasce por ela. O construtor
da pausa exige o executor familiar e a assinatura atual, sem dependência opcional de domínio.
Os cenários antigos foram migrados para a autoridade do contrato:negação sem efeitos, período
pago, repetição, resposta pendente, não-base/anual/contrato alheio e ausência do fim pago. Focais
20/101 em2 arquivos aprovados; tipos globais/SQL/navegador dessa limpeza ainda pendentes.

Antes de promover:conferir também o comprador que deixou de ser participante financeiro,
preservando o direito de interromper sua própria contratação com confirmação e avisos atuais,
sem conceder guarda ou acesso à família. A nova recusa da rota antiga não pode deixar essa
pessoa sem saída. Encerramentos de equipe/operadora e needs_review seguem em implementação.

Checkpoint d8b883a05d/48769245846:os12 jobs passaram, incluindo oito tipos completos,
SQL Funil28/149 em12,48s (avisos anuais e oito cenários de renovação), Auth e Payments,
fronteira HTTP e Chromium com a escolha de pausa. A rodada f2b3efeb66 havia encontrado duas
falhas SQL e de tipos:billing_cycle usa intervalMonths, não months; corrigido no leitor e na
admissão, com assertiva explícita da pausa mensal. Nenhuma migration aplicada em staging.

## Continuação — comprador fora da família e avisos operacionais

O comprador original continua podendo interromper a própria contratação, mesmo depois de sair
da família. A autoridade vem da sessão própria atual e de family_orders.account_id do contrato
imutável. Isso não concede participação, guarda, acesso aos perfis nem nomes dos adultos atuais.
O outro adulto financeiro usa a permissão atual já implementada. Ambos chegam à mesma intenção
e ao mesmo executor, com confirmação recente, sem restaurar o cancelamento direto por e-mail.

1. Auth:fonte interna específica billing_recipients para o Funil, por família, devolvendo apenas
   os0–2 adultos financeiros atuais e janela de2s. Compartilhar predicados/validação do diretório,
   sem transformar a leitura em autorização para o comprador nem inventar um membro ativo.
2. Funil:consulta limitada de contratos comprados pela conta regular, independente da participação
   atual. Reutilizar SQL/paginação/snapshot/hash da consulta familiar. Antes de admitir pedido
   do comprador, conferir account_id+pedido+cobrança+assinatura e reconferir na transação.
3. Autoridade selada distingue participante financeiro e comprador original. No segundo caso,
   vincular conta e alvo exatos; destinatários atuais podem não conter o comprador. Ajustar as
   constraints pelo gerador oficial, mantendo invariantes específicas da autoridade humana.
   A resposta própria confirma o pedido; avisos vão aos adultos financeiros afetados.
4. Conta:mostrar também os contratos adquiridos pela própria conta, sem usar uma família fictícia
   no diretório. Compartilhar a lista/diálogo de renovação e pausa. A escolha do modo de autoridade
   fica no servidor; campos enviados pelo navegador nunca comprovam que alguém é comprador.
5. Encerramento operacional:registrar aviso factual a partir do evento canônico do Payments,
   sem inserir ADMIN/NONPAYMENT/operadora como ator parental na intenção humana. Fila durável,
   idempotência por evento/contrato, destinatários atuais e nenhum HTTP sob locks. Reaproveitar
   a fonte billing_recipients e o envio mínimo; não confundir pedido com confirmação efetiva.
6. Operação:needs_review precisa de fila/inspeção privada e alerta. Retomar só com fatos atuais
   que correspondam à contratação e ao pedido originais; sem botão de forçar cancelamento,
   troca arbitrária de alvo ou simples edição de estado. Reautenticação e registro nominal.
7. Qualificar comprador que saiu, terceiro, comprador com e-mail alterado, outro adulto atual,
   família sem participantes, recusa/tempo da fonte, concorrência e avisos em ambos os caminhos.
   Atualizar a prova pública de navegador e todos os tipos/SQL antes de integrar/publicar.

Primeiro incremento dessa continuação:contrato interno billing_recipients e leitura atual no Auth,
com janela original e limite de dois adultos; sem campo allowed, comprador, guarda ou dados de
contato. O diretório e os avisos compartilham o leitor dos participantes, sem duplicar os
predicados. Adaptador do Funil confere finalidade, família e prazo; ainda não altera a autoridade
de cancelamento. Focais20/84 em4 arquivos passaram. SQL e oito tipos seguem para qualificação;
os contratos próprios do comprador e os avisos operacionais ainda estão por implementar.

Fonte de destinatários e refatoração do diretório qualificadas em eaf72c0d2d/48771990491,
todos os jobs aprovados. Próximo incremento:a autoridade selada de comprador vincula conta,
família e alvo e recusa a consulta da família. O store reconfere o dono real antes até de devolver
replay; participantes financeiros continuam usando a regra atual.0046 gerada oficialmente
distingue a origem da autoridade e permite0–2 destinatários atuais para comprador, sem inventá-lo
como participante. SQL novo cobre terceiro antes/depois do pedido e família sem participantes.
Focais20/96 em4 arquivos passaram. A entrada pública, consulta dos próprios contratos e conexão
do comprador ainda precisam ser implementadas; nenhuma migration deste lote foi publicada.

Para a lista dos próprios contratos em várias famílias, os fatos do Payments precisam viajar
num único lote de até25 pares família/alvo; não fazer um RPC por família. Manter o formato antigo
aceito durante rollout e o consumidor financeiro real derivado da autenticação HMAC. A tela terá
um modo explícito para contratos próprios, carregado sob demanda e reutilizando o diálogo/lista.

Autoridade e0046 qualificadas em a1dd3c26c9/48773373007:todos os jobs passaram, incluindo
oito tipos, PostgreSQL, bordas e navegador. A fonte do comprador segue sem entrada pública.
Próxima qualificação:o Payments aceita também family_renewal_multi_family_facts_v1 no mesmo
canal privado, com até25 pares família/alvo e uma consulta SQL. O formato antigo continua aceito.
Correlação confere finalidade, família e alvo por posição. Focais11/61, incluindo HTTP real,
passaram; nova prova SQL das25 famílias e tipos completos ainda necessários.

Lote entre famílias qualificado em f7d0493fca/48774255267:todos os jobs aprovados. A consulta
própria agora compartilha o leitor SQL, contrato/hash e períodos com a consulta familiar, mas
filtra account_id antes do limite. A conferência de posse usa conta/família/pedido/cobrança/
assinatura. O cancelamento do comprador filtra também o dono antes do replay, retornando a mesma
ausência para contrato inexistente ou alheio.0047 cria o índice da paginação por comprador.
Novo SQL cobre duas famílias, outro comprador na mesma família, continuação e ausência.
Ainda falta conectar a entrada pública e o seletor de modo da tela.

Inventário remoto somente leitura em11/12/2026 11:43UTC, nos serviços explícitos de staging:
Funil0 pedidos,0 assinaturas ligadas e tabela family_renewal_requests ausente; Payments0
assinaturas family-order-v1. Fontes dos dois serviços:eb1a1ed6a6. O índice novo não alcança
contratações existentes nesse ambiente. Recibo local renewal-inventory.json e sondas PID1
signal-runtime-3e9f118f-validated-launch.json; nenhum dado ou estado financeiro alterado.
Antes da publicação final, revalidar esse inventário e considerar consolidar as migrations
provisórias não aplicadas pelo gerador oficial, preservando a história já aplicada e os recibos
dos commits qualificados. Não editar SQL gerado, journal, snapshot ou timestamps à mão.

Entrada própria conectada ao BFF/Gateway/Funil, com sessão documental e corpo estrito. A lista
faz uma leitura em lote entre famílias; o cancelamento escolhe a autoridade no servidor e
reconfere o comprador sob lock. A tela para esse modo ainda não está conectada.
Prova negativa SQL5f5436f062/48776667981 reproduziu perda de microssegundos no cursor
(.123456Z virava .123Z), podendo omitir um contrato da página seguinte. O cursor agora vem
do timestamp UTC6 do PostgreSQL, mantendo a ordenação/indexação original. A mesma execução
encontrou uma asserção de privacidade instável:4242 podia ocorrer num UUID legítimo. O teste
agora inclui esse UUID deliberadamente e confere as chaves públicas exatas de cada fato.
Focais locais15/51 em4 arquivos e Biome11 arquivos passaram; SQL corrigido e oito tipos
seguem para nova qualificação remota. Pausa só é oferecida com status renewing, conforme
o executor canônico, e a frase de período desconhecido não afirma que já houve pagamento.

924d07d544/48778765045 aprovou PostgreSQL do Funil33/187 e Payments4/40; a regressão UTC6
passou16ms, a entrada própria29ms, e25famílias foram conferidas em uma consulta124ms no banco
descartável. Esses tempos não são latência de staging. O tipo do Funil encontrou o Pick da porta
HTTP sem ownedForAccount:incluir o método real, sem cast. Os demais gates ainda devem terminar.
A tela agora oferece modo explícito de compras próprias, com carga sob demanda, sem depender do
diretório atual. Lista, diálogo, sessão, paginação e nonce são compartilhados; cada linha conserva
sua família factual. A prova controlada de navegador foi ampliada para comprador sem participação,
duas famílias, nenhuma divulgação de integrantes e envio do alvo correto; ainda precisa rodar.

380d44783e/48779270553 aprovou os tipos do Funil com a porta própria. A prova de navegador
chegou ao diálogo do comprador sem participação, mas buscava como texto exato só a primeira
frase de um parágrafo com duas frases. O seletor foi corrigido para conferir o parágrafo inteiro,
preservando a exigência de não afirmar um período pago desconhecido. Não houve alteração de
timeout ou do comportamento para acomodar o teste. Nova prova remota necessária.

ea6eb1521b/48779957220 passou nos12jobs, incluindo oito tipos, SQL e navegador ampliado.
A captura comprador-sem-participacao-320.png foi inspecionada:controles/textos legíveis,
duas contratações distintas e sem corte horizontal. O transporte continua controlado; não
é prova de uma sessão de comprador em staging. O lote ainda não foi integrado/publicado.

Alertas operacionais:renewal_needs_review não correspondia à convenção error|failed e podia
ser emitido antes do CAS de conclusão. O evento agora é alertável e só sai após persistência;
pedidos ainda incertos com30min ou mais geram renewal_confirmation_failed, sem mudar para
cancelado ou interromper a retomada segura. Recibo local negativo1/3 antes, positivo4/36
depois; conjunto de autoridade/gateway/ciclo12/69 aprovado. Dois cenários SQL novos cobrem
recusa e pendência prolongada com registro/avisos reais descartáveis e ainda precisam rodar.
Continuam faltando a fila/inspeção nominal da equipe e os avisos factuais de encerramento
operacional; um alerta sozinho não encerra essa parte da revisão.

A árvoreb2252414a4/48782323307 passou os12jobs (oito tipos, SQL e navegador).
Em seguida foi integrada à candidata privada de continuidade/responsáveis, sem conflitos
e sem publicação. Focais combinados29/134 emCore/renovação e8/15 nas bordas passaram.
Nova composição exige recibos próprios; os anteriores não qualificam o merge.
Permanecem a fila nominal, inspeção/retry factual, avisos operacionais e o complementoF08.
Não houve cobrança, mensagem real ou aplicação de migrations em staging nesta integração.

A revisão da sessão factual levou a um protocolo adicional opt-in noAuth: a resposta antiga
continua idêntica; somente um pedidoincludeAuthentication:true recebe a última autenticação
persistida e o fato de senha preparada. Essa informação não concede papel ou licença.
A capacidade do Funil confere a autenticação real e limita irreversivelmente sua janela.
A porta solicita essa conferência nas ações já classificadas como sensíveis; a renovação
reconfere a capacidade também no serviço e no store, inclusive antes do replay.
Teste HTTP controlado comprovou recusa de fonte antiga/indisponível e de autenticação antiga
mesmo comauthTime recente na borda. OTP recente continua válido sem senha preparada.
Focais87/402 em nove arquivos e8/31 em autenticação/capacidade passaram; SQL e tipos da
árvore modificada continuam pendentes. A fila nominal e os avisos factuais ainda faltam.
