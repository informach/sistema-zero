# MP-13: entrada S2S da atualização financeira

Checkpoint local de 30/11/2026. O consumidor completo e a atualização automática permanecem pendentes. Sem deploy ou dados reais.

## Fronteira implementada

`POST /funnel/internal/financial-source-refresh` aceita HMAC somente de Members. O Gateway injeta o token interno existente do Funil e seu consumidor real de Payments, sobrescrevendo entradas externas. Reescreve para `/api/internal/financial-source-refresh`, com 4 KiB de corpo, teto de 1.200 consultas por minuto por principal e doze segundos de timeout. Não concede a Members a credencial nem a rota direta de Payments.

O Funil exige configuração, token válido e identidade financeira atestada. Lê no máximo 4 KiB reais antes de JSON, incluindo requisição direta com Content-Length falso. Impõe prazo de leitura e retorna `no-store` em todos os resultados. Só chama o serviço de refresh depois dessas verificações; compra, conta e fonte são conferidas antes do RPC financeiro. Respostas de erro não expõem comprador, contato, contrato ou snapshot.

Não há variável nova: usa os tokens e identidades existentes. A rota privada é uma consulta; não registra conta, não concede matrícula e não confirma entrega financeira. A publicação do recurso continua condicionada à aplicação transacional completa.

## Conferência

- Gateway real com encaminhamento controlado: assinatura ausente, outro consumidor, Funil, assinatura de outro caminho e corpo excessivo são recusados. Members válido tem token, consumidor e caminho efetivamente substituídos pelo pipeline.
- Entrada real do Funil com repo em memória e autoridade controlada: token/atestado ausentes ou divergentes, excesso de bytes e indisponibilidade falham fechados; resposta positiva conserva a observação original sem conceder acesso.
- Ampliar a allowlist para aceitar Funil fez falhar a regressão. Restaurada a restrição, **13 testes passaram, zero falhas, 62 asserções** nos dois arquivos direcionados.
- Gateway e Funil completos: **1.372 passaram, 27 pulados, zero falhas, 231.508 asserções**, 135 arquivos. Os casos SQL dessa execução continuam explicitamente pulados.
- Typecheck completo do Gateway passou. Astro conferiu 486 arquivos com zero erros, zero avisos e 12 hints. Biome: seis arquivos limpos; diff limpo.

Recibos: `.cache/mp13-refresh-http-reviewed-targeted.log`, `.cache/mp13-refresh-http-all.log`, `.cache/mp13-refresh-http-allowlist-mutation-red.log`, `.cache/mp13-refresh-http-gateway-types-reviewed.log` e `.cache/mp13-refresh-http-funnel-types-reviewed.log`.

Ainda falta a coordenação de atualização entre réplicas, a separação do orçamento interno de Payments das compras, a aplicação automática em Members e os demais itens de MP-13. Não habilitar polling de partidas antes desse conjunto.
