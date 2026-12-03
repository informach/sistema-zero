# P1-02 — aferição etária por finalidade

Este bloco acrescenta contratos, a qualificação pura e a persistência de políticas
revisadas. Não publica política real, não comprova responsabilidade parental e
não libera oferta, cadastro, social, mídia ou comunicação. O fluxo completo da
P1-02 continua em implementação.

## Regras implementadas

Cada política possui finalidade, tipo de sujeito, versão, métodos permitidos,
faixas admitidas, prazo máximo e tratamento do inconclusivo. O conteúdo é
imutável: alterações exigem outra versão. O hash cobre todas essas regras,
com ordenação canônica dos conjuntos de métodos e faixas.

Rascunho não autoriza operação. Publicação exige administrador atualmente ativo,
hash revisado e a política publicada esperada. A persistência serializa os
pedidos e o escopo de publicação, grava revisão e auditoria na mesma transação
e referencia o recibo real por FK composta. Duas publicações concorrentes com
a mesma versão esperada têm uma vencedora. A anterior fica retirada.

Retirada é terminal e auditada. Repetições conservam o pedido original e a
autoridade atual; republicar por replay uma versão retirada é recusado. Um
mesmo nonce não atravessa criação, publicação e retirada. O leitor recalcula
o hash, verifica os métodos e cruza os dados com o recibo persistido.

A declaração produz resultado inconclusivo e confiança insuficiente. Revisão
humana pode registrar um resultado verificado, mas sua suficiência operacional
depende de política revisada e vigente. Idade adulta não comprova guarda.
Somente uma política explícita de `educational_access` de perfil pode permitir
educação restrita diante do inconclusivo; isso não autoriza outras finalidades.

O qualificador reavalia finalidade, sujeito, método, versão, estado, revogação,
validade e faixa. Alterar cadastro/faixa do perfil exige regularização. A resposta
positiva dura no máximo dois segundos e não ultrapassa a validade da avaliação.
Política indisponível não vira falta de plano nem confirmação presumida.

`DrizzleAgeAssessmentRepository` registra a revisão humana por administrador
atual, com método da política publicada e versão/faixa atuais do perfil. A
revisão nova revoga os fatos anteriores daquele sujeito/finalidade na mesma
transação, inclusive quando o novo resultado é inconclusivo. Não há procura de
um positivo antigo mais favorável. A revogação é explícita e idempotente.
Evidência, decisão e auditoria são atômicas; vencer a janela após SQL desfaz
também as revogações anteriores. A leitura usa snapshot consistente e não
devolve qualificação positiva se a janela vencer durante a consulta.

Os locks de contas são ordenados; perfil, operação, sujeito/finalidade e política
têm cercas compartilhadas com seus escritores. O replay lê a autoridade atual
e não restaura fato revogado. `ageVersion` é a versão própria dos dados etários:
avança somente se o nascimento persistido mudar, inclusive dentro da mesma faixa.
Apelido, foto, contato e reenviar o mesmo nascimento não a alteram. A versão geral
`detailsVersion` continua controlando concorrência do cadastro.

A0041_romantic_outlaw_kid acrescenta esse contador default1/CHECK, sem índice em
tabela ativa, e renomeia o campo da evidência para `profile_age_version`. Foi gerada
oficialmente, sem editar0040. Preflight readonly21:40UTC confirmou o ledger ainda
ausente nos dois ambientes e nenhum dado etário para converter. Registro em
`evidencias/p1-02/age-version-migration-preflight.json`. Não aplicar esse rename
sobre um ambiente com avaliações anteriores sem levantamento e conversão adequados.

## Persistência e operação

A `0040_late_lady_vermin` foi gerada por `bun run db:generate`. Cria sete tabelas
novas: políticas, revisões, retiradas, métodos, evidências, decisões e revogações.
Não muda tabelas ativas nem inclui backfill. Os índices pertencem às tabelas novas.
O migrador normal do Auth é o único caminho de implantação; nenhum SQL remoto foi
aplicado manualmente. Não editar SQL/snapshot/journal após publicação.

Preflight de 30/11/2026 às21:16UTC, com transação explicitamente somente leitura,
confirmou as sete tabelas ausentes em staging e produção. Consultou apenas catálogo
e os três últimos registros de migração; não leu pessoas nem alterou dados.
Registro: `evidencias/p1-02/assurance-migration-preflight.json`.

Evidência guarda sujeito, versão do cadastro quando perfil, método real, resultado,
faixa, autor, horário e resumo privado. Não copia documento bruto ou nascimento.
Estado/confiança derivam da evidência, evitando um segundo campo autorizador
editável. FK impede usar método inexistente ou de outra política; CHECK impede
promover declaração a verificação. A decisão exige período válido e a revogação
possui referência real. Remover o sujeito remove sua evidência/decisão; autores
históricos das revisões não são FK para um login que pode ser removido.

A política operacional precisa definir os procedimentos e a retenção apropriados
antes do lançamento. Os dados das provas são sintéticos. O agente não aprovou
método normativo nem publicou conteúdo operacional.

