# Publicação de homologação autorizada

Pedido da titular: em staging, publicar os conteúdos em vez de mantê-los em rascunho.

## Decisão

Permitir que a própria conta administrativa autora confirme a aprovação editorial apenas quando o processo estiver no ambiente Railway `staging`, ID `f634cff6-aafb-4804-8b69-172fad4e946e`. A identidade vem da sessão real e permanece registrada na revisão e na publicação. A autorização de homologação será identificada no resumo da revisão. Não se cria um segundo revisor.

A alternativa de usar o fluxo de produção exigiria outra pessoa, já dispensada pela titular para homologação. Alterar diretamente os estados no banco perderia as verificações de prévia, conteúdo e versão. A implementação preserva essas verificações e usa as APIs oficiais.

O mesmo ambiente permite publicar o catálogo dos cursos antes das gravações. Aulas sem vídeo real continuam identificadas como não produzidas, sem mídia fictícia. Em produção, o catálogo continua exigindo aula publicada. Trilhas que dependem de um recurso ainda não executável são registradas como impedidas.

## Execução

- [x] Implementar a política de ambiente no repositório de autoria e compor os valores reais na raiz do Members. Nenhum campo da requisição pode habilitar a exceção.
- [x] Provar em PostgreSQL descartável: autor publica em staging; produção e ambiente incompleto recusam; prévia vencida continua recusada. Verificar os tipos e regressões no GitHub. Workflow [49019144336](https://github.com/informach/sistema-zero/actions/runs/49019144336), fonte `17e6d5b7a152ae913a567af7b364030bc886be86`, aprovado. Os testes do curso comprovam também a recusa de catálogo vazio em produção e sua publicação em homologação sem vídeo fictício.
- [x] Integrar na staging e implantar o Members validado. Publicar o acervo em lotes idempotentes pelas APIs oficiais, com a conta real autorizada. Railway `df8e18be-8553-477e-adeb-452e3d8e4709`, SUCCESS, SHA relido no processo remoto. 961 atividades distintas publicadas em 49 lotes.
- [x] Publicar bibliotecas, cursos e trilhas compatíveis e conferir os estados: 34 bibliotecas, nove catálogos de curso e sete trilhas. A releitura autenticada confirmou todas as contagens. Duas trilhas adultas permanecem impedidas pela ausência de execução de bibliotecas no aplicativo adulto. As 127 posições de aula/254 partes de vídeo seguem planejadas, com zero vídeo gravado; nenhum vídeo ou progresso foi inventado. Recibo atualizado com estados reais.

## Visibilidade das aulas no Kids

A publicação inicial dos catálogos deixou as aulas sem gravação invisíveis. Depois do relato da titular, foram publicados avisos de preparação nas 127 aulas financeiras e nas doze de matemática da Faísca, sem vídeo fictício. O mecanismo existente impede concluir esses avisos. A releitura confirmou todos os rascunhos integrais preservados; a sequência foi aberta apenas em staging para revisão. A [conferência de acesso](ACESSO-PELO-ALUNO.md) registra os resultados reais no Kids e os limites da liberação administrativa de teste.
