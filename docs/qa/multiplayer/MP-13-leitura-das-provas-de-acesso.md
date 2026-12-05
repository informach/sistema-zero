# MP-13: provas correntes dos acessos

Checkpoint local de 01/12/2026. O cálculo da janela e os consumidores efetivos ainda estão em implementação.

A migration customizada 0206 acrescenta uma consulta estável e limitada aos metadados correntes. O leitor privado confere dono, cabeça/histórico, versão do normalizador, recibo físico, expiração natural, auditoria própria e definições seladas. Não materializa capturas financeiras nem os corpos canônicos dos períodos. Não altera a matrícula ou o relógio da evidência financeira.

A licença usa a versão/input-hash corrente da fonte e seu contrato original. O manual usa a própria auditoria e conserva sua independência quando o financeiro estiver em revisão. `licensed_current` e `manual_current` são atualidade de prova, não uma permissão ou um prazo. Ausência de registro financeiro requer qualificação da autoridade original; não produz fallback positivo.

O transporte SQL privado aceita até 4.096 IDs e 4 MiB de metadados, normaliza UUIDs, recusa duplicações, copia o relógio antes do await e só retorna depois de conferir o lote inteiro. Os valores são imutáveis. A consulta não autentica um usuário por receber um UUID; o chamador continua responsável pelo contexto autorizado.

Evidência: 108 testes SQL passaram, com 576 verificações; tipos completos de Members e dos testes de Multiplayer, Biome e diff passaram. Os casos incluem dono diferente, recibo/fonte ainda não reconciliados, campos físicos ativos com auditoria desconhecida, exclusão, natural expiry, manual independente sob advertência real do provedor e observação de curso depois do lease de hospedagem. O lote de 4.096 pedidos, com uma matrícula própria e 4.095 ausentes, levou 158 ms. O custo de milhares de fontes positivas e das agregações permanece pendente.

O modelo imutável de leitura foi conferido separadamente em 200 testes de domínio, com 5.842 verificações. As portas produtivas ainda não o usam. Próximo: predicado booleano e união contínua com períodos indexados, depois serviços, mappers e SQL direto. O consumidor público financeiro continua fechado. Nenhum ambiente externo foi alterado.

## União por curso e recibos imutáveis

Continuação de 01/12: migrations customizadas 0207/0208, porta de leitura por conta e implementação SQL. O predicado atual consulta os períodos comprovados; a união contínua segue vizinhos indexados, sem atravessar lacunas. O recurso pode usar várias compras e uma chave da audiência. A decisão conserva a matrícula primária e suas datas originais, com uma janela separada para o curso. Três compras reais consecutivas resultam em acesso contínuo até maio de 2028, enquanto o primeiro recibo continua vencendo em maio de 2027. No início da terceira compra, a matrícula primária muda por relógio, sem job.

O leitor recebe original e resolução no mesmo statement MVCC. IDs estrangeiros/ausentes retornam null; matrícula própria sem prova retorna revisão. Não há atualização de fonte, RPC ou renovação de lease na leitura. A leitura de corpos possui orçamento de 16 MiB, com conferência no servidor antes da transferência; um corpo excessivo ou um conjunto excessivo não retorna resultados parciais. O limite de 4.096 candidatos por curso é verificado antes da qualificação. A concessão histórica manual ainda requer qualificação de sua autoridade original; esse caminho projetado não presume permissão por ausência de cabeça financeira.

Passaram 119 ensaios SQL em quatro arquivos, com 670 verificações, em 78,18 s. Cobrem leitura imutável, propriedade, auditoria desconhecida, exclusão, expiração, manual independente sob advertência financeira real, ambas as chaves de público, origem própria indisponível com outra compra válida, futuro empilhado, orçamento e entradas inválidas. O conjunto de 4.097 candidatos foi recusado em 5 ms. Os 128 produtos foram commitados em 4.123 ms desde a observação original, ainda sujeitos ao lease produtivo de 15 s. O timeout externo desse teste foi alinhado para 20 s, com asserção explícita do prazo original menor que 15 s: o timeout padrão de 5 s abortava um fluxo válido e deixava a transação em andamento durante o teardown. Nenhum prazo financeiro foi ampliado.

Os testes matemáticos anteriores passaram em nove cenários SQL e 325 verificações, incluindo 8.192 definições e recusa indivisível de uma cadeia acima do limite. Tipos completos de Members e do grafo de testes de Multiplayer passaram. A última verificação incremental desse grafo levou 11,13 s. Recibos: `.cache/mp13-resource-workflow-optimized-sql.log`, `.cache/mp13-resource-model-final-types.log`, `.cache/mp13-workflow-final-test-types.log` e `.cache/mp13-access-component-capacity-sql.log`.

## Eficiência da execução

O levantamento encontrou 4.216 arquivos comuns aos grafos de tipos de Members (5.315 arquivos) e dos testes Multiplayer (4.757 antes do novo teste de histórico). A validação durante o ciclo passa a usar o grafo pertinente, com conferência completa no fechamento do lote. Não havia espera por CI do GitHub nesta frente local.

O preparo SQL repetia uma transação por migration em cada arquivo, inclusive no banco já atualizado. Agora verifica uma vez o prefixo completo de hashes e datas, usando uma transação e oito comandos em 26 ms no replay medido. Somente migrations ausentes são aplicadas; cada uma mantém seu commit e sua conferência sob lock, incluindo avanço concorrente. Os testes reais cobrem dois executores, retomada do prefixo anterior à hospedagem, histórico inalterado e rejeição de hash antigo, timestamp e sufixo adulterados. O guard do ambiente descartável permanece obrigatório.

Este lote não encerra o item 4 dos leitores: ainda faltam os consumidores produtivos, mappers e SQL direto, além da qualificação histórica e do consumidor financeiro completo. A abertura pública continua fechada. MP-29 foi reservada à sessão do editor, em worktree própria. Nenhum push, deploy ou banco real foi utilizado.


## Autoridade independente nativa

Continuação de 01/12: migrations 0209/0210 e concessões novas de cortesia/presente. O contexto privado vem do Admin autenticado ou da entrega HMAC autenticada. O writer captura o recibo original e confirma inserção nova, definição selada e cabeça atual na mesma transação. Uma linha histórica já ativa não pode ser reetiquetada como recibo original. Os grants preservam produto, origem, snapshot e prazo aceitos e não criam fonte financeira nem hospedagem.

