# P1-02 — política e declaração inicial de responsabilidade

Implementação em andamento; não fecha a criação/admissão nem a etapa. ADR004
define a separação de responsabilidade, idade, consentimento e compra. Não existe
política operacional aprovada ou declaração real gravada por este trabalho.

## Política revisável

Core `/guardianship` define texto/versões, tratamento da declaração, permissões e
prazo explícitos. Pode aceitar declaração para permissões definidas ou exigir
regularização sem conceder permissões. Nenhum campo recebe valor aprovado por
omissão; não se presume revisão humana ou biometria universal.

Rascunho é imutável. Publicação exige administrador atual, revisão explícita do
hash e CAS da política vigente; grava recibo real. A substituída passa a
`superseded`: o contrato das declarações anteriores pode continuar até o prazo ou
retirada explícita, sem transformar toda atualização textual em revogação da
responsabilidade. A retirada é terminal, exige motivo e conserva o histórico.
O formulário administrativo deve explicar seu efeito antes da confirmação.

Hash compreende texto, versões, tratamento, permissões e prazo. A ordem das
permissões não altera o significado; o corpo canônico as ordena. Consumidor que
confirma um rascunho compara esse conjunto semanticamente. O leitor revalida o
corpo completo e o recibo. A visão de aceite não expõe criador/revisor históricos.

## Persistência e bordas

`0042_graceful_human_cannonball` foi gerada pelo comando oficial. Cria somente
três tabelas novas: políticas, revisões e retiradas. Não modifica tabelas ativas
nem requer backfill. FKs impedem publicação/retirada por UUID de aprovação
inventado; CHECK confere hash SHA256 dos bytes reais e versão do documento.
Índice parcial permite uma política publicada. Não editar os arquivos gerados
após a publicação.

Preflight somente leitura de30/11/2026 às23:15UTC confirmou as três tabelas
ausentes em staging e produção, PostgreSQL18 e funcionamento do hash nativo.
Consultou apenas catálogo, versão e metadados de migração, sem dados pessoais.
Staging Auth ainda8ad; produção d726. Evidência versionada em
`evidencias/p1-02/guardianship-policy-migration-preflight.json`. Nenhum DDL remoto
foi executado manualmente.

Serviço/repositório reais estão compostos no Auth. Cinco rotas explícitas em
`/auth/admin/guardianship-policies` listam, criam, revisam, publicam e retiram.
Gateway exige JWT administrativo ativo, limita principal/corpo e audita mutações.
Auth exige credencial interna configurada e papel atual no banco, inclusive em
replay; recusa Kids, perfil, suporte e desktop. Corpos/filtros são estritos;
erros conservam distinção entre validação, conflito, ausência e indisponibilidade.
Leituras são privadas, sem cache, com janela contada antes da consulta de papel.

Idempotência conserva ator, documento, hash, versão anterior e motivo. O mesmo
nonce não muda de ação. Repetir publicação devolve recibo histórico sem
republicar versão retirada/substituída. Auditoria e mudança são atômicas; falha
da auditoria desfaz o rascunho. Nenhuma chamada HTTP ocorre sob locks.

## Gestão no Console

O menu Responsabilidade inicial abre a gestão na lente Kids, somente para admin
e superadmin. Preserva componentes, fontes, cores e responsividade do Console.
Na lente adulta não consulta essa API. A lista diferencia falha de leitura de
lista vazia, filtra quatro estados e pagina25documentos por vez.

O editor exige texto e versões, tratamento da declaração, permissões explícitas
e duração explícita. Regularização não concede permissões. Clonar preserva as
regras, inclusive prazos inteiros em segundos, e exige novas versões. O corpo
canônico compartilhado no Core mantém a mesma comparação no navegador e Auth.

A inspeção apresenta texto literal, regras e recibo. Publicar exige confirmação
da revisão e CAS da política vigente; conflitos exigem nova leitura e confirmação.
Retirar apresenta antes da ação o impacto nas declarações e exige motivo. Uma
resposta perdida conserva comando e chave, inclusive ao fechar/reabrir; a retomada
não depende de a política ainda estar disponível. Replay histórico não é descrito
como nova publicação nem muda o estado atual da política.

Quatro shims encaminham ao BFF administrativo, que usa o Gateway, sessão e defesa
de origem existentes. Valida corpo32KiB, contratos estritos, escopo Kids explícito
e correlação dos recibos; respostas são privadas e sem cache. Não há token novo
nem acesso direto do navegador ao Auth.

