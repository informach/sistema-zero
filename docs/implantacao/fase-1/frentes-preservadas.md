# Retomada por etapa

Diretriz da direção em30/11/2026: concluir e revisar uma etapa antes da próxima; full review integrado ao terminar a fase. A etapa ativa é P1-01. Os estados in_progress das demais conservam a verdade histórica de trabalho parcial, sem indicar desenvolvimento simultâneo autorizado pelo novo protocolo.

## Código publicado

Último commit desta frente:8baf13871616bd3e10f7427b6c532b8008191d3c. Contém os contratos puros das bibliotecas; não publica atividades nem conecta editor/player. P1-02/03/04 possuem código aditivo anterior, com gates e rotas familiares públicos ainda fechados. Esses commits não são uma fase entregue.

CI global do produtor Auth8ad59eadad665cc0a194ee0728ce0b36d4ace8b2 passou; o job de implantação estava em execução ao mudar o protocolo. Na última consulta Railway, Auth ainda estava no f7e0da71b3e11aed7a174a283425eb891fb26798. Não publicar consumidores antes de conferir o endpoint aditivo implantado.

## Alterações locais preservadas

1. **P1-02/03, controles parentais:** Members, migração gerada183, transporte GuardianAuthorization, serviços, persistência e testes; member-shell/routes/index.ts com dois testes; comentários dos shims Kids. O conjunto retira autoridade financeira e exige Auth atual. Provas focadas e revisão independente registradas em reviews-002; aguarda produtor implantado e qualificação GitHub do consumidor. Não publicar parcialmente.
2. **P1-02, Gateway:**32linhas de configuração pública familiar e teste family-identity-config ainda não registrados no Auth. Permanecem fora de commits até integração completa. Não aplicar novamente os backups da pasta.tmp.
3. **P1-10, rascunhos:** comando archive no Core, porta, erros, activity-library.schema.ts, activity-draft.repository.ts, import/export no schema principal, migração gerada184/snapshot/journal e teste SQL novo. É trabalho local ainda não publicado nem revisado. Prova inicial:7pass/1fail,29asserções; o caso de falha do recibo precisa reconhecer o erro PostgreSQL envelopado por Drizzle antes de conferir rollback. Log phase1-activity-drafts-sql.log no diretório externo de evidências. Não declarar persistência aprovada. Não publicar184 antes de183; ambas entradas do journal precisam ser preservadas.

Nenhuma dessas alterações será descartada para limpar o status. Commits da etapa ativa adicionam somente caminhos próprios; schema/journal mistos exigem separação explícita quando as respectivas etapas forem retomadas. Não editar migrations geradas à mão. Se houver mudança de schema local ainda inédita, seguir o procedimento de regeneração com o histórico preservado.

## Gate de encerramento de cada etapa

Conferir requisito e dependências; entregar o fluxo ou artefato operacional previsto; executar provas adequadas; revisão independente quando aplicável; corrigir achados e repetir provas afetadas; registrar commit, evidências e limitações. Só então marcar completed e selecionar a próxima etapa. Uma limitação que impeça um aceite mantém a etapa aberta. Aceites humanos, ensaios físicos e ações produtivas não são fabricados por testes ou documentos.
