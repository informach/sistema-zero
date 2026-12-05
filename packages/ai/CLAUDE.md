# @sistemazero/ai — serviço de IA

Serviço central destinado às chamadas de IA (OpenAI, Anthropic e OpenRouter). Na etapa1, os consumidores ainda permanecem nos clientes antigos.
Criado em 05/12/2026 para trocar os seis clientes de OpenRouter escritos à mão (Zappy e montador
do Estúdio, descrição do Mural, Pensa, voz, helpdesk e marketing) e aproveitar os créditos
disponíveis nas contas de API configuradas pela gestão (OpenAI e Anthropic), com o OpenRouter de reserva.

**Ativação em duas etapas:** a etapa 1 (este serviço, `ai-contracts`, gateway, Members, Admin) entrou
primeiro; a etapa 2 (os consumidores trocando o OpenRouter direto pelo serviço) entra depois que o
serviço existir no Railway. Veja o repasse.

## Revisão completa da etapa 2 (05/12/2026)

- **Custo desconhecido** (`unknownCost` em `repositories.ts`: incerto/reservado com estimativa 0, ou
  confirmado sem valor): com teto ligado, continua segurando novas reservas do fornecedor no período
  (decisão de `fd069c6f87`). Mas `totals`/`byUse` não lançam mais: a página de gasto devolve
  `unknownCostCalls` por fornecedor e o Admin mostra o aviso no cartão. Antes, uma única chamada assim
  deixava `GET /ai/admin/spend` em 503 até o mês virar.
- **Voz:** `openai:gpt-transcribe` entrou na tabela (US$ 0,0045/min). Ele não devolve duração, então a
  chamada fica `uncertain` pela estimativa da reserva (bytes ÷ 4000 × preço/min), nunca "confirmada"
  por estimativa (`review-safety.test.ts`). Direto na OpenAI, o idioma vai em `languages[]` para o
  `gpt-transcribe` (`usesLanguagesField`); os outros usam `language`. Elo da Anthropic na fila da voz
  é pulado (`skipped`, `invalid_request`) e a fila segue, em vez de encerrar.
- **Prazo:** quando o prazo acaba antes do 1º elo, o resultado é `unavailable`, nunca
  `not_configured` (`finalFailure(attempts, ranOutOfTime)`).

Elysia + DDD/hexagonal, schema `ai` no Postgres compartilhado, journal próprio
(`ai_migrations`), porta 3017. Os consumidores falam com ele pelo **api-gateway** com o HMAC de
consumidor que já têm (`helpdesk`, `marketing`, `member-shell`), usando o cliente de
`@sistemazero/ai-contracts`. Guia de uso para a equipe: `docs/operations/ia-fornecedores.md`.
Implantação: `docs/implantacao/fase-1/repasse-servico-ia.md`.

## Mapa

- `src/domain/settings.ts`: fila de cada uso = ordem (do uso ou a padrão) × modelos de cada
  fornecedor (os do Admin ou os das variáveis). `directModel` traduz o slug do OpenRouter para o
  nome do fornecedor direto (`openai/gpt-4.1` → `gpt-4.1`; `anthropic/claude-sonnet-4.5` →
  `claude-sonnet-4-5`).
- `src/domain/prices.ts`: tabela embutida (USD por milhão de tokens; áudio por minuto), com
  ajuste por `AI_MODEL_PRICES` e pelo Admin (o Admin vence). Custo sempre arredondado para cima.
- `src/domain/period.ts`: mês do contador de cada fornecedor (começa no dia de renovação, 00h de
  São Paulo).
- `src/application/engine.ts`: o motor. Monta a fila, corta o indisponível (desligado, sem chave,
  em pausa, sem preço, acima do teto de preço do pedido), reserva no contador e tenta elo por elo.
- `src/application/settings.service.ts`: configuração efetiva (Admin por cima das variáveis), em
  memória por `AI_SETTINGS_CACHE_MS` (30 s).
- `src/infrastructure/providers/ai-sdk-gateway.ts`: Vercel AI SDK 7 (`generateText`,
  `transcribe`), um adaptador por fornecedor, classificação de erro e a transcrição e a consulta
  de geração do OpenRouter (fetch próprio; o SDK não cobre).
- `src/infrastructure/persistence/drizzle/repositories.ts`: contador (`ai.calls`), pausas
  (`ai.provider_pauses`) e configuração (`ai.settings`, linha única).

## Regras que não podem quebrar

1. **Quando cair para o próximo elo:** 429, 5xx, 408, 404 (modelo inexistente naquele
   fornecedor), chave recusada (401/403), sem crédito (402, `insufficient_quota` da OpenAI,
   "credit balance" da Anthropic) e falha de conexão. **400/413/422 não caem** (o pedido está
   errado; tentar outro fornecedor só gasta). Tempo esgotado depois de enviar é **incerto**: só
   cai se `fallbackOnUncertain` (padrão ligado). O Estúdio desliga para nunca cobrar duas vezes a
   família.
2. **Erro HTTP do fornecedor = nada cobrado** (`rejected`). Resposta ilegível ou tempo esgotado =
   `uncertain` (vale a estimativa no teto). Sem custo informado nunca vira zero.