A reconciliação usa o histórico próprio completo do Admin e aceita apenas o avanço físico comprovado de vencimento natural entre ações. Revogar corta a janela original; restaurar concede somente a janela finita solicitada, preservando a lacuna. As leituras usam metadados de identidade protegidos na gravação, sem recalcular o snapshot a cada consulta. Prova ausente continua em revisão.

A revisão encontrou uma fronteira não atômica no grant-manual anterior: o marcador de entrega era gravado depois das matrículas. Agora o marcador nativo, os originais e as janelas confirmam juntos, inclusive quando todos os itens já existiam. Uma entrega concorrente perdida reverte seu lote inteiro. O ciclo de retenção conserva esses IDs opacos de entrega, pois apagar o marcador permitiria reconsultar outro catálogo e acrescentar itens em um replay. Os IDs reais de referrals são estáveis por resgate, oferta/curso e modalidade; não foram fabricados novos identificadores comerciais.

Passaram 17 testes de domínio (66 verificações) e 14 testes SQL/HTTP reais (87 verificações). Cobrem autenticação do Admin e HMAC, concorrência de executores e contas, rollback após original/definição, exclusão terminal, recusa de reetiquetagem legada, guarda contra CAS sem reconciliação e vencimento natural. A simulação de confirmação perdida retorna erro depois do commit real; o replay funciona mesmo após remoção da oferta do catálogo e execução da retenção, sem mudar o prazo. O presente com 15 dias reais e sete divulgados conserva a visita permanente e não recebe hospedagem.

A regressão de Members passou com 3.056 testes, 861 ignorados sem banco e 27.318 verificações em 129,65 s. Os testes SQL ficam no runner descartável, não são considerados cobertos pelos skips dessa regressão. Os ajustes seguintes foram de tipagem, projeção da asserção SQL e formatação. Os tipos completos de Members e dos testes de Multiplayer passaram. A consolidação SQL passou nos cinco arquivos: 108 ensaios em quatro arquivos (600 verificações, 61,77 s) e 39 em dois arquivos (244 verificações, 23,36 s), com os 14 casos nativos repetidos no fechamento. São 133 ensaios distintos. A primeira compra financeira, seus visitantes, estorno, Admin, outbox e exclusão continuam conferidos. Os 128 produtos foram commitados em 4.109 ms desde a observação original, abaixo do lease de 15 s.

Os testes de falha de constraints diferidas conferem a confirmação de uma transação explícita. O driver local pode resolver um statement isolado antes do erro diferido de autocommit; uma promessa de UPDATE resolvida não prova que o commit foi aceito. Os writers produtivos deste lote usam transações explícitas.

Evidência local: `.cache/mp13-native-final-domain.log`, `.cache/mp13-native-atomic-sql.log`, `.cache/mp13-native-members-regression.log`, `.cache/mp13-native-consolidated-sql.log`, `.cache/mp13-native-paid-compatibility-sql.log`, `.cache/mp13-native-final-members-types.log` e `.cache/mp13-native-final-test-types.log`. O teste de autenticação usa o contexto de gateway sintético e o serviço HTTP real de Members, sem alegar homologação do JWT externo de Auth. Catálogo e repositório de cursos são fixtures; matrículas, originais, auditoria e leitura são SQL reais.

Este checkpoint não qualifica automaticamente presentes/manuais históricos, não conecta ainda todos os consumidores produtivos e não encerra MP-13. Nenhum ambiente externo foi alterado.


## Consumidores do curso e lista de direitos ativos

Continuação de 01/12 após `28f0c9a16`: `resolveCourseAccess` distingue atividade comprovada, inatividade conhecida e revisão. `CheckAccessService` devolve modelo imutável mais janela própria do recurso. Uma prova em revisão resulta em 503; ausência conhecida resulta em 403. Equipe e vagas ao vivo continuam com sua autoridade virtual explícita, depois das verificações existentes. O detalhe do curso usa a janela comprovada do recurso, sem trocar a validade no recibo original.

`listActiveByUser` passou a retornar somente modelos de leitura comprovados e limitados. A seleção e a conferência final não recebem agregados de escrita: uma revogação ou exclusão entre os dois statements não vira permissão. A leitura de cada original e de sua prova permanece no mesmo statement MVCC. `findById`, `findByIdempotencyKey`, `listByUserId`, CAS e gravações conservam o estado persistido. A ausência de provas históricas não é transformada em autorização positiva.

A integração revelou fixtures cujo produto físico era um UUID e cujo snapshot apontava para o literal `p`. Os produtores dessas fixtures foram corrigidos para usar o mesmo produto, preservando o cenário comercial. A validação do modelo não foi enfraquecida. Dois testes que mutavam o retorno de `listActiveByUser` agora recarregam o agregado por `findById`; o compilador passou a impedir esse uso de um DTO de leitura como comando de escrita.

Passaram os 218 testes selecionados de domínio e fluxos de pais, conteúdo, aulas ao vivo, Jornada, chaves das duas audiências, presentes, degrau da família e Maestrias (897 verificações, 11,38 s). Os tipos completos de Members e dos testes Multiplayer passaram. Os 16 cenários SQL/HTTP nativos passaram (106 verificações): incluem o uso real do repositório no HTTP do curso, revogação, restauração finita, corte por relógio sem job, ausência conhecida, legado não qualificado e uma autoridade independente válida ao lado de um legado em revisão. O histórico original da cortesia permanece intacto.

O cenário financeiro de três compras reais também atravessa o HTTP de Members: a tela expõe maio de 2028 e o primeiro recibo permanece em maio de 2027. A leitura de curso não renova a evidência monetária nem cria uma observação financeira. Catálogo de cursos e contexto de gateway continuam sintéticos nos testes HTTP; a autorização da matrícula, Payments, originais e auditoria usam o SQL real descartável.

Recibos: `.cache/mp13-runtime-read-targeted-final.log`, `.cache/mp13-runtime-course-http-final-sql.log`, `.cache/mp13-runtime-read-members-final-types.log` e `.cache/mp13-runtime-read-test-final-types.log`. A execução SQL conjunta do fechamento passou com 77 testes, 444 verificações e zero falhas em 49,15 s, registrada em `.cache/mp13-runtime-course-consolidated-sql.log`. A revisão adicional do SHA anterior passou no checkout fixado em `28f0c9a16`: 20 ensaios de Admin e hospedagem, 97 verificações, sem depender dos arquivos editados deste lote.

