# Catálogo aberto de bibliotecas: implementação de preços P1-04/P1-05

> Execução sequencial nesta frente, com RED/GREEN dirigido e revisão da coordenação. Sem commit, push, venda, cobrança, ambiente remoto ou DDL sem reserva explícita.

**Objetivo:** preparar e revisar ofertas reais para qualquer biblioteca publicada do Members, com identidade comercial factual e preços da fonte oficial, sem catálogo fixo de assuntos.

**Arquitetura:** a autoria continua no Members; o Catalog seleciona bibliotecas por UUID e recebe metadados mínimos pelo serviço interno autenticado. A tabela financeira empacotada fornece apenas valores/capacidades. Revisões, aceites e cotações preservam seu documento imutável. Preparação selecionada e paginação administrativa impedem que um inventário maior que 100 ofertas desapareça.

**Tecnologias:** Bun1.3.11, TypeScript, Zod4.3.6, Elysia, Drizzle/PostgreSQL; JSONB existente, sem migração nova.

**Especificação:** direção de 02/12/2026 e proposta comercial/técnica atual; `precificacao.py` é a fonte dos valores. Desenho base aprovado pela coordenação: UUID + versão do cabeçalho, sem RPC dentro da transação, acervo novo não invalida preço, vendabilidade separada de fingerprint e claims aceitos imutáveis.

## Estado e prioridade

- [x] Leaf CI separado: exporter oficial `write`/`check`, schema estrito de `catalog`/`example_topics`, nenhum número alterado. RED4/1 → GREEN6/59, Biome e diffcheck. Publicado pela coordenação em `b9e54e2df`.
- [x] Handoff adicional E6 entregue com lista A/B/C factual, namespaces, Auth real3/34, SQL3/11, unidades21/93 e HTTP73/221; revisão/CI da unidade conjunta continuam da coordenação.
- [ ] Unidade comportamental de ofertas/revisões ainda NÃO implementada. A fonte selecionada da unidade1 está qualificada localmente abaixo e aguarda revisão antes de integrar a preparação comercial.

## Regras que não mudam

- Biblioteca familiar mensal1990centavos; 12meses19900; capacidade2perfis por licença, sem aumentar capacidade do plano. Valores vêm do artefato oficial, nunca do assunto ou título.
- Avatar/quarto não têm SKU. Plano base e demais adicionais conservam condições atuais. Nenhum preço de parceria/instituição/oficina é alterado.
- Compra antecipada12meses é avulsa, sem renovação automática; mensal é assinatura. Aceites humanos continuam cobrindo revisões exatas.
- `FAMILY_QUOTE_MAX_LIBRARIES=20` limita uma cotação, não o inventário de bibliotecas ou as compras históricas da família.
- UNKNOWN tentado não expira pelo tempo; recusa de plano não autoriza biblioteca; período vem do Payments. Esta unidade não altera esses protocolos nem incorpora `6bfa7a7f4`.
- Serviço/BFF nunca confiam em nome, slug ou versão enviados como fato pelo navegador. O operador seleciona UUID e confirma a projeção factual recebida.
- Sem alterações no MemberShell, UI de aprendizagem, Core/Auth da identidade ou DDL Members0212–0214 de outras frentes.

## Evidências do estado atual

`pricing-table.ts` gera quatro rascunhos de biblioteca por um loop de dois nomes; `family-catalog.ts:productFor` reconhece só esses dois. `family-pricing.repository.ts:createDraft` procura o código nessa lista fechada. A UI administrativa lê apenas `GETsource` e não seleciona uma biblioteca. `state()` limita100ofertas globais sem cursor.

O diretório P1-10 atual `/members/internal/activity-libraries/published` é exclusivo do Funnel e responde somente `{slug,libraryId}`; não é fonte de nome/versão. Não alterar seu contrato nem seus consumidores existentes.

No repositório P1-10, `updateLibrary` e `changeLibraryState` incrementam `activity_libraries.version`; publicar/retirar revisão atualizam `activities.current_revision_id`, sem incrementar o cabeçalho. Portanto:

- **metadataVersion:** versão real do cabeçalho, preservada no snapshot comercial;
- **fingerprint comercial:** SHA256 canônico de `{libraryId,slug,title,metadataVersion}`;
- **vendável agora:** cabeçalho publicado e pelo menos uma atividade vigente;
- número, IDs ou hash das atividades NÃO entram no fingerprint de preço. Acrescentar/substituir atividade não exige outro preço nem encerra vigência.

## Desenho de IDs e contratos

