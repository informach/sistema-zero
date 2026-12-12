# Migração segura do índice de consenso de exclusão

O CI completo cc1f327d6d (48909771262, ci-pacotes150422269427) aprovou a correção
de HTTP do Admin e encontrou a migração Auth0068 criando índice bloqueante em
learner_removal_operations, uma tabela existente. A proteção contra esse padrão
permaneceu habilitada e reproduziu a falha localmente.

Antes de substituir qualquer artefato, uma leitura do Auth de staging em
12/12 às01:10:31UTC confirmou61 migrações aplicadas, até a pública0060
(when1796738788462). Nenhum dos cinco hashes privados0068–0072 estava aplicado;
não existiam as novas tabelas de casos manuais/fila de idade nem as colunas de
consenso. Recibo em auth-private-tail-lineage-cc1.json, na pasta operacional.
As migrações privadas0061–0067 permanecem intactas.

Os onze arquivos anteriores (cinco SQL, cinco snapshots e journal) foram copiados
com bytes e hashes conferidos para auth-tail-cc1-before-consolidation. Também
permanecem no commit cc1f327d6d26d19556c9e450a8122179875be1de. O manifesto
familia-auth-unpublished-tail-cc1.json registra a linhagem e a prova de staging.

A geração foi retomada no journal0067 original do pai de25c45b9859bb, com seu
snapshot comparado byte a byte. O comando oficial, sem editar SQL/snapshot/journal
gerados, produziu0068_family_continuity_and_governance:

- SHA256: a4101da53fff7b75b0ef3dbe6e64b7f47b40a57e80dff9c995889b587c3e5f25.
- when1797038038204; idx68; prevId corresponde ao snapshot0067 preservado.
- Consolida apenas a cauda ainda não aplicada. Inclui as duas colunas privadas,
  os checks e as novas tabelas de casos manuais/fila de idade.
- Retira o índice legado; não cria índice bloqueante em tabela existente.

O migrador oficial instala learner_removal_operations_consensus_live_uq com
CREATE UNIQUE INDEX CONCURRENTLY antes do DDL, sob a mesma sessão e trava de
implantação. A definição inclui awaiting_consents, scheduled, erasing e review.
Valida tabela, colunas, método, opclass, predicado, unicidade, ready e valid.
Somente a construção própria, com definição exata e inválida, pode ser retomada;
um índice inesperado bloqueia a implantação sem substituí-lo. Depois do Drizzle,
repete a validação; isso também prepara bancos novos antes de liberar o serviço.
Não existe intervalo de perda da unicidade em uma base existente.

Os hashes antigos0068–0072 foram registrados como linhagem incompatível. Se algum
banco os tiver aplicado, o comando recusa a substituição antes de qualquer DDL,
sem alterar recibos, hashes ou carimbos. A fixture Auth principal agora executa
o mesmo migrador oficial, incluindo operações online, em seu banco descartável.

Quatro provas SQL novas cobrem: instalação/repetição e recusa de definição
inesperada; upgrade desde0067 com escritor ativo, outro escritor admitido e
registro histórico preservado; recuperação de construção concorrente cancelada;
recusa dos cinco hashes substituídos. As provas de consenso existentes continuam
responsáveis por validar o comportamento da aplicação e as concordâncias reais.

Verificação local leve: migration-safety e migration-archive passaram4 testes,
11 asserts; formatter e diff sem erros. As novas provas SQL e os tipos ainda
precisam passar na nuvem. A mudança não foi aplicada em staging.

Atualização: c1f176f5f7 / QA48912070869 passou os13 jobs. Auth executou502 testes
SQL em14 arquivos, incluindo as quatro novas provas operacionais; Members também
passou as integrações e o perfil de consultas. O CI completo anterior encontrou
um teste de dashboard ainda avançando o relógio do leitor, embora a autoridade
agora conserve o relógio de origem. A fixture foi ajustada para avançar o relógio
da autorização; o mesmo SQL e a mesma recusa de resposta tardia serão repetidos.