O item 4 permanece aberto para a união futura dos cards em lote e os leitores administrativos/DTOs de confirmação; SQL direto, lembretes e contagens estão no item 5. Também permanecem a recuperação histórica e a ativação do consumidor financeiro. Esses pendentes impedem promover este checkpoint isolado para um ambiente público.


## Leitura administrativa e estados compreensíveis

O detalhe administrativo lê os originais e a resolução efetiva pelo reader limitado, com relógio explícito. O DTO mantém `status`, versão, origem e datas do registro. Expõe separadamente `accessStatus`, `accessWindow` e `accessEvaluatedAt`. Um registro físico ativo com autoridade não qualificada retorna `activeNow: false` e estado de conferência, mantendo sua data registrada intacta.

O painel usa os estados efetivos do serviço. `Verificar acesso` não é apresentado como ativo nem como vencido. `Sem acesso agora` distingue uma lacuna conhecida de uma prova indisponível. A coluna identifica a validade do registro; quando a janela confirmada difere, mostra seu prazo em uma segunda linha. Respostas de serviços antigos mantêm a compatibilidade anterior.

Passaram 43 testes de Admin/Members (144 verificações), os tipos completos de Members, testes Multiplayer e Admin, e 16 testes SQL/HTTP reais (111 verificações, 7,88 s). Os testes usam o gateway sintético completo, incluindo token interno, papel e situação ativa; a autoridade da matrícula e as consultas do Admin são SQL reais. O caso legado comprova simultaneamente o 503 do curso e o DTO administrativo em revisão. A restauração finita aparece com sua janela própria e conserva a origem.

A conferência visual usou a célula JSX extraída do componente atual, os componentes reais de tabela/selo e o CSS compilado do Admin. Os dados são sintéticos, sem registros em ambientes públicos. Conferidos os tamanhos 1.100 e 390 px: [desktop](assets/MP-13-admin-access-desktop.png) e [tela estreita](assets/MP-13-admin-access-mobile.png). É uma conferência do trecho alterado, não uma homologação do login no navegador. A captura usou Playwright em Node com Chrome isolado; o processo foi fechado.

Recibos: `.cache/mp13-admin-read-closing-targeted.log`, `.cache/mp13-admin-read-wired-http-sql.log`, `.cache/mp13-admin-read-wired-members-types.log`, `.cache/mp13-admin-read-wired-test-types.log` e `.cache/mp13-admin-read-admin-types.log`. A regressão ampla do checkpoint `88837e55f` passou no checkout fixado enquanto este lote era implementado: 3.056 testes, 861 ignorados sem SQL, 27.318 verificações, zero falhas, 101,89 s.

O mapper ainda aceita os agregados dos DTOs de confirmação de escrita existentes; esses chamadores continuam no item 4. Também faltam a união futura dos cards em lote, SQL direto/contagens/lembretes, recuperação histórica e consumidor financeiro. Nenhuma dessas pendências foi marcada como concluída. A revisão e integração dos sete commits da MP-29 iniciaram em branch isolada; a autoria Python da MP-30 pode seguir na outra sessão, sem SDK provisório nem aceite antes de suas dependências.


## Confirmações de gravação com acesso comprovado (01/12/2026)

As respostas do grant manual e da gestão de matrícula agora passam pelo mesmo modelo de leitura comprovada usado no detalhe administrativo. O mapper deixou de aceitar agregados persistidos e não tem fallback positivo baseado no status físico. Origem, versão e datas do registro continuam separados da janela efetiva.

O grant lê a prova depois do commit e captura um horário novo, após as chamadas ao catálogo e a gravação atômica. A gestão administrativa devolve a identidade persistida da transação e consulta o modelo fora dela: uma indisponibilidade da leitura não desfaz uma revogação aceita. A invalidação dos caches de corte ocorre antes dessa leitura. O repositório de consulta usa a conexão de aplicação, sem escapar com um adaptador ligado a uma transação encerrada.

Evidências locais:

- Os três testes novos falharam no código anterior e passaram depois: estado em revisão apesar do registro ativo, janela comprovada separada do recibo e falha de leitura posterior a revogação confirmada.
- Seleção de aplicação/HTTP: 107 testes, 801 asserções, sem falha.
- SQL consolidado: 161 testes em cinco arquivos, 1.303 asserções, sem falha. A repetição específica com os campos da confirmação HTTP passou nos 16 casos nativos, 114 asserções.
- Regressão completa de Members: 3.059 testes passaram, 861 cenários de banco foram pulados fora do runner protegido, sem falha, 27.326 asserções. Os cenários SQL acima rodaram explicitamente com o runner protegido e banco descartável.
- Tipos completos de Members e do grafo de testes Multiplayer passaram. A última conferência incremental dos testes acompanha as asserções HTTP adicionais.

A rodada SQL conjunta encontrou uma inconsistência da fixture de expiração natural: ela adiantava somente o relógio da aplicação para 2027 e tentava vencer também compras reais ainda vigentes no relógio do banco. O guard recusou corretamente. O teste agora usa um prazo realmente passado e o horário atual, confirma a expiração física e conserva a ausência de ação administrativa fabricada. Nenhum guard ou prazo produtivo foi afrouxado.

Este checkpoint não conclui o item 4: a união futura dos cards em lote continua pendente. SQL direto, recuperação histórica, ativação do consumidor financeiro e o aceite integrado continuam nos itens seguintes.


## Fechamento dos consumidores e janelas dos cards (01/12/2026)

O item 4 do subplano de leitores foi concluído e revisado localmente. A consulta por curso, inclusive a forma singular, usa a mesma implementação em lote. Os CTEs compartilham uma visão MVCC entre a escolha da prova, o orçamento dos recibos, os originais e a janela própria. O limite é de 4.096 refs, 4 MiB no pedido e 16 MiB na leitura, com limite individual de recibo. A soma dos originais é conferida no banco antes do join que transporta seus dados. A referência do curso é qualificada no SQL para não colidir com a coluna do recibo. As capacidades `with` e `$with` foram declaradas na porta SQL comum a conexão e transação reais.

`ListMyCoursesService` captura um horário, consulta as janelas em lote e conserva a audiência e a autoridade separada de equipe. O mapper mostra a continuidade do recurso sem mudar os metadados do recibo. Decisão ausente ou em revisão não se torna acesso físico nem um card silenciosamente perdido. O teste HTTP com dois cursos falhava antes, mostrando julho em vez de janeiro; passou com um único lote e os recibos preservados. A negativa de decisão ausente também falhava e passou depois.

