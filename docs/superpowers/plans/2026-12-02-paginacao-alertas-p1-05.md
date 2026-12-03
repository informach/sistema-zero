# Paginação completa dos alertas financeiros P1-05

> Execução inline pela coordenação com executing-plans e verificação dirigida.

**Objetivo:** permitir percorrer todos os pedidos que exigem atenção, sem o teto
invisível de100, preservando a ordem dos mais antigos e o conteúdo de crédito.
**Arquitetura:** paginação por chave composta created_at/id no PostgreSQL;
nenhum OFFSET, cache paralelo, alteração monetária ou classificação por texto.
**Stack:** Bun1.3.11, TypeScript/Zod, Drizzle/PostgreSQL.
**Especificação:** revisao-complementar-p1-05.md, pendência100+1; comercial é o
alvo. Não concluir P1-05 nem ativar venda por este recorte.

## Contrato único

Em family-order/attention.ts:

```ts
type AttentionCursor = { createdAt: string; orderId: string }
type AttentionInput = { limit: number; after?: AttentionCursor }
// Entrada pública interna: unknown, validada por Zod; default limit100, máximo100.
// createdAt é UTC com SEIS casas decimais, preservando os microssegundos SQL.
// Saída do serviço/HTTP:
type AttentionPage<T> = { orders: T[]; nextCursor: AttentionCursor | null }
```

A chave não depende da permanência do pedido anterior na fila. Ela representa
posição, não autorização: o token interno continua obrigatório. É uma fila
viva; novos casos anteriores à posição aparecem ao reiniciar a consulta.
Não afirmar snapshot estável entre páginas. Sem UI nesta rota interna: o
consumidor futuro P1-18 usa nextCursor e atualiza a primeira página.

## Construção e provas

- [x] RED SQL na suíte real family-order-postgres: criar101 pedidos de famílias
  próprias pelo serviço; preparar revisão persistida; igualar created_at dos101
  a2026-11-01T01:02:03.123456Z. Percorrer a rota interna autenticada até cursor
  nulo, exigir100 itens iniciais e todos101 sem repetição. Apagar/resolver um
  item da página anterior não pode impedir a continuação. Limitar voltas para
  o teste falhar em vez de entrar em loop.
- [x] Criar schema estrito AttentionInputSchema/AttentionCursor em attention.ts.
  limit deve ser inteiro1..100; campos extras/cursor inválido respondem422;
  ausência do token responde401 antes de consultar o serviço.
- [x] Store retorna {ids,nextCursor}; busca limit+1, ordena created_at ASC/id ASC,
  aplica comparação SQL de tupla com timestamp parametrizado. Cursor vem da
  última linha ENTREGUE, com to_char UTC e precisão6, não de Date do JavaScript.
- [x] Serviço retorna {orders,nextCursor}; mantém credit/state/requiresReview e
  operações por pedido. HTTP encaminha corpo e página, com private/no-store.
  Ajustar todos os consumidores internos e testes para o novo contrato.
- [x] Acrescentar índice family_orders_attention_page_idx(created_at,id) em
  schema.ts e gerar o próximo avanço oficial Funnel0029, depois de conferir
  remoto/coordenação. Não alterar0028/Payments0033. Índice é otimização da ordem,
  não muda elegibilidade nem cria nova fonte financeira.
- [x] Testes HTTP provam cursor encaminhado/retornado sem perda de precisão,
  cache privado e rejeição de entrada inválida; prova SQL cobre limite100+1 e
  desempate no mesmo timestamp com microssegundos.
- [ ] Executar SQL dirigido, contratos/fluxo antigo e Biome/diff; revisão do
  delta. Publicar na staging preservando trabalho externo; tipos/SQL no GitHub.

DDL somente cria índice, sem backfill. Reversão funcional: manter índice e
reparar binário; não voltar a ocultar os casos posteriores. Migração validada
em banco próprio; sem aplicação manual de dados, cobrança ou produção.

Provas locais: RED0/1 sem nextCursor; GREEN SQL47/337 e contratos149/637.
Revisão achou ano0000, que passava o schema e falhava no cast PostgreSQL;
RED0/1, rejeição explícita de0000 e GREEN dirigido2/24. Sem falhas/skips.
Biome/diff limpos. Último item aguarda publicação e qualificação remota.