Novos produtos usam chave `biblioteca-<libraryId>`, SKU/slug `family-v2-biblioteca-<libraryId>`. Novos códigos de oferta: `biblioteca-<libraryId>-mensal-v1` e `biblioteca-<libraryId>-12-meses-v1`. Todos cabem no SKU80 e são estáveis por identidade, nunca por título. O benefício continua com o slug imutável real do Members, para cobertura/entrega atuais.

Um snapshot comercial mínimo contém `{libraryId,slug,title,metadataVersion,fingerprint}`. O preço continua com sua proveniência separada `sourceSha256` do arquivo oficial; esse hash não deve alegar que nomes externos vieram de `PRECOS`. Fonte, fingerprint e instante de consulta não são dinheiro, capacidade, licença ou aceite humano.

Os documentos novos recebem o vínculo factual da biblioteca. Leitores históricos continuam distinguindo documento sem esse vínculo; ausência histórica não vira um UUID inventado. Não reescrever revisões/cotações/compras antigas, renomear SKUs ou converter os dois produtos antigos automaticamente. Se um documento histórico exige identificação atual para uma nova operação, resolver seu slug explicitamente na fonte do Members e conferir a identidade devolvida; nunca inferir associação por nome, enum ou aparência de UUID. Retomada de claim já aceito conserva o documento original.

## Unidade1 — fonte de metadados selecionada

**Arquivos:** Core `activity-library/library.ts` ou módulo específico exportado; Members `activity-library-admin.service.ts`, `activity-library.repository.ts`, `activity-library.routes.ts`; novo teste SQL/HTTP do diretório. Catalog: nova porta `family-library-directory.port.ts`, gateway `members-library-directory.client.ts`, DI/configuração. Registro operacional das variáveis de Catalog, sem criar valor remoto.

**Interface proposta:** consulta privada por conjunto explícito de UUIDs, normalizado/sem repetição, com resposta que ecoa exatamente a seleção. Cada entrada responde metadados publicados mínimos ou indisponibilidade explícita; não omitir IDs desconhecidos. Um modo de resolução por slug estrito pode servir somente documentos históricos que já guardam esse slug; deve devolver identidade factual antes da consulta por ID, sem ampliar a API pública.

Produtor lê cabeçalho e `exists` de atividade vigente no mesmo snapshot SQL, sem N+1. Retorna `checkedAt`/janela de frescor e fingerprint determinístico sem acervo. Consumer envia token S2S, valida echo, ID/slug/versão/fingerprint e o relógio original. Fonte não configurada, indisponível, malformada ou incompleta falha fechada; não vira biblioteca inexistente ou catálogo vazio. Não expor autorias, revisões, conteúdo, dados pessoais ou token.

- [x] RED real `open-library-directory-red.log`:0/1; Matemática publicada pelo workflow editorial e consulta privada404 no baseline. GREEN SQL6/29 em bancoGUID com migrations reais, inclusive seleção além200, desconhecida/draft/archive e retirada da última vigente.
- [x] Produtor composto no Members e rota privada `/commercial-directory`, exclusiva do consumer `catalog` com token de serviço; `/published` do Funnel preservada. Consulta por UUID/slug explícitos e eco completo até100 referências, limite de transporte que não representa inventário total.
- [x] Consumer `MembersLibraryDirectoryHttpClient` qualificado com Core+client5/43; valida digest, echo, omissão, relógio, expiração e ausência conhecida versus indisponível. Config `MEMBERS_BASE_URL`/`MEMBERS_INTERNAL_TOKEN`, sem fallback. O adapter ainda não integra o `FamilyPricingService`: isso pertence à unidade2 abaixo.
- [x] SQL prova título/status versionados, atividade nova sem mudar fingerprint, última retirada com vendabilidade falsa e fingerprint preservado. Cabeçalho e atividade vêm de uma instrução SQL; subquery correlacionada evita a desqualificação de PgColumn na seleção simples do Drizzle.
- [x] Logs finais no `.tmp` original: `open-library-directory-sql-final.log`6/29; `open-library-directory-unit-green.log`5/43; `open-library-directory-catalog-green.log`9/91; `open-library-directory-http-regression.log`5/25. Export oficial `check` confirma hash267d5b1086151c53d706b53179eb02c545a8a6460a8efae45156de0b42844623. Sem valor alterado, novaDDL, chamada a provedor ou venda.
- [x] Revisão independente da coordenação: contrato/produtor/consulta/integrações/cliente/provas, sem novo bloqueador após corrigir timeout SQL. A coordenação acrescentou TX readonlyRR e orçamento original2s para statement/lock timeout, com erro503 próprio sem cause/SQL. SQL completo7/33 verde em `.tmp/open-library-directory-coordination-sql.log` do worktree.
- [ ] Gates remotos permanecem obrigatórios. A revisão não equivale à qualificação remota de todos os arquivos nem ao aceite de etapa. Integração de preparação/revisão/quote ainda pendente; fonte selecionada não equivale a catálogo aberto operacional completo.