## Evidência e próximos consumidores

Novos testes17/99, incluindo PostgreSQL real e HTTP com serviço/repositório
reais. Regressão etária48/220; conjunto65/319. Servidor135/524 e Gateway3/122
passaram. Guard de migrações e consistência de snapshots passaram. Revisão
independente sem achados novos na persistência, DI e bordas. O backend a07f19c
passou tipos46535452267, SQL46535452214 e interfaces46535452164 no GitHub.

UI12+BFF8 passaram com92assertivas; wrappers e navegação21/111. Auth17/99
passou após compartilhar o corpo canônico; Biome23arquivos e sintaxe do navegador
passaram. A revisão independente encontrou a clonagem de prazos fracionários,
corrigida com prova RED/GREEN em reviews-016. O novo navegador cobre cinco larguras,
fontes reais, texto literal, CAS, retomada dos três comandos, clonagem de90segundos,
retirada da substituída sem retirar a vigente e isolamento da lente. GitHub
46539522881 passou no644806e; capturas rascunho768 e revisão320 inspecionadas:
fontes reais, aparência Console, scroll interno e ausência de overflow horizontal.
SQL7 remoto46539522792 passou. Tipos de644 ainda em execução na última consulta.

## Aceite e preparação local da criação

`DrizzleFamilyProfileCreationRepository.prepare` recebe comando Core estrito e
ator produzido pela sessão real. Revalida SID parental, login recente, conta ativa,
participação administrativa e versão da família. Pagamento não produz guarda.
Exige texto/hash/versões realmente publicados e mantém a cerca da publicação
até o commit. O agregado valida o cadastro; voz e perfil público nascem desligados.

A mesma transação cria perfil pending, custódia familiar, aceite com ator/SID,
documento/hash/recibo reais, prova própria parental_declaration, guarda limitada
se suficiente, intenção por fonte/revisão/alocação/operação, job existente e
auditoria. Regularização registra prova inconclusiva sem guarda. Não há revisão
humana inventada nem evidência de proprietário legado para uma criança nova.

O nonce conserva perfil e todos os IDs remotos futuros. Payload diferente conflita;
replay revalida sessão/participação e situação atual, sem reabrir perfil arquivado.
O recibo descreve preparação e responsabilidade, não licença ou admissão concluída.
Reserva remota e materialização ainda não são chamadas por esse escritor.

Leitores compartilhados exigem a declaração real, política revisada ainda válida,
mesmo escopo e prazo. Supersession conserva o aceite anterior; retirada bloqueia
também convites derivados. Não basta adulterar permissões na linha da guarda.
O worker legado recusa reivindicar/concluir custódia explícita, impedindo ready
antes da reserva e aferição próprias. O worker canônico será integrado a seguir.

Migration0043_furry_wrecking_crew gerada pelo CLI: duas tabelas novas, referência
anulável na prova anterior e expansão de CHECKs. FKs prendem declaração/prova ao
mesmo perfil/ator e à revisão real. Sem backfill nem índice novo em tabela ativa.
Preflight readonly23:55UTC confirmou nomes novos livres nos dois ambientes;
stagingAuth8ad e produçãoAuthd726. Nenhum DDL remoto manual.

SQLnovo13/53, regressão familiar185/865 e admissão legada20/86 passaram; unit12/46.
RED0/1 reproduziu worker antigo reivindicando perfil canônico; GREEN13/53 com cerca.
Provas incluem concorrência, rollback integral, sessão/recência atuais, política
substituída/retirada, convite real derivado e IDs estáveis. Revisão independente
somente leitura sem achados novos. Tipos/SQL remotos desse bloco ainda pendentes.

Idade declarada separada agora participa da mesma transação, com política/método
reais e ledger existente; não confirma idade nem concede guarda. SQL18/73 e
regressão etária48/220 passaram, revisão independente sem achados. Ver
`afericao-etaria.md`. Sem nova migration nesse delta;0043 publicada é imutável.

Ainda integrar o texto no cadastro e worker completo
de reserva/materialização/cancelamento por fonte. Não há DI/rota pública desse
escritor nem ativação do cadastro canônico. Aferição e consentimentos continuam
decisões próprias; a preparação não concede produtos.

Não ativar a criação canônica, backfill ou oferta por essa fundação. A aprovação
operacional dos textos/procedimentos pertence ao responsável do produto antes
do lançamento; o agente não publica uma política normativa por seed ou script.
