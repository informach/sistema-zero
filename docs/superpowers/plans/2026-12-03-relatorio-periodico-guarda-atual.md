# Relatório semanal com destinatário atual

P1-02 ainda não tem aceite. O cron atual enumera `account_id` histórico e não
consulta guarda atual. O dashboard interativo já tem autoridade própria, mas a
sessão parental dele não pode ser inventada para um job.

1. Preparar uma fonte Auth privada de finalidade fixa `weekly_parent_report_v1`.
   Enumerar pares responsável/perfil pela guarda vigente e ponte legada apenas
   quando não existe custódia nem histórico de guarda. Enumeração não autoriza
   entrega. Paginação por tupla explícita; nenhuma dependência financeira.
2. Qualificar novamente um lote exato antes da leitura/entrega: responsável ativo,
   e-mail atual, permissão `read_progress`, prova correspondente à ativação,
   perfil admitido e geração Auth UTC6/origem A. Janela original máxima de 2 s,
   snapshot RR e orçamento por SQL, sem fabricar SID. Não aceitar lote parcial.
3. Extrair somente a projeção local já usada pelo dashboard, deixando suas
   cercas parentais intactas. O job terá uma cerca de finalidade própria e
   reutilizará os mesmos fatos, sem novo motor nem fallback por comprador.
4. Substituir cron, preservar opt-out, calendário e dedupe. Requalificar a
   destinação após produzir o resumo e antes de aceitar o envio; e-mail, perfis,
   gerações e conteúdo devem corresponder à operação. Recusa/indisponibilidade
   não marcam envio, não produzem zeros e não retomam a conta histórica.
5. Provar A revogado/removido e B atual, C distinto, UUID coincidente, limite e
   paginação, mudança de guarda/geração, prazo e Auth indisponível. Depois,
   composição e teste integrado com mensageria explicitamente simulada.

Sem novas tabelas por iniciativa desta unidade. Fonte preparada não conclui o
cron: os passos 3–5 e a integração são gates obrigatórios, não trabalho opcional.

## Estado da integração — 03/12/2026

Fonte Auth, contexto privado, preferências próprias e leitor factual estão implementados.
O leitor conserva a projeção interativa existente, confere a geração UTC6 contra a
âncora canônica e aplica o mesmo instante observado ao lote inteiro. O opt-out é
lido no mesmo snapshot; desativado é recusa explícita, sem produzir resumo vazio.

O Messaging reutiliza Message/outbox/unique/worker e ganha uma coluna privada e
uma guarda SQL diferida, sem nova tabela de recibos. O aceite é um fato distinto
do envio pelo provedor. A admissão termina na próxima segunda03Z; a retenção não
apaga um recibo enquanto essa admissão permanece aberta. Depois de encerrada,
ausência de histórico nunca significa permissão para reenviar.

Revisão da exigência técnica: não é necessário congelar um candidato UNKNOWN num
journal durável. A intenção lógica é o locator responsável+geração+semana. O cron
consulta status antes de montar o resumo. Um status not_found não prova que a RPC
anterior nunca chegou; permite que outro candidato atual dispute o PRIMEIRO CAS.
Somente um Message/outbox vence. O202 deve corresponder ao candidato; no409 ou
ACK perdido, status reconhece o vencedor por locator, sem exigir o hash perdedor.
Nunca reescrever uma Message aceita ou inventar outro id de propósito para evitar409.

A DI foi trocada para o cron por guarda e lock de sessão, com espera no stop.
O aceite integrado com Messaging e a fonte qualificada dos jogos passaram no probe
real Auth/Members/Hub/Gateway/Messaging/PostgreSQL1/9, com ACK perdido após202,
Message/outbox únicos e repetição sem reenvio. Sem worker/provedor SMTP. Faltam
tipos remotos dos deltas posteriores ao snapshot15, revisão final e operação no
mesmo SHA em staging.
As provas atuais e seus limites estão em coordenacao-frentes.md. Não há aceite
da P1-02 nem autorização derivada para ativar guardas positivas comerciais em sombra.

