# Retomada por etapa

Atualização de01/12/2026: a direção autorizou outra sessão a executar P1-04
em paralelo à P1-02. Ver `coordenacao-frentes.md`. A diretriz histórica abaixo
permanece válida para outras etapas; cada frente conclui e revisa a própria
etapa, com full review integrado ao final. Não descartar os trabalhos preservados.

Diretriz da direção em30/11/2026: concluir e revisar uma etapa antes da próxima; full review integrado ao terminar a fase. P1-01 foi concluída e revisada; a etapa ativa agora é P1-02. Os estados in_progress de P1-03/04/10 conservam a verdade histórica de trabalho parcial, sem indicar desenvolvimento simultâneo autorizado pelo novo protocolo.

## Código publicado

Último commit desta frente:8baf13871616bd3e10f7427b6c532b8008191d3c. Contém os contratos puros das bibliotecas; não publica atividades nem conecta editor/player. P1-02/03/04 possuem código aditivo anterior, com gates e rotas familiares públicos ainda fechados. Esses commits não são uma fase entregue.

CI global do produtor Auth8ad59eadad665cc0a194ee0728ce0b36d4ace8b2 passou. Railway confirmou esse SHA em SUCCESS no Auth (deployment17375882-963d-47b3-9a85-6fb475582ce0). Em P1-02, o smoke HTTP somente leitura passou tanto no Auth quanto pela rede interna a partir de Members, usando seus próprios token/origem configurados, sem imprimir segredos: sem token401, com token200/allowedfalse para IDs sintéticos. O bloqueio de dependência foi resolvido; consumidor segue para qualificação GitHub.

## Alterações locais preservadas

1. **P1-02/03, controles parentais:** Members, migração gerada183, transporte GuardianAuthorization, serviços, persistência e testes; member-shell/routes/index.ts com dois testes; comentários dos shims Kids. O conjunto retira autoridade financeira e exige Auth atual. Provas focadas e revisão independente registradas em reviews-002; aguarda produtor implantado e qualificação GitHub do consumidor. Não publicar parcialmente.
2. **P1-02, Gateway:**32linhas de configuração pública familiar e teste family-identity-config ainda não registrados no Auth. Permanecem fora de commits até integração completa. Não aplicar novamente os backups da pasta.tmp.
3. **P1-10, rascunhos:** fontes e teste movidos para `.tmp/p1-10-184-parked/files`, com SQL/snapshot/journal e schema anterior arquivados ao lado. O comando Core archive está descrito no README do arquivo. A migração inédita184 foi removida SOMENTE pelo comando oficial drizzle-kit drop, sem mudar183 e sem banco remoto. Na retomada, restaurar fontes e gerar migration nova sobre o histórico atual; nunca copiar o journal/snapshot antigo de volta. Prova inicial7pass/1fail29asserções permanece pendente: o helper precisa reconhecer o erro PostgreSQL envelopado antes de conferir rollback. Não declarar persistência aprovada.

Nenhuma dessas alterações será descartada para limpar o status. Commits da etapa ativa adicionam somente caminhos próprios; schema/journal mistos exigem separação explícita quando as respectivas etapas forem retomadas. Não editar migrations geradas à mão. Se houver mudança de schema local ainda inédita, seguir o procedimento de regeneração com o histórico preservado.

## Gate de encerramento de cada etapa

Conferir requisito e dependências; entregar o fluxo ou artefato operacional previsto; executar provas adequadas; revisão independente quando aplicável; corrigir achados e repetir provas afetadas; registrar commit, evidências e limitações. Só então marcar completed e selecionar a próxima etapa. Uma limitação que impeça um aceite mantém a etapa aberta. Aceites humanos, ensaios físicos e ações produtivas não são fabricados por testes ou documentos.
