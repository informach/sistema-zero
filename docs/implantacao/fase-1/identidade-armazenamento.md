# Identidade de armazenamento — produtor Auth

O contexto distingue o perfil infantil, seu criador histórico e o responsável
que autorizou a sessão atual. Core/learning-identity define os namespaces
adult_account e learner_profile e o snapshot de proveniência. Não cria UUID de
armazenamento, conta infantil ou licença.

POST `/auth/internal/learner-storage` recebe userId, profileId e sessionId,
derivados da sessão pelo serviço privado. Exige AUTH_INTERNAL_TOKEN configurado,
recusa Bearer/qualquer x-auth-* e corpo extra. Sem Gateway público; DI real no
Auth. Resposta privada sem cache. Não recebe criador, família, grant ou aparelho
escolhidos pelo navegador.

O repositório reutiliza readCurrentStudentSession e
readCurrentStudyAuthorization: SID atual, conta utilizável, delegação, aparelho,
guarda, custódia e perfil active/ready. Na mesma transação readonly/repeatable
read, resolve a proveniência pelo pedido original ou registro legado preservado.
Se os registros divergirem, falha fechada com indisponibilidade. O delegador não
substitui o criador. A janela de leitura é no máximo2s, limitada pelas provas e
conferida antes do retorno. A negativa contém somente estado e IDs da requisição.

Um consumidor deverá correlacionar ator/perfil, conferir a janela e mantê-la até
o efeito quando necessário. Identidade não concede conteúdo, define pagador ou
substitui consentimento. O resolvedor central Members, conversão das portas e
writers/readers, mensagens, coorte e purgaV2 permanecem em implementação, conforme
ADR007. Não alterar resolveAccountId globalmente.

Provas locais: família/admissão/novo leitor46 testes/171 asserções SQL reais;
Core6/7; regressão HTTP Auth135/524. O novo leitor inclui convite real A→B,
StudyGrant/ativação/SID reais, criador bloqueado, revogação de SID/guarda/aparelho,
arquivo, contexto trocado, origem corrompida e expiração durante leitura. O teste
com A bloqueado não qualifica remoção física V2: a FK do principal financeiro
continua exigindo tratamento próprio. Revisão independente sem achado material.
Nenhum diretório vazio de review foi criado. Logs em
D:/sistema-zero-review-fase1-20261129-evidencias/learner-storage-*.

Não há nova migration, backfill, alteração de chave produtiva ou política
publicada. Metadados locais de69 tabelas e contagens remotas separadas constam em
evidencias/p1-02/learning-storage-*.json. Preferências de produção estavam vazias
na leitura de01:36UTC de01/12/2026; isso não autoriza presumir vazio no rollout.
Staging Members/Auth ainda8ad na última confirmação; o produtor precisa passar
CI e ser implantado antes do consumidor. P1-02 continua aberta.