O ensaio financeiro real usa três compras: tanto o detalhe quanto o card da área de pais terminam em maio de 2028; o primeiro recibo continua terminando em maio de 2027. Foram conferidos dedupe de refs, curso ausente, NUL e lote excedente. O lote de 128 cursos nativos passou em 101 ms na rodada final, com 128 negativas correspondentes de outra conta. Essa medida qualifica esse cenário, não 4.096 fontes financeiras nem a carga global do ranking.

A revisão dos consumidores identificou `grantMuralTrial` usando a atividade física do curso do presente para autorizar um novo benefício. A identidade, o público, o resgate e o prazo prometido continuam ligados ao recibo; a permissão vem agora do modelo comprovado. Estado em revisão retorna `ENTITLEMENT_ACCESS_UNAVAILABLE`, e inatividade/janela curta recusam o benefício. Os três casos falhavam antes e passam depois. O HTTP HMAC real com um curso legado não qualificado confirmou 503, somente o registro original e nenhum marcador `processed_webhooks` aceito.

Evidência final na árvore já integrada com as entregas externas:

- Members completo: **3.064 passam, 861 pulados, zero falhas, 27.344 asserções**, 450 arquivos. Banco real não é inferido a partir dos casos pulados.
- Runner descartável protegido: **79 passam, zero falhas, 472 asserções**, em `financial-source-inbox.test.ts` e `independent-entitlement-access.test.ts`.
- Tipos completos de Members, do grafo de testes Multiplayer e do Studio integrado: sem erros. A correção inicial de tipos foi declarar as capacidades CTE reais no executor, sem casts para esconder a interface.
- Biome e `git diff --check`: sem erros nos arquivos alterados.

O histórico e o CAS continuam sendo agregados de escrita. Sua classificação idempotente no writer não é uma liberação de leitura; as confirmações retornam modelos comprovados. Ainda faltam os predicados SQL diretos do item 5 e a qualificação/medição do item 6. O consumidor financeiro público continua fechado. Não houve push, deploy ou acesso a banco real de staging/produção.


## Checkpoint dos leitores SQL e alocações (01/12/2026)

O item 5 está em andamento. Foram integrados o ranking/liga e o alias do plano completo, os totais/filtros ativos do Admin, a contagem de pagantes pelo código e a alocação de compras antecipadas. Lembretes e mensagens de fim não foram declarados concluídos; serão migrados como conjunto, com os relógios e a continuidade de recurso descritos no subplano.

`activeEntitlementAccess` usa a prova corrente da matrícula; prazo/status físicos não são autoridade. As duas leituras financeiras têm critério próprio: pagante exige um intervalo licenciado atual, enquanto a alocação consulta também o último período licenciado futuro. As consultas conferem originais, recibo/cabeça, auditoria, fonte/contrato e exclusão pelas funções SQL existentes, sem carregar corpos de capturas. A busca do último período usa o índice por definição/início, sem percorrer todos os intervalos.

A revisão encontrou duas distinções necessárias. O início comercial é a data do pagamento; a prova só pode ser conferida no relógio atual do processamento, fornecido pela transação. Além disso, ignorar uma compra anterior em revisão permitiria sobreposição: esse caso agora lança `ENTITLEMENT_ACCESS_UNAVAILABLE`, reverte a nova transação e conserva os períodos existentes. Manual independente não reserva tempo pago. O ensaio financeiro real com três compras continua mostrando maio de 2028 sem reescrever o primeiro recibo. A corrida de duas renovações usa normalização financeira dentro do mesmo lock da conta.

O ensaio real de estorno/restauração do Payments confirmou a distinção: a janela manual continua ativa, a hospedagem mantém o prazo manual e a família deixa de contar como pagante. Também não reserva uma renovação baseada nesse prazo gratuito.

As fixtures SQL não promovem recibos atuais em originais. A matriz de famílias chama os serviços originais de concessão, com catálogo de fixture e uma fronteira financeira controlada explicitamente documentada. O UoW real verifica hash/observação e grava contrato, originais, períodos selados e cabeças. Isso não substitui a integração com Payments/ledger, coberta no arquivo financeiro real. As negativas com metadados legados continuam sem autoridade; a classificação desses metadados é comparada diretamente ao Core. A fixture da assinatura vencida agora nasce de uma compra realmente antiga, em vez de editar seu estado depois da concessão.

Ranking e pagantes têm bancos próprios no passo DB de Members do CI (`RANKING_ACCESS_TEST_DATABASE_URL` e `CODE_PLAN_ACCESS_TEST_DATABASE_URL`). O caminho de CI foi executado localmente sobre um servidor descartável, incluindo a lista de responsáveis. As fixtures nativas usam a purga real com cerca de exclusão, sem desativar os guards de retenção. O caso de alocação saiu da fixture esparsa de `expire-lapsed`: passou a ser coberto com contratos e normalização reais no ensaio dos consumidores. O teste de microssegundos do ranking permanece com seus eventos/concorrência; a requalificação dos registros históricos continua sendo trabalho explícito do item 6.

Verificação deste checkpoint:

- Members completo: **3.064 passam, 860 pulados, zero falhas, 27.344 asserções**, 450 arquivos (`.cache/mp13-direct-readers-full-members.log`). O cenário removido da fixture esparsa foi transferido para a prova canônica, não perdido.
- SQL conjunto: **88 passam, zero falhas, 732 asserções**, cinco arquivos (`.cache/mp13-direct-readers-final-sql.log`).
- Caminho de bancos do CI: **12 passam, zero falhas, 272 asserções**, três arquivos (`.cache/mp13-direct-readers-ci-databases.log`).
- Reforço final dos consumidores: **6 passam, zero falhas, 38 asserções**, inclusive rollback integral da tentativa de nova compra diante da anterior desconhecida (`.cache/mp13-direct-readers-final-consumers.log`). Esses seis já pertencem ao conjunto anterior; não somar como cenários distintos.
- Tipos completos de Members e do grafo de testes Multiplayer, com o TypeScript 5.9.3 instalado nos pacotes, sem erros. O compilador recebe 8 GiB de heap e reutiliza os caches já conferidos. Uma invocação inicial por `bunx` selecionou outra versão; foi descartada e repetida com o binário fixado do projeto.

Um matcher assíncrono do Bun 1.3.11 pendurava a rejeição com I/O real; a mesma operação aguardada diretamente retornou em menos de um segundo. As negativas agora aguardam a operação e conferem o código de domínio recebido. Não foi ampliado o timeout nem mudado o código produtivo para acomodar o runner. A primeira leitura do relógio SQL também revelou que o driver devolve texto; a fixture foi corrigida para converter o valor real, sem declarar um `Date` inexistente.