## Unidade2 — rascunhos e preparação de uma biblioteca escolhida

**Arquivos:** Core `family-commerce/catalog-view.ts`; Catalog `pricing-table.ts`, `family-catalog.ts`, `family-pricing.service.ts`, `family-catalog.repository.ts`, porta/rota/composição; seed `family-seed-inspection.ts`; testes de fonte, domínio, seed e SQL.

O builder base gera as nove ofertas gerais. Um builder de biblioteca recebe o snapshot factual qualificado e gera exatamente suas duas ofertas, com preços/capacidades da fonte empacotada. Simulação permanece explicitamente simulação. Nenhum loop define os assuntos disponíveis.

`GETsource` continua projetando a seleção base. Nova consulta selecionada recebe UUID e devolve nome+slug+versão/fingerprint e as duas ofertas. A seleção base não afirma que o catálogo de bibliotecas é vazio. A preparação informa seleção/fingerprint esperados e o hash da tabela, reconsulta a fonte e preserva a mesma seleção na transação. Operação igual retorna o recibo original; diferença de seleção conflita.

RPC ocorre antes da TX, nunca sob locks. Tempo de fonte não entra no hash durável. Após os locks, conferir relógio e fatos privados capturados, mantendo checkpoint monotônico; mudança da fonte antes da criação recusa toda a preparação. Replays existentes são consultados e comparados antes de exigir nova dependência, e são rechecados sob lock para corrida. Nunca substituir SKU/código/preço existente em colisão.

- [x] RED integrado0/1 (`open-library-preparation-red.log`): autoria/publicação Members, fonte TCP e dois bancosGUID reais, mas contrato fechado recusava seleção de UUID/fingerprint. GREEN final8/51 em `open-library-preparation-final.log` (migrations Members0–216 + Catalog reais).
- [x] Biblioteca livre cria1produto/2ofertas rascunho com binding e valores oficiais; UUID diferente/título igual não colide; editar nome conserva SKU/IDs e recibo anterior. Hash do documento distingue seleção, não relógio/lease.
- [x] Fonte/metadados atuais divergentes e prazo original vencido sob trava real não deixam preparação parcial. O client expõe deadline privada min(originalRPC,produtor); SQL usa orçamento remanescente, nunca RPC sob TX.
- [x] Replay de preparo/revisão/publicação retorna o documento original com Members TCP realmente desligado (`stop(true)` encerra keep-alive). Novo comando indisponível permanece recusado, sem sucesso inventado.
- [x] Vínculo `familyLibrary` e origem comercial não podem ser redirecionados pela edição genérica. CorpoHTTP não define preço/ator: o Elysia normaliza extras conforme contrato já existente; teste verifica centavos e ator persistidos, sem proof privada no JSON.
- [x] Regressão dirigida CatalogSQL+P10434/161; domínio35/3293; contratosHTTP89/311; Gateway2/40. Logs no `.tmp` original. As fixtures de domínio são rotuladas como dublês; qualificação de publicação/fonte e integração vem do probe2DB real.
- [x] Revisão independente da coordenação não encontrou novo defeito; checkpoint2 aceito para continuar. Unidade2 publicada pela coordenação em8fa6 (batcha85a30d60). Gates remotos continuam obrigatórios, sem aceite de fase. Sem alteração de valores, venda ativada, DDL, assinatura, cobrança ou novo protocolo financeiro.

## Unidade3 — revisão, publicação, cotação e claim

**Arquivos:** Core `family-commerce/family-quote.ts` e snapshot comercial mínimo; Catalog `family-price-revision.ts`, repositório/porta/serviço, `quote.service.ts`, elegibilidade; testes SQL/proposta.

`createDraft` resolve o vínculo do produto/oferta e produz aquele código diretamente; não procura a biblioteca em uma lista global. O documento congela identidade/nome/versão da fonte. Publicar novo documento confere essa associação e os dois aceites existentes, sem ativar venda. Metadado alterado antes desse aceite exige novo documento revisado; não corrigir o preço antigo silenciosamente.