## Orquestração e primeiro aceite — decisão de 03/12/2026

A intenção lógica é responsável + geração Auth UTC6 + semana, conforme
`parentReportIntentKey`. Não haverá journal adicional para o cron. Consultar status
antes de produzir fatos/resumo. `accepted` encerra; `not_found` permite preparar um
candidato ao primeiro aceite, sem provar que outro RPC não está em voo. Messaging
garante um único INSERT e outbox por intenção. Após ACK perdido ou409, consultar
o mesmo locator e reconhecer o vencedor sem exigir o hash do candidato perdedor.
Snapshots concorrentes anteriores ao primeiro aceite podem divergir, desde que
cada candidato passe pela fonte atual; não prometer qual venceu nem alterar um
Message já aceito. Essa decisão substitui a exigência anterior de journal/payload
imutável após UNKNOWN. Aceite não significa envio. Semana encerrada nunca é reaberta.

`SendCurrentParentReportsService` fica separado do construtor legado até a troca
explícita de DI. Enumera páginas Auth completas e grupos de responsáveis inteiros,
inclusive quando atravessam páginas; `batchLimit` limita grupos por lote, não o
prefixo do ciclo. Grupo maior que100 é pendência explícita por limite dos contratos,
sem enviar primeiros100 e sem impedir outros grupos. A montagem final usa lock
de sessão, sem manter uma transação SQL aberta durante os RPCs do ciclo.

`buildParentReportCommand` em `application/parent-report/parent-report-command.ts`
é o único projetor do cron e da fonte final de aceite. Nomes, gerações, origem A,
versões e base de guarda vêm do propósito Auth; fatos e opt-out são lidos juntos
no RR qualificado. A primeira leitura usa `observedAt=request.window.checkedAt`;
o aceite tem nova janela curta, conservando esse observedAt original ao reler fatos.
O resumo mantém todos os filhos, recortes e indisponibilidades explícitos, corta
detalhes em ordem determinística até40000 caracteres e inclui marcador e link para
a Área dos pais. Nenhuma licença ou aquisição de habilidade é inferida.

Root mantém fatos/prefs, fonte de aceite Members, rotas/Gateway e composição;
a frente de Messaging mantém aceite/outbox. O cliente Members→Gateway assina o
corpo real por HMAC, só usa os paths Core, recusa redirects e correlaciona os recibos.
Erros/ausências não geram resumo vazio, marca de envio ou fallback pela conta histórica.


## Integração de publicações e prazo final — 03/12/2026

A composição usa `ParentReportSnapshotReader`: opt-out e fatos locais no mesmo RR;
em seguida, Hub qualifica a coorte completa por propósito Auth próprio, sem SID
parental fabricado. O produtor Members usa chave HMAC dedicada. O Hub conserva
namespace, origem A e geração UTC6 de cada publicação; as fences adultas do criador
não apagam a criança. Período SQL semiaberto preserva microssegundos.

A página de até10 jogos por filho é um recorte do e-mail, sem alterar inventário ou
limite de biblioteca. `hasMore` e classificação pendente aparecem no resumo;
indisponibilidade opcional vira aviso, não zero. Negação de guarda, eco/hash ou
protocolo inválidos abortam o preparo. O prazo só encolhe até o menor limite Hub;
a fonte final o propaga até o aceite. O mesmo projetor produz e reconfere o texto.

Prova Root: `.tmp/parent-report-games-full-stack-second.log`1/9 real, incluindo jogo
publicado factual. Focais de lease/protocolo/ciclo16/327. Não houve mensagem real,
SMTP, alteração de ambiente ou migration remota. As novas variáveis e migrations
do Messaging0004/0005 ainda precisam qualificação e aplicação em staging.