Não houve nova migration, push, merge em staging, deploy ou uso de bancos de staging/produção. O consumidor financeiro público continua fechado até concluir os leitores restantes e a recuperação/qualificação histórica. Esse checkpoint não certifica a carga global do ranking nem milhares de fontes financeiras positivas.


## Base temporal e continuidade dos recursos para lembretes (01/12/2026)

A migration customizada `0211_entitlement_access_point`, criada por `bun --no-env-file run db:generate -- --custom --name entitlement_access_point`, acrescenta as duas consultas internas com relógios separados. A autoridade é conferida em `asOf`; o ponto examinado pode estar em um período já encerrado. Uma prova gravada agora não é tratada como se já existisse na época daquele período: conferir a própria cabeça com o relógio histórico continua retornando revisão. A API atual usa `asOf = point` e delega ao mesmo algoritmo, sem mudar sua assinatura nem os códigos de motivo.

A união por recurso tem escopo explícito: curso com sua chave de audiência opcional, comunidade por ref exata, download por produto e chave-mestra por tipo exato. A visita permanente ao Mural, o curso de outra ref e a chave adulta não prolongam um curso Kids. A reserva futura que toca a janela prolonga seu fim; uma lacuna continua sendo uma lacuna. O fim de um produto de download não toma o prazo de outro produto que também tem ref nula.

`complete_proof` distingue uma janela válida conhecida do conhecimento completo das matrículas relevantes. Uma concessão independente comprovada continua utilizável quando outra matrícula precisa de recuperação; um lembrete não deve anunciar o fim global sem o conhecimento completo. Escopo misto/inválido, relógios não finitos, ponto nulo e datas fora do protocolo não produzem janela nem resultado parcial. Conta alheia e exclusão não obtêm permissão histórica.

Verificação:

- Antes da implementação, a prova falhou em SQL com `42883` (função inexistente), como esperado. As concessões já eram reais; nenhuma função permissiva foi criada como fixture.
- **128 passam, zero falhas, 1.075 asserções**, em cinco arquivos: pontos, cabeças, matemática das janelas, concessões independentes e inbox financeira (`.cache/mp13-window-points-reviewed-sql.log`). São incluídos o Admin real, HMAC/HTTP real, estorno, expiração natural, manutenção dos recibos originais e as três compras financeiras empilhadas.
- **12 passam, zero falhas, 272 asserções**, no caminho de bancos próprios do CI (`.cache/mp13-window-points-ci-databases.log`).
- Tipos completos de Members e dos testes Multiplayer: sem erros. A revisão do teste tornou explícito que a API atual precisa devolver uma decisão, sem asserção de não nulo para esconder ausência.
- Lote de 128 cursos nativos: **117 ms** na rodada, com isolamento entre contas. Isso não substitui a medição do ranking global nem de milhares de fontes positivas.
- O snapshot `0211_snapshot.json` conserva o corpo ORM de `0210_snapshot.json` e aponta para o predecessor correto; o journal tem 212 entradas. São funções de leitura, sem backfill, alteração de tabelas, remoção de originais ou mudança nos normalizadores selados. Os arquivos gerados de metadata ficam fora do Biome pela configuração existente.

Aplicação: publicar a migration antes dos consumidores que chamarem as novas funções. As APIs atuais de matrícula/curso permanecem compatíveis com o código anterior. Reverter a aplicação não exige desfazer dados; não remover as funções auxiliares enquanto as APIs atuais delegarem a elas. Não há nova variável de ambiente. A compatibilidade com o acervo histórico real, a recuperação, os leitores de mensagens e a qualificação de capacidade continuam no roteiro antes de qualquer ativação pública. Nenhum deploy ou acesso a banco de staging/produção foi feito.


## Lembretes de curso com atividade comprovada (01/12/2026)

O leitor de candidatos de curso passou a usar a janela comprovada antes de aplicar o limite e o keyset. Recibo ativo desconhecido, período futuro e corte real não entram na lista. Concessões manuais de presente continuam elegíveis pelo resgate, e compras são conferidas pelo original financeiro; assinaturas, Desafio e cortesias avulsas do Admin conservam seus filtros próprios. A consulta de progresso por conta, o caso de posse ambígua, o responsável que estuda, a audiência e o histórico de conclusão não foram substituídos por status físicos.

A data original permanece em `grantedAt`, no cursor e na chave de deduplicação. O início comprovado tem campo próprio (`accessStartedAt`) e rege o lembrete de não ter começado dois dias após o acesso. O teste negativo mostrava que usar a compra de 200 dias atrás perdia o lembrete do período que acabou de começar. Depois da correção, ele passou e a confirmação do envio continua usando a data original no dedupe. O SQL real com duas compras de seis meses confere que a segunda espera o início e, três dias depois, gera a cadência com a janela nova, preservando seu recibo antigo.

`entitlementGrantCursor` compartilha a expressão de milissegundos entre ordem e comparação. O ensaio de metadados antigos preserva os microssegundos físicos e espera a ordenação por cursor JS, sem lhes conceder acesso. Um desconhecido de data mais recente não toma a única posição de uma página de envio. As fixtures positivas foram refeitas a partir de compras e concessões originais; expiração é um prazo realmente encerrado e revogação passa pelo serviço administrativo. A purga real remove os originais de teste pelas cercas próprias.

Verificação final deste trecho:

- **14 passam, zero falhas, 37 asserções** nos testes de domínio/envio (`.cache/mp13-course-reminder-cadence-green.log`), após a negativa reproduzida (`.cache/mp13-course-reminder-cadence-red.log`).
- **4 passam, zero falhas, 30 asserções** no SQL do banco próprio do CI (`.cache/mp13-course-reminder-authority-reviewed-sql.log`). Três casos conferem os leitores atuais e a paginação. O quarto conserva o cálculo de calendário dos dias extras com dados legados explicitamente não qualificados; não certifica autoridade nem encerra a migração do leitor de bônus.
- Members completo: **3.066 passam, 862 pulados, zero falhas, 27.349 asserções**, 450 arquivos (`.cache/mp13-course-reminder-full-members.log`). Os quatro casos SQL deste leitor foram conferidos no ensaio específico; a execução geral não qualifica os demais testes de banco pulados.
- Tipos completos de Members e do grafo de testes Multiplayer: sem erros (`.cache/mp13-course-reminder-members-types.log`, `.cache/mp13-course-reminder-test-types.log`). Biome e diff sem erros nos sete arquivos TypeScript alterados.