## Evidência e trabalho restante

SQL real em banco local aleatório, com todas as migrações:25testes/145asserções.
Inclui CAS concorrente, idempotência, papel atual inclusive em replay, retirada,
FK contra aprovação inventada, hash adulterado, nonce entre atores/finalidades,
evidência fraca, período e exclusão do sujeito. Também cobre avaliação real,
substituição por inconclusiva, duas revisões e pedido duplicado concorrentes,
perfil/conta atuais, revogação e rollback após SQL e expiração da leitura.
O banco criado pelo harness é
removido ao final. Unidade do qualificador: 16 testes/35 asserções. Migrações
passaram no guard de índices; revisão independente somente leitura sem novos
achados concretos. Regressão familiar185/865 passou após mudar o escritor de
cadastro; RED/GREEN do apelido registrado em reviews-012. Tipagem e SQL remotos ainda precisam qualificar
o SHA publicado.

`AssuranceService` tem DI real no Auth. Sete rotas administrativas explícitas
no Gateway permitem listar/criar/revisar/publicar/retirar políticas e registrar/
revogar avaliação manual. Exigem JWT de gestão ativo, token interno e administrador
atual no banco; recusam Kids, perfil, impersonação e desktop. Mutações têm auditoria,
limites por principal e corpo de até32KiB. `/auth/internal/age-qualification`
aceita somente credencial interna configurada, recusa Bearer/headers de usuário
e não possui rota no Gateway. A resposta não contém nota privada ou nascimento.

Os corpos usam schemas estritos do Core na borda e no serviço. A paginação
não inventa uma finalidade ausente; filtros inválidos são recusados. Documentos,
métodos e revisões são consultados em lote no mesmo snapshot. Há prova HTTP com
serviço/PostgreSQL reais (4 testes/49 asserções), regressão do servidor134/518 e
Gateway29/586. Revisão independente confirmou DI e bordas sem novos achados.
Qualificação remota do novo SHA permanece necessária.

O Console ganhou a gestão de políticas em `/admin/verificacao-de-idade`, na lente
Kids e restrita à administração. O formulário apresenta finalidade, sujeito,
métodos, faixas, prazo, tratamento de inconclusivos e justificativa em campos
estruturados. Não oferece uma política operacional predefinida. A revisão mostra
todas as regras e exige confirmação explícita antes da publicação, com CAS do
documento em uso. A retirada preserva o histórico e pede motivo.

O BFF usa a sessão existente pelo Gateway; valida contratos, limites, filtros e
correlação das respostas, sempre com `private, no-store`. Nenhum token interno
chega ao navegador. Na perda de resposta, os diálogos conservam comando e chave,
inclusive ao fechar/reabrir; uma resposta de outro operador não confirma a ação.
Um conflito exige nova leitura e revisão. O Console conserva componentes e tema
existentes; não introduz outro sistema visual.

Provas focadas: BFF9/46, formulários9/47 e navegação19/109. Os avisos prévios de
substituição e retirada têm RED/GREEN em reviews-013. A prova de navegador
passou no workflow46528255234, commit2f2669b: cinco larguras, recuperação dos três
comandos, CAS, revisão explícita e isolamento da lente. Imagens de rascunho768,
revisão320 e lista1440 foram baixadas e inspecionadas. A prova usa os componentes
reais e transporte sintético; não comprova implantação do produtor. A verificação
de tipos é feita no GitHub.
O navegador carrega as três fontes reais do Console e verifica seu uso efetivo;
compilar somente a folha de estilos não qualifica a tipografia.

O leitor administrativo `GET /auth/admin/age-assessments/review` recebe tipo,
identificador e finalidade explícitos. Resolve nome de apresentação, versão
etária e faixa declarada atuais; política publicada; qualificação na consulta e
referências da última avaliação. Não retorna nascimento, contato, nota privada,
senha ou prova bruta. Exige token interno e administrador atual; recusa contexto
de criança, responsável, suporte ou desktop. Contrato estrito e resposta privada.

Esse leitor usa snapshot somente leitura e a mesma seleção de fatos/qualificador
do endpoint privado. A janela de dois segundos começa antes da consulta de
autorização e não é renovada. Sujeito indisponível retorna404; regra ausente mostra
indisponibilidade explícita; política substituída conserva a referência anterior
e informa regularização. O DTO não concede guarda, licença ou consentimento.
Provas:32SQL/185asserções +16unidade/35, HTTP134/518 e Gateway2/79. Reviews-014
registra o RED/GREEN da janela; revisão independente sem achados remanescentes.
SQL remoto46529077565 e navegador46529077712 passaram noc67; tipos identidade,
aprendizagem e financeiro aprovados, interfaces ainda em execução na última
consulta. Isso não confirma rollout do Auth.

A ficha do membro na lente Kids oferece "Verificar idade" à administração.
O alvo distingue conta do responsável e perfil da criança selecionada. A entrada
conserva a pessoa e o comando originais durante uma pendência, mesmo ao trocar a
seleção da ficha. A finalidade é explícita; a tela consulta o caso atual e mostra
faixa declarada, situação na última consulta, regra vigente e referências da
última avaliação. O DTO inclui horário da leitura para calcular a validade a
partir do relógio do servidor, sem usar o relógio do navegador como origem.