3. **Pausa:** "sem crédito" e chave recusada tiram o fornecedor da fila por
   `AI_PROVIDER_COOLDOWN_MS` (30 min), gravado no banco (vale em todas as réplicas). A chave do
   responsável nunca pausa o fornecedor da plataforma.
4. **Teto mensal:** reserva sob `pg_advisory_xact_lock` por fornecedor. Soma do período =
   confirmados (custo real) + incertos (estimativa) + reservas abertas. Reserva vencida vira
   incerta. Banco do contador indisponível recusa novas chamadas, inclusive com chave externa familiar: não há dispatch sem reserva durável. Pausas/configuração indisponíveis também não reativam fornecedor.
5. **Estúdio (usos `zappy` e `studio-builder`) e pedidos com `priceCaps`:** modelo direto sem
   preço conhecido não entra; elo com preço acima do teto do pedido é pulado; no OpenRouter o teto
   vira `provider.max_price` (o próprio OpenRouter recusa rota mais cara). O OpenRouter não
   precisa de preço local (o custo vem da resposta, `usage.cost`).
6. **Chave do responsável** (`credential`): só OpenRouter, com o modelo do OpenRouter do uso,
   fora da fila, da pausa e do teto da plataforma (`funding = 'family'` no contador).
7. **JSON:** o serviço pede o formato (JSON Schema) e devolve o **texto cru**; quem pediu valida
   com o próprio Zod e repara (o laço é o `completeJson` do ai-contracts, ou o do Pensa/helpdesk).
   Modo estrito só quando o schema permite (`strictCompatible`): campo opcional com estrito dá
   400 na OpenAI.
8. **Privacidade:** nenhum log, erro ou Sentry leva prompt, resposta, áudio ou corpo de erro do
   fornecedor. O log `ai.call` tem só uso, consumidor, fornecedor, modelo, motivo, custo e tempo.
   OpenAI pelo Chat Completions (não guarda a conversa por padrão).

## Armadilhas

- **AI SDK 7 mudou bastante:** system vai em `instructions` (system dentro de `messages` é
  recusado), `Output` é exportado como `OutputInterface` (tipo), uso de tokens em
  `result.usage.inputTokens/outputTokens`. Leia os tipos instalados antes de mexer, não a memória.
- **Zod de versões diferentes entre pacotes** (4.3.6 aqui, 4.5.4 no helpdesk/marketing): o
  `completeJson` aceita um schema **estrutural** (`safeParse` + `toJSONSchema`), não `ZodType`.
- **`bun install` sem `--frozen-lockfile`** sobe o `@types/bun: latest` dos pacotes mexidos
  (1.4.3 → 1.4.5) e duplica o Elysia nos tipos (o typecheck do helpdesk quebra). Restaure as
  linhas do lockfile depois de acrescentar dependência.
- Os testes nunca chamam fornecedor de verdade: `FakeGateway` (motor) e `fetch` falso
  (`ai-sdk-gateway.test.ts`, com os formatos reais de cada API).

## Comandos

```bash
cd packages/ai && bun test tests/engine.test.ts      # um arquivo por vez
bun run --filter @sistemazero/ai db:generate          # migration nova (when = relógio)
```


## Correções da revisão coordenada de05/12

Configuração usa CAS por version (0 sem override,>=1persistida); esperada é
obrigatória e conflito responde409, preservando o rascunho.0001 e0002 foram
geradas oficialmente;0000 publicada permanece intacta.0001 amplia bounds
monetários seguros,0002 acrescenta version/CHECK.

Reserve e settle compartilham provider-lock; resultado final não é reaberto.
Reserva expirada pode receber ACK factual tardio, com correlação preservada.
Custo desconhecido não é zero: fonte sem preço não obtém reserva finita, e
incerteza sem estimativa impede novos gastos finitos até resolução. Os limites
são controles de admissão por estimativa e custo conhecido, sem consulta do
saldo/franquia do fornecedor ou garantia de sua fatura. A gestão deve conferir
o crédito e o regime de cobrança do acesso de API antes da ativação.

JSON repair conserva funding, teto, pin e o prazo total; sinal já abortado não
despacha. Output.schema entra na estimativa. Áudio400/413/422 não autoriza novo
elo, reset após envio é incerto e custo acima de1000USD não vira null.
A autoria de dois modelos não trunca o terceiro silenciosamente: o formulário
preserva texto em edição e impede salvar estado inválido.

A configuração administrativa requer a identidade atual da sessão regular
via Auth, além do JWT da borda. GATEWAY_URL e AI_HMAC_SECRET são necessários
para essa fonte nominal; consumidor ai só alcança own-regular-session. Não
substituir por permissões antigas das claims. A implantação do serviço e a
migração dos consumidores continuam fases separadas, sem fornecedor real
qualificado nesta revisão.


STT: OpenRouter pode retornar usage.seconds e usage.cost no JSON normal. Adaptador
valida ambos sem inventar duração dos bytes; custo factual válido (inclusive0)
prevalece no motor com estimated=false. Fallback duração×preço é estimated=true;
duração inválida/overflow mantém texto e custo incerto. Dados de fornecedor sempre
simulados nos testes; sem afirmar qualificação por uma chamada real de API.