Este código usa a migration 0211 já revisada. Não há nova migration nem variável. O restante dos leitores de ciclo/renovação/fim, o acervo histórico e a capacidade continuam pendentes; o consumidor financeiro público continua fechado. Não houve push ou deploy.

## Ciclo comportamental do Desafio com prova corrente (01/12/2026)

O candidato e cada alias de acesso mais forte usam janelas comprovadas no mesmo instante. Compra futura não substitui o onboarding atual, e metadados ativos de curso ou chave-mestra sem autoridade não escondem uma compra válida. O recibo conserva sua data e seu vencimento para histórico/deduplicação; `accessStartedAt` rege a cadência do período iniciado.

A revisão reproduziu e corrigiu quatro defeitos: alias desconhecido ocultando compra válida, compra antecipada acionando lembrete de 24 horas cedo, currículo arquivado impedindo conclusão e extensão administrativa reabrindo o ciclo de uma matrícula já concluída. Conclusão enviada é terminal tanto na consulta quanto na regra de envio. Aulas e módulos arquivados não entram no progresso obrigatório. A posse perfil/conta e a chave de audiência continuam verificadas.

A fixture do Desafio agora usa o schema canônico completo, compras originais e a normalização real. Não houve relaxamento de constraints para acomodar os testes antigos; timestamps e IDs obrigatórios ausentes foram corrigidos na fixture. O banco próprio está ligado ao passo DB do CI por `CHALLENGE_LIFECYCLE_TEST_DATABASE_URL`. A purga dos originais passa pelo serviço real.

Evidência local:

- 14 testes unitários passam, 28 asserções, após negativas reproduzidas nos logs `.cache/mp13-challenge-*-red.log`.
- 7 cenários SQL passam, 25 asserções; rodada final conjunta com lembretes de curso: **11 passam, zero falhas, 55 asserções** (`.cache/mp13-behavior-readers-final-sql.log`).
- Members completo: **3.068 passam, 866 pulados, zero falhas, 27.352 asserções**, 450 arquivos (`.cache/mp13-challenge-full-members.log`). A execução geral não qualifica os outros cenários de banco pulados.
- Tipos completos de Members e dos testes Multiplayer passaram; Biome e diff sem erros nos arquivos alterados.

Só o subitem comportamental do Desafio está concluído. Renovação, fim de acesso, dias extras, histórico e capacidade continuam pendentes. Não houve push, deploy ou uso de bancos de staging/produção. O consumidor financeiro público permanece fechado.

## Renovação avulsa e fim natural do Desafio (01/12/2026)

`provedResourceDeadline` separa a promessa do recibo da janela efetiva do recurso. A prova corrente precisa mostrar que a matrícula cobria o último microssegundo incluído e terminava na data prometida. Para aviso futuro, a união contínua ativa agora precisa terminar nessa mesma data. Para aviso de fim, a união no período encerrado também deve terminar ali e o recurso deve estar comprovadamente inativo agora. Nos dois casos, `complete_proof` é obrigatória: uma matrícula relevante ainda em recuperação impede afirmar o fim global.

A consulta compartilhada usa curso/ref e sua chave-mestra pelo público, comunidade/ref exata, download/produto e tipo exato de chave. Mural visitante, outro curso e download de outro produto não prolongam um curso. Três compras encadeadas deixam apenas o vencimento final elegível; esse recibo pode estar reservado para o futuro, desde que faça parte da continuidade ativa. Um corte no período intermediário reabre a lacuna: o terceiro período continua reservado e não oculta o vencimento atual. Um acesso posterior separado, mas já ativo, impede enviar uma mensagem antiga de falta de acesso.

O relógio da prova é parâmetro explícito, separado da janela comercial `[from,to]`; o serviço passa seu horário capturado. Curso avulso em dias continua na régua genérica. Só o Desafio usa 7 dias/3 dias/expirado, nos dois públicos, em dias ou meses. Dedupe por faixa e vencimento, representante em empate e agrupamento sem dividir combos foram preservados. Cortes antecipados não viram expiração natural. A data do recibo não foi reescrita.

A fixture antiga com tabelas incompletas foi substituída pelo histórico de migrations e originais reais, em banco próprio do CI (`RENEWAL_REMINDERS_TEST_DATABASE_URL`). O ensaio inicial reproduziu o legado desconhecido ocupando o lote. As falhas iniciais de fixture por `stackOnActiveSameOffer: false` (o contrato aceita somente `true` explícito) e concessão original futura indevida foram corrigidas na entrada do teste, sem afrouxar os contratos. O encadeamento e a lacuna agora são produzidos por compras e ação administrativa reais. A aritmética SQL do ponto foi parentizada antes do cast, mantendo a precisão de microssegundos.

Verificação deste checkpoint:

- SQL real: **10 passam, zero falhas, 26 asserções** (`.cache/mp13-renewal-reviewed-sql.log`).
- Members completo: **3.068 passam, 868 pulados, zero falhas, 27.352 asserções**, 450 arquivos (`.cache/mp13-renewal-full-members.log`). Os casos SQL foram qualificados no ensaio específico, não inferidos dos pulados.
- Biome dos seis arquivos TypeScript e parse do YAML do CI: sem erros. Tipos completos de Members e dos testes Multiplayer: sem erros (`.cache/mp13-renewal-members-types.log` e `.cache/mp13-renewal-test-types.log`).

Os avisos de presentes, assinatura e dias extras continuam pendentes. A migration 0211 é pré-requisito já registrado; não houve nova migration, variável produtiva, push ou deploy. O consumidor financeiro público permanece fechado.

## Presentes, assinaturas, plano pelo código e dias extras (01/12/2026)

Todos os leitores de mensagens agora conferem autoridade e continuidade do recurso no SQL. Presente exige o curso realmente perto do fim ou naturalmente encerrado. O Mural é incluído somente quando seu próprio recurso também termina; um Mural isolado não dispara o template de fim do curso. A visita permanente tem outra ref e não prolonga o curso. O público vem do recibo comprovado/recurso, sem usar um irmão desconhecido para decidir a mensagem.