Registrar exige resultado, validade dentro da regra, resumo privado e confirmação
de que a pessoa/regra foram conferidas e o procedimento realizado. Política,
método e versão do cadastro vêm da consulta, sem campos de UUID editáveis. Uma
nova revisão substitui as anteriores dessa finalidade; a tela explica isso antes
da ação. A retirada exige motivo e informa regularização/preservação do histórico.
Não copiar documento bruto, nascimento ou nota privada para outro serviço.

As rotas BFF de caso/registro/retirada usam o Gateway e contratos estritos,
correlação e cache privado. Declaração não é apresentada como revisão humana.
Resposta perdida conserva a operação; reabrir pode localizar o registro pelo
operador/chave, e conferir repete o mesmo comando. A barra de retomada independe
da política atual para permitir receber um conflito conclusivo depois de sua
retirada. A fonte continua revalidando todos os requisitos; não há aprovação
automática nem concessão de guarda por uma confirmação etária.

Provas da UI/BFF de políticas e avaliações:27testes/160asserções. A composição
existente da ficha passou em processo isolado; SQL/unidade48/220 passaram após
acrescentar readAt. Reviews-015 registra um achado corrigido com RED/GREEN e
revisão independente limpa. A prova de navegador foi ampliada com formulário
manual, cinco larguras, perda de resposta e retirada. Qualificação desse novo
recorte passou no navegador46530856465 doed367238c; artefatos baixados em
browser-ed36723, avaliações768/320 inspecionadas. Fontes e identidade do Console
preservadas, sem transbordamento horizontal; corpo do diálogo rola mantendo
cabeçalho/rodapé acessíveis. SQL7remoto46530856437 passou. Tipos identidade,
aprendizagem e financeiro aprovados; interfaces ainda em execução na consulta.
Tipos completos do produtorc67 passaram em46529077564 e da integraçãoed367238c
em46530856423 (quatro grupos). Isso não é prova de rollout.

## Declaração etária na preparação canônica

O comando Core de preparação exige declaração separada de responsabilidade:
política/versão/hash, método e confirmação do nascimento informado. Auth confere
documento publicado educational_access/profile e método declared_age real sob a
mesma trava da gestão da política. Método humano, hash divergente, política retirada
ou outra finalidade não servem para registrar essa declaração.

O escritor reutiliza buildAgeAssessment e as tabelas existentes, na mesma transação
do perfil/custódia/guarda/intenção. Registra ator real, versão etária1 e nascimento
como declared, com estado inconclusivo e confiança insuficiente. Não grava uma
confirmação humana nem responsabilidade por inferência da idade. A nota privada
explica a origem declaratória; não há documento bruto nem duplicação do nascimento
no ledger. A faixa usa o mesmo cálculo de calendário do leitor/revisor existentes.

Replay não duplica evidência. Falha da auditoria ou de qualquer política desfaz
também a declaração e o perfil. Substituição/retirada da política etária exige
requalificação nas leituras posteriores, preservando o fato histórico. Alterar
nascimento invalida a versão anterior sem alterar a prova de responsabilidade.

O leitor real só retorna restricted_education se a política educacional explicitamente
permitir esse resultado; deny exige regularização. Declaração não libera social,
voz, mídia ou outros produtos. Preparação continua pending e não concede licença.
Não há nova migration, rota pública, DI do cadastro ou seed aprovado.

SQL18/73 e regressãoSQL32/185+unit16/35 passaram (66/293). A prova mínima falhou
sem o writer (RED0/1, ledger vazio) e passou com ele. Logs initial-age-declaration-
red/green.log e initial-age-existing-assurance.log no diretório de evidências.
Revisão independente somente leitura sem novos achados. Tipos/SQL remotos do
delta ainda pendentes; não confundir com implantação.

Faltam o formulário parental integrado, o leitor atual
ligado aos consumidores, qualificação integrada das avaliações manuais, regularização
familiar, integração de admissão e transferência manual com duas aprovações.
O registro etário não substitui as provas próprias de guarda ou consentimento.
Reversão operacional: manter consumidores desligados e conservar o ledger;
não apagar tabelas ou publicar política alternativa para contornar falha.

## Regularização de perfis antigos (pendência registrada na A7, 02/12/2026)

A criação por fonte já envia a declaração etária. Para perfis antigos sem avaliação, e para o perfil
cujo nascimento muda no cadastro canônico (o Auth sobe `ageVersion`), não existe produtor próprio do
responsável. Os únicos caminhos hoje são a revisão da equipe ("Verificar idade" na ficha do Admin) e a
orientação `needs_action` da admissão. O editor canônico só avisa que a idade precisa de nova
conferência. Não fabricar avaliação nem tratar a declaração como confirmação. A autorregularização
pelo responsável continua aberta na P1-02.