Esse recorte de revisão/publicação já integra a unidade2: teste real prova acervo novo sem invalidar preço e cabeçalho alterado exigindo nova revisão. A identidade comercial integra o rascunho e permanece independente da proveniência dos centavos. Histórico sem `library` conserva seu documento: somente slug congelado de revisão anterior permite resolução factual; uma oferta sem essa prova não é classificada por nome/código. Não se alega coorte legada real nem executa backfill. Quote/claim e gestão completa continuam abaixo, pendentes.

Novo acervo não invalida revisão publicada. Na cotação nova e no claim novo, conferir ID+slug e vendabilidade atual; nome/termos/preço da revisão continuam congelados. Uma alteração de cabeçalho não reprecifica nem invalida o período de quem comprou. Biblioteca arquivada/sem atividade vigente recusa venda nova; não apagar compra nem impedir reconciliação de mandato aceito.

Para evitar HTTP sob TX: pré-leitura mínima de IDs/revisões selecionadas, consulta S2S, transação que relê e correlaciona as mesmas referências e o prazo capturado. Mudança concorrente do head gera conflito e nova tentativa. Replay de cotação e claim aceito são reconhecidos pelo comando completo antes da dependência atual e novamente sob locks. Mantêm-se trava pedido→cotação, unicidade, cobertura medida, prazo e toda a conservação monetária atuais.

Na unidade3, componentes novos de biblioteca congelam adicionalmente `libraryBinding:{libraryId,slug}`; o campo é opcional para ler cotações históricas sem regravá-las. O Funnel apenas confere essa associação contra a resolução factual que já alimenta a entrega, antes de gerar o snapshot comprado existente. Não adiciona outra capacidade, preço ou operação financeira. O documento de preço mantém título/versão originais; o vínculo mínimo da quote identifica o destino real. A pré-consulta é em lote por UUID ou, somente no histórico já qualificado por revisão, por slug. Nenhum N+1 de RPC nem fingerprint de atividades.

RED real da unidade3 em `open-library-quotes-red.log`: 0/2; biblioteca publicada pelo workflow editorial e depois arquivada continuava admitindo nova cotação e nova reserva. Prova usa dois bancosGUID, migrations e HTTP Members reais, sem cobrança.

- [x] Unidade3 RED SQL real0/2→GREEN11/37 em `open-library-quotes-final.log`; preparação/revisão/publicação e fonte TCP Members reais, dois bancosGUID com migrations atéMembers0217.
- [x] Mensal/anual de assuntos livres somam R$218,90, destinos UUID congelados, consulta em lote única por operação. Acervo e título novos preservam preço/termos originais. Limite de cotação20 e cobertura explícita permanecem nas regras anteriores, verificadas na regressão Catalog34/161; não representa inventário total.
- [x] Arquivo antes de quote/newclaim recusa. Fonte real desligada impede nova contratação, mas replay de quote válida e reserva aceita conservam documento; reserva aceita continua com venda desligada e após prazo. Shape anterior sem binding continua lido/reservado sem regravar JSON (fixture contratual explicitamente sintética, não migração/coorte real).
- [x] Barreiras SQL reais, sem sleeps, provam rollback da quote/claim quando a janela original vence durante lock. Novo head entre fonte HTTP e trava recusa com conflito; retry usa o novo head explicitamente. Nenhum RPC sob TX.
- [x] Core6/17 e Funnel9/41 verificam binding aditivo e destino da entrega; Catalog103/3482 de domínio/HTTP/cliente e regressão SQL34/161 verdes. Logs no `.tmp` original. Prova SQL nova incluída nos dois workflows com REQUIRED e banco descartável já canônicos.
- [x] A revisão da coordenação encontrou expiração de negócio durante UPDATE com lease ainda vigente. RED real1/1 (controleRPC verde) em `open-library-quotes-final-effect-red.log`; guardas antes/depois do efeito reconferem TTL, disponibilidade e cobertura com relógio monotônico. SQL completo11/37 e regressão34/161 verdes; replay aceito continua fora dessas guardas.
- [x] Revisão independente da coordenação concluiu a unidade3 e a publicou em03d859bb1, com frozen e guarda final conferidos. Gates remotos/aceite de fase continuam pendentes. Nada aqui ativa oferta, altera UNKNOWN, tenta nova cobrança, modifica estorno ou conclui P1-04/P1-05.

## Unidade4 — gestão utilizável e inventário completo

**Arquivos:** Core `pricing-state.ts`/catalog view; Catalog `state` e rotas; Admin `family-catalog-client.tsx`, `family-price-revisions.tsx`, `server/family-catalog.ts` e rotas BFF correspondentes; Gateway apenas rotas necessárias; testes dirigidos de UI/BFF/HTTP.