Assinatura e plano pelo código usam o fim natural comprovado, incluindo a carência original, sem depender do sweep e sem usar `updated_at` como data de perda. Um vencimento antigo não volta à janela por atualização física recente. Os templates anunciam perda do plano inteiro: uma parte finita ainda coberta ou em revisão impede essa afirmação. A origem conserva o agrupamento, e uma cortesia não vira assinatura. O SQL de comparação física com `stronger`, `renewed` e `other` foi substituído pela mesma decisão exata de recurso.

Nos dias extras, a data anunciada permanece a do original. A extensão administrativa muda os dias restantes e o fim real, sem recalcular a promessa antiga. Só a ausência do campo em um original comprovado permite o cálculo antigo; uma data gravada inválida é recusada. As conversões usam CASE e `pg_input_is_valid`, disponível no PostgreSQL 16 do CI e do runner. A documentação oficial foi conferida: https://www.postgresql.org/docs/16/functions-info.html#FUNCTIONS-INFO-VALIDITY. Os testes reais incluem data fora do calendário e duração impossível; ambos falhavam no SQL anterior. O cálculo limita o intervalo ao domínio de datas aceito e usa horas absolutas de 24 horas, sem introduzir uma diferença de fuso/DST. Metadados plausíveis de uma matrícula sem original continuam sem autorizar mensagem.

A revisão também corrigiu retomadas após marcação parcial. Presente, assinatura, plano pelo código, bônus e renovação genérica devolvem o conjunto elegível inteiro quando falta algum marcador do grupo. Marcar apenas um item não muda o conteúdo da tentativa seguinte. A regressão da renovação foi executada contra `bdd0fbc0f`: falhou faltando um dos três itens; a versão revisada passa. O runner restaurou o arquivo integralmente após o ensaio negativo. O teste de bônus antigo no arquivo de curso agora é uma negativa explícita de autoridade; calendário e promessas positivos usam originais no arquivo de fim de acesso.

A fixture de fim de acesso usa o schema completo e banco próprio do CI (`ACCESS_ENDED_TEST_DATABASE_URL`), o serviço original de presente, UoW financeiro real com fronteira monetária controlada, Admin real e purga real. O relógio da entrega manual simula o resgate original; não se copiam matrículas persistidas para criar prova. A fábrica privada de concessão original recebeu somente os metadados comerciais opcionais necessários ao caso anterior ao campo de data divulgada; não permite substituir identidade ou origem.

Verificação integrada dos leitores: **33 testes SQL passam, zero falhas, 114 asserções**, em quatro arquivos (`.cache/mp13-all-message-readers-reviewed-sql.log`). Tipos completos de Members e dos testes Multiplayer passaram. Biome e parse do YAML do CI passaram. A regressão geral passou: **3.068 testes, 874 pulados, zero falhas, 27.352 asserções**, 450 arquivos (`.cache/mp13-access-ended-full-members.log`). A execução geral não qualifica os casos SQL pulados; os quatro arquivos acima foram executados expressamente no runner protegido.

A inspeção dos SQL diretos distinguiu os leitores de permissão de status de jobs, schema/CAS, estatísticas físicas não ativas e vagas ao vivo. O sweep natural conserva seus critérios de escrita e o guard que não altera definição/prazo, exige o vencimento no relógio SQL e incrementa a versão. `molda-rollout-candidates` continua sendo inventário operacional físico, como previsto no modelo de projeção; não é prova original nem liberação de execução, e não deve ser usado para qualificar o legado. A recuperação histórica e os produtores operacionais ficam sob os gates próprios antes da ativação financeira pública.

Não houve nova migration, alteração de normalizador, variável produtiva, push ou deploy. A consulta de mensagens mantém o pré-requisito da migration 0211 e usa PostgreSQL 16. O consumidor financeiro público permanece fechado. O item 6, a qualificação histórica, capacidade e o aceite integrado continuam abertos.

## Qualificação integrada e capacidade positiva (01/12/2026)

O item 5 dos leitores SQL diretos foi revisado e concluído. A qualificação do item 6 continua em andamento; não fecha a MP-13 nem abre o consumidor financeiro.

A migration 0211 foi ensaiada sobre 211 migrations reais e dados já preenchidos: uma compra original, um presente original e uma matrícula histórica desconhecida. O teste conserva as linhas completas de recibos, cabeças, snapshots, definições e intervalos antes/depois. As APIs anteriores mantêm permissão e janela; a matrícula desconhecida permanece em revisão; a nova consulta temporal funciona. Repetir o histórico conferido não altera os dados. Passaram 17 asserções no ensaio específico.

A primeira rodada conjunta revelou interferência da fixture: o banco compartilhado já estava em 212, tornando inválida a condição inicial. A correção foi dar ao ensaio de atualização um banco exclusivo no servidor local descartável previamente validado. O rig cria um nome aleatório validado, só remove um banco que criou com sucesso, fecha seus clientes antes da remoção e faz dispose idempotente. Não houve downgrade nem remoção de migrations para satisfazer a asserção. A rodada conjunta posterior passou com o estado inicial ainda exigido. O helper de histórico aceita o marco explícito anterior à consulta temporal, preservando a conferência de todo o journal/hashes.

Capacidade: **4.096 cursos financeiros positivos**, de 32 compras originais de 128 itens para a mesma conta. Cada compra atravessa o UoW real e a normalização, com fronteira monetária de fixture declarada. Não são milhares de IDs ausentes ao lado de uma prova. Todas as janelas, datas originais, modelos de leitura e negativas de outra conta foram conferidos. O ensaio tem teto explícito de 240 segundos para esse volume de preparação; a execução final levou cerca de 153 segundos dentro do teste, 157 com o histórico/runner. A maior parte desse tempo prepara as compras, não espera CI.

Na rodada final:

- Leitura por recurso no máximo de 4.096 cursos: **10.486 ms**. A rodada anterior mediu 8.270 ms. Há variação local; esses resultados não são uma garantia de p95/throughput em produção.
- Leitura dos 4.096 recibos positivos: **2.249 ms**.
- Agregação/filtro do Admin: **1.192 ms**, total e ativos iguais a 4.096, sem substituir o total físico.
- As compras de 128 itens levaram em geral cerca de quatro segundos cada. A leitura máxima usa o limite de statement de 30 segundos já existente em Members. Não foi elevado timeout produtivo nem reduzida a verificação de autoridade. Ainda falta qualificar ranking global com muitas contas; o ensaio é de uma conta com muitos cursos.
- **1 teste passa, 27.146 asserções**, zero falhas (`.cache/mp13-positive-financial-capacity-reviewed.log`). A primeira tentativa de 512 corrigiu uma expectativa errada da fixture: ausência conhecida é `inactive`, não um status `absent` inexistente. O código produtivo não mudou por isso.
- Rodada integrada: **126 passam, zero falhas, 805 asserções**, seis arquivos, incluindo inbox financeira real, Admin/HTTP/HMAC nativos, cabeças, consumidores, pontos e atualização populada (`.cache/mp13-access-readers-integrated-reviewed.log`). A atualização já pertence a esse conjunto; não somar novamente seu ensaio específico.
- Tipos completos do grafo de testes Multiplayer e Biome dos quatro arquivos: sem erros. Não foi repetida a regressão geral de Members porque este trecho só muda fixtures/testes e documentação; o último código produtivo já passou nos 3.068 testes registrados acima.

