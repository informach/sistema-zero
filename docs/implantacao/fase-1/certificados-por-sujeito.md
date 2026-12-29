# Certificados por sujeito — preparação da P1-02

O certificado pertence à pessoa que concluiu o curso. O responsável que autoriza
o estudo e o pagador atual não substituem sua identidade ou a origem histórica.
LearningCertificateRepository exige LearningStorageContext para cada operação;
o consumidor não fornece userId/accountId, issuedAt ou snapshots do catálogo.
A aplicação ainda precisa confirmar o nome do aluno, sua elegibilidade e o
acesso aplicável. Esta porta de persistência não publica um emissor alternativo.

## Certificados já emitidos

O inventário READ ONLY de01/12/2026,04:34UTC encontrou18 certificados em produção
e15 em staging. Não coletou nomes, identificadores pessoais ou números de série.
O campo subject_kind ainda não existia. A comparação account_id=user_id foi
registrada apenas como formato físico, sem classificar adultos ou crianças.
A evidência está em evidencias/p1-02/certificate-subject-migration-preflight.json.

0189_harsh_peter_quill foi gerada pelo CLI oficial e adiciona apenas uma coluna
nullable e seu CHECK. Não cria/remove índices nem altera os registros existentes.
NULL significa emissão histórica não classificada. Não é um valor padrão de
adulto, uma licença ou autorização para atribuir a emissão ao guardião atual.
Os leitores públicos continuam encontrando esses certificados pelo UUID/serial.

Antes do cutover será necessário qualificar cada registro com evidência histórica
adequada. Nome do curso atual, igualdade de UUID e vínculo financeiro não bastam.
Casos inconclusivos precisam de regularização explícita; não há classificação
automática no primeiro acesso. O campo só poderá se tornar obrigatório depois
de retirar todos os escritores antigos e regularizar o histórico nos ambientes.

## Persistência nativa

A emissão deriva sujeito e proveniência do contexto, trava o curso e captura
slug, título e carga horária. O nome confirmado e a data de conclusão vêm da
aplicação; o horário de emissão vem do servidor. Tipo, certificado e eventual
materialização infantil são atômicos. A autorização vencida até o fim do SQL
provoca rollback integral. A cerca do login do criador não encerra a criança.

A primeira emissão permanece imutável e idempotente pelo par físico usuário/curso.
Emissões concorrentes devolvem o mesmo registro. O índice original permanece;
um slot classificado em outro namespace é recusado, sem apropriação do certificado.
Cursos diferentes mantêm certificados distintos para adulto e criança de UUID
igual. A origem divergente também é recusada. Colisão de serial continua gerando
23505, para a política de repetição qualificada do emissor existente.

A consulta de um certificado próprio é histórica: alterar o público ou excluir
o curso não transfere sua propriedade nem apaga o snapshot. Essa consulta não
concede acesso ao conteúdo atual. A projeção nativa omite IDs de origem e conta.
Revogação continua presente e deve ser tratada pelo fluxo de emissão/validação.
Certificados antigos sem carga gravada mantêm a regra já aprovada: mostrar a carga
atual do curso, quando ele ainda existe. Emissões novas gravam o valor do curso.

certificate-store compartilha as primitivas com o repositório legado. Não há
duplicação de validação pública, alteração de serial ou substituição dos PDFs.
A fixture SQL antiga recebeu a coluna nullable para refletir o schema real.

## Verificação e limites

SQL66/313 passou em banco descartável com a história real. Inclui troca de
guardião, login do criador cercado, emissão concorrente, histórico sem tipo,
UUID compartilhado, catálogo alterado/excluído, revogação, origem divergente,
encerramento infantil, colisão do serial e prazo vencido durante INSERT.

A prova de upgrade cria outro banco próprio, aplica até188, insere certificado
anterior e aplica189. Snapshot e serial permanecem idênticos; o tipo fica NULL,
um tipo inválido viola CHECK23514, a validação pública continua e o leitor nativo
exige classificação. Passou1/6. O harness aceita um limite validado somente para
essas provas e recusa banco já avançado; seu padrão mantém a história completa.

Regressão SQL de carga passou3/12; domínio/HTTP44/176. Duas revisões independentes
não encontraram novos achados. Drizzle check e guard de índices passaram.

A porta ainda não foi composta. Nome confirmado, elegibilidade, licença,
consumidores, classificação dos registros existentes e remoção adultaV2 continuam
pendentes. A área parental precisa de autorização própria de leitura, sem fabricar
sessão de estudo. Depois do cutover não se pode voltar a escritor que usa o
autorizador como origem. A prova da189 não resolve o desvio anterior de journal
de produção: a reconciliação prevista na P1-20 permanece obrigatória antes do
rollout. Não houve escrita operacional em produção ou classificação de clientes.