Admin escolhe uma biblioteca por UUID explícito (incluindo link a partir da autoria quando essa frente puder integrar), consulta e vê título, slug, versão e as duas condições. Não baixar o catálogo inteiro para montar um enum/dropdown. Os dados do formulário não substituem o source S2S.

A seleção primária pesquisa nomes/slugs reais e percorre páginas do diretório comercial publicado do Members, via Catalog privado; o operador não precisa copiar UUID. A pesquisa não qualifica preço: escolher um resultado faz `source/library` e só então aceita o fingerprint atual. Fonte pesquisável usa cursor UUID estável, seleção explícita e limite de página, nunca limite de inventário. A autoria antiga e seu contrato de lista não são alterados.

O estado tem cursores independentes para ofertas e aceites, filtro explícito por produto e navegação própria do histórico de uma oferta. Revisões anteriores usam número exclusivo; publicações usam instante UTC com6casas, ordem retirada/publicação e UUID, preservando eventos no mesmo instante. Head/latestRevision e contagens não mudam quando se navega para uma janela antiga. Cada resposta é um snapshot readonlyRR e uma página; a UI não apresenta uma coleção truncada como inventário completo. Sem DDL.

Estado comercial terá cursor estável de ofertas ou filtro explícito que cobre integralmente a seleção; não manter `limit100` global sem indicação/página seguinte. Biblioteca além da centésima oferta deve poder ser preparada, revisada e publicada pelo mesmo caminho. História congelada continua visível; limite de página não declara inexistência de oferta/opinião/direito.

- [x] RED de estado100+1:0/1 por ausência de continuação. Fonte de pesquisa RED0/1 por404. Novo endpoint privado Members `commercial-search`, consumerCatalog sem ator humano, página de nomes/slugs/versão por UUID, readonlyRR, prazo original2s/timeout SQL e erro503 sem dados SQL. Seleção posterior reconsulta a fonte exata; pesquisa não fixa preço/benefício.
- [x] SQL Members9/48 em `open-library-commercial-search-final.log`: publicações editoriais reais fora210rascunhos, paginação, arquivo, consumer/token/ator e lock real da pesquisa interrompido em2s sem query/parâmetros. EstadoSQL3/26 em `open-library-admin-state-final.log`:101ofertas/aceites, âncora retirada, filtro de produto correlacionado,25revisões/26eventos e cursorUTC123456 preservando head/latestRevision.
- [x] Regeneração externa218/219 inicialmente bloqueou dois hooks de setup (42830), sem falha comercial. Log bruto preservado. Após liberação de fresh0–219 pela coordenação, somente os dois probes foram repetidos:20/94 verdes em `open-library-admin-catalog-2db-final.log`, incluindo buscaTCP Members→Catalog e HTTPestadoCAS0/customer403. Os37SQL puros anteriores permaneceram verdes; nenhum teste foi pulado para contornar migração.
- [x] UI/BFF selecionam nome/UUID factual, dois preços oficiais, capacidade2, acervo dinâmico, confirmação e retomada do mesmo comando. Interface navega ofertas/aceites e histórico antigo, sem truncamento silencioso. REDsReact de seleção indisponível, troca de produto e página vazia corrigidos por remoção de preços anteriores, snapshot de escopo/controle de carga/retorno preservado. Admin5/20 (wrapper com5cenáriosUI), Catalog105/3494 e Gateway2/48 verdes; positivos da UI são dublês de transporte, não aceite da fonte real.
- [x] Browser canônico atualizado para9gerais+2biblioteca selecionada e5larguras; execução remota obrigatória. A correção mínima13→9 compatível com HEAD foi entregue separadamente à coordenação para não bloquear gates anteriores; o fluxoUI4 não foi incluído naquele leaf.
- [ ] Revisão independente da unidade4 e gates remotos (tipos/global/browser), publicação e autorização de ambiente permanecem com a coordenação. Não há liberação comercial ou encerramento da fase nesta unidade.

## Implantação e fechamento

Deploy por leitores antes de novos documentos com campos aditivos. Preço, quote e compra anteriores não são regravados. `FAMILY_COMMERCE_ENABLED` permanece como estava; nenhum env remoto criado, oferta ativada ou cobrança real executada por esta frente. Sem DDL nova. Handoff final deve listar provas reais, mudanças de contrato, compatibilidade entre binários, configurações necessárias e pendências da fase; não declarar P1-04/P1-05 aceitas só por existir builder ou rota.