Essas provas não qualificam uma fonte histórica sem original. A compatibilidade com as autoridades antigas, licenças e a recuperação permanece explícita antes de qualquer abertura. Nenhum banco de staging/produção foi lido ou alterado. Nenhuma migration nova, push ou deploy.

## Inventário histórico somente de leitura (01/12/2026)

O [subplano do inventário](../../superpowers/plans/2026-12-01-inventario-das-autoridades-de-acesso.md) foi implementado e revisado. O [runbook](MP-13-inventario-das-autoridades.md) descreve a CLI, o cursor, os campos alegados e as provas atuais. A ferramenta usa as mesmas funções SQL, transação repeatable read/read only conferida no banco, relógio SQL, página de até 500 linhas e teto de 4 MiB no JSON expandido. A origem excedente é omitida antes de materializar a página e recebe flag explícita. Não lê snapshots/contratos para o relatório, não executa migrations, não tem `--apply` e não habilita o consumidor.

Passaram seis ensaios SQL/CLI reais, **54 asserções**, incluindo a recusa específica por Zod das entradas inválidas, readonly, curso expirado antes do sweep, paginação, origem enorme e orçamento de JSON. Os catorze testes de argumentos passaram, 23 asserções. A checagem de tipos revelou que a primeira matriz de `test.each` espalhava o array; foi corrigida para receber um objeto com o array completo e os catorze casos foram repetidos. O primeiro acesso ao relógio também usava um builder de select sem from, sem execução; foi substituído pelo SQL parametrizado real. Nenhuma fixture ou guard permissivo foi criado para acomodar as falhas.

Members completo passou com **3.082 testes, 874 pulados, zero falhas, 27.375 asserções**, 451 arquivos. Tipos completos de Members/testes Multiplayer e Biome sem erros. A alteração posterior da fixture foi repetida nos testes direcionados; o código do serviço não mudou por essa correção da matriz. Evidências em `.cache/mp13-authority-audit-reviewed-sql.log`, `.cache/mp13-authority-audit-cli-unit.log`, `.cache/mp13-audit-full-members.log` e `.cache/mp13-audit-*-types.log`.

Esta entrega é diagnóstico observacional por página, não certificação de prontidão global ou recuperação de autoridade. Não inclui automaticamente fontes sem matrícula e não transforma metadados em originais. A URL é exigida somente para a execução privada da CLI, sem variável obrigatória nova no Railway. MP-13, recuperação histórica e consumidor público continuam pendentes. Nenhum ambiente de staging/produção foi acessado.

## Confirmação atômica da reentrega nativa (01/12/2026)

A qualificação histórica reproduziu uma falha real: a idempotência física pulava um curso antigo e confirmava a entrega mesmo sem original comprovado. O HTTP/HMAC retornava 200 tanto para o curso isolado quanto para o combo que acrescentava Mural/visitante. O marcador durável podia impedir uma tentativa posterior. As duas negativas falharam no código anterior com 200 em vez de 503 (`.cache/mp13-native-redelivery-authority-red.log`).

A porta privada agora recebe as referências/versões existentes usadas pelo serviço. O writer valida o limite conjunto de 130 itens/referências, identidade e duplicação, segura o lock da conta e consulta a prova atual dessas matrículas dentro da transação. A referência precisa pertencer ao dono, conservar a versão esperada e ter atividade nativa independente comprovada. Ausência/revisão reverte o lote; uma entrega interna inédita vazia não cria marcador. Conflito de versão é uma exceção privada, convertida em `conflict` somente fora da transação, para reverter também os itens já inseridos.

O teste com Admin real corta o acesso depois da classificação: nenhum novo recibo, original, cabeça, definição, período ou marcador fica commitado. O corte anterior permanece. Uma reentrega válida conserva o original e sua procedência; o marcador commitado e a retenção continuam protegendo o retry após perda de resposta. A confirmação administrativa posterior ao commit conserva seus campos efetivos próprios, como antes. O diagnóstico histórico não é convertido em autorização.

A revisão encontrou ainda aliases de UUID: a mesma conta em maiúsculas perdia sua chave idempotente e uma comparação privada recusava a identidade equivalente. As duas negativas foram reproduzidas. Serviço/writer agora usam o dono canônico do contrato Core e as notificações do Hub usam a mesma identidade. A notificação em maiúsculas também falhou antes da correção (`.cache/mp13-native-owner-alias-red.log`, `.cache/mp13-native-notify-owner-red.log`). Outra conta continua recusada, sem criar marcador.

Verificação final:

- Arquivo nativo: **24 passam, zero falhas, 156 asserções**, incluindo HTTP/HMAC real, rollback, CAS, corpo original preservado, aliases, retenção e contas concorrentes (`.cache/mp13-native-redelivery-reviewed-sql.log`).
- Rodada integrada: **138 passam, zero falhas, 891 asserções**, sete arquivos (`.cache/mp13-native-redelivery-integrated-review.log`). Os 24 casos nativos pertencem a esse conjunto; não somar como cenários diferentes.
- Members completo: **3.082 passam, 874 pulados, zero falhas, 27.375 asserções**, 451 arquivos (`.cache/mp13-native-redelivery-full-members.log`). Casos de banco pulados não foram inferidos como qualificados.
- Tipos completos de Members e dos testes Multiplayer, Biome e diff sem erros. A fixture de linhas SQL foi tipada pelo resultado real e comparada como array, preservando os metadados `RowList` do driver fora da expectativa; o arquivo SQL foi repetido após esse ajuste de teste.

Nenhuma migration, adoção de legado, variável produtiva ou deploy. A recuperação histórica permanece necessária: esta mudança impede confirmar uma entrega sem prova, não inventa o original ausente. O consumidor público financeiro continua fechado.
