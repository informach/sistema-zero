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

## Evidência e próximos consumidores

Novos testes17/99, incluindo PostgreSQL real e HTTP com serviço/repositório
reais. Regressão etária48/220; conjunto65/319. Servidor135/524 e Gateway3/122
passaram. Guard de migrações e consistência de snapshots passaram. Revisão
independente sem achados novos na persistência, DI e bordas. Tipagem/SQL remotos
do novo SHA ainda necessários.

Ainda integrar interface administrativa e texto efetivamente apresentado no
cadastro. Depois persistir aceite com sessão/ator/perfil/família reais e sua
referência de política/revisão, acrescentar método/base próprios de guarda,
registrar a idade declarada separadamente e ligar intenção/worker por fonte.
O avaliador puro não é autorização recebida do navegador: somente o escritor
canônico pode usar política realmente publicada e evidência real.

Não ativar a criação canônica, backfill ou oferta por essa fundação. A aprovação
operacional dos textos/procedimentos pertence ao responsável do produto antes
do lançamento; o agente não publica uma política normativa por seed ou script.
