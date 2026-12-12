# Publicação de homologação autorizada

Pedido da titular: em staging, publicar os conteúdos em vez de mantê-los em rascunho.

## Decisão

Permitir que a própria conta administrativa autora confirme a aprovação editorial apenas quando o processo estiver no ambiente Railway `staging`, ID `f634cff6-aafb-4804-8b69-172fad4e946e`. A identidade vem da sessão real e permanece registrada na revisão e na publicação. A autorização de homologação será identificada no resumo da revisão. Não se cria um segundo revisor.

A alternativa de usar o fluxo de produção exigiria outra pessoa, já dispensada pela titular para homologação. Alterar diretamente os estados no banco perderia as verificações de prévia, conteúdo e versão. A implementação preserva essas verificações e usa as APIs oficiais.

## Execução

- [ ] Implementar a política de ambiente no repositório de autoria e compor os valores reais na raiz do Members. Nenhum campo da requisição pode habilitar a exceção.
- [ ] Provar em PostgreSQL descartável: autor publica em staging; produção e ambiente incompleto recusam; prévia vencida continua recusada. Verificar os tipos e regressões no GitHub.
- [ ] Integrar na staging e implantar o Members validado. Publicar o acervo em lotes idempotentes pelas APIs oficiais, com a conta real autorizada.
- [ ] Publicar bibliotecas, cursos e trilhas compatíveis, conferir os estados e atualizar recibos. Vídeos ausentes e suporte de execução são verificados separadamente da aprovação editorial.
