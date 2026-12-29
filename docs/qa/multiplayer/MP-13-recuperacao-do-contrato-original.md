# MP-13: recuperação privada do contrato original

## Entrega e autoridade

`POST /funnel/internal/financial-source-recovery` permite exclusivamente ao HMAC de Members consultar o original de uma referência financeira. Gateway injeta o token interno de Funil e o consumidor real de Payments, sobrescrevendo dados forjados do chamador. A rota de Payments continua exclusiva de Funil. Foram reutilizadas as credenciais existentes, sem variável nova.

Funil observa a fonte pelo cliente privado existente, confere hash/versão/consumidor e lê o contrato aceito duas vezes. Confere oferta V2 completa, hash comercial, intervalo, vínculo exato da fonte, cobrança inicial e comprador. Na assinatura, ausência da identidade inicial nativa permanece pendente. Espera no banco não renova os quinze segundos da observação; o consumidor e o sinal de cancelamento são capturados antes das esperas.

O resultado é discriminado: `original-required`, `source-binding-required`, `buyer-required` ou `resolved`. Somente o último contém UUID da conta e recibo comercial completo. Nenhum deles significa acesso ativo ou confirmação de dinheiro. Pendência, zero capturas e estorno podem recuperar um original conhecido; não criam conta nem concessão. Ausência de original não recorre ao catálogo ou à matrícula física.

Na conferência da próxima etapa, a fonte com `unavailable` também foi mantida elegível para localizar o original: é conhecimento financeiro de revisão que o consumidor precisa persistir, sem permitir uma primeira concessão. Rejeitar essa consulta impediria o avanço da cabeça de uma compra já entregue. O ensaio de corpo adulterado continua recusado. O resultado `resolved` qualifica exclusivamente o original comercial e seu vínculo, incluindo nesse caso uma referência atual de revisão.

Após esse ajuste, a regressão conjunta repetiu os 1.551 testes sem falhas (`.cache/mp13-original-recovery-review-knowledge.log`) e o Astro repetiu os 493 arquivos sem erros (`.cache/mp13-original-recovery-review-knowledge-types.log`). Não foram necessárias mudanças nos contratos, transporte ou SQL.

Pedidos têm teto de 4 KiB. A resposta tem teto de 72 KiB mais 256 bytes para o envelope. Não transporta nomes/contatos do comprador, contexto completo do lead, tokens ou observação financeira de 2 MiB. Respostas usam `no-store`; erros desconhecidos são reduzidos a código genérico. O cliente de Members valida estrutura, correlação de fonte/consumidor, monotonicidade e divergência na mesma versão.

O transporte financeiro de Members foi extraído para compartilhar assinatura, configuração, cancelamento, limite de bytes e prazo de doze segundos. A verificação semântica da resposta também fica dentro desse prazo. As regras específicas da observação fresca continuam no adaptador de refresh; recuperação comercial não substitui essas regras.

## Revisão e verificações

- Regressão conjunta de commerce/Core, Funil, Gateway e os dois clientes financeiros de Members: **1.551 passaram, 34 SQL pulados, nenhuma falha, 232.399 asserções**, `.cache/mp13-original-recovery-regression-final.log`.
- Foco final em contratos, aplicação, HTTP privado e clientes: **55 passaram, nenhuma falha, 159 asserções**, `.cache/mp13-original-recovery-final-focused.log`. As correções posteriores de fixtures também foram cobertas pela regressão conjunta final.
- Members completo: **3.096 passaram, 874 SQL pulados, nenhuma falha, 27.412 asserções**, `.cache/mp13-original-recovery-members-full.log`.
- Banco descartável com migrations reais do proprietário, contrato aceito e caminho Members → Gateway → Funil por HTTP/HMAC: **12 passaram, nenhuma falha, 109 asserções**, `.cache/mp13-original-recovery-owner-sql-final.log`. Quatro cenários novos usam PostgreSQL, Gateway e handlers reais, com a porta de Payments controlada; os oito restantes são os testes existentes de contrato aceito. Não é homologação da Efí nem prova do consumidor financeiro inteiro. Os registros completos de contrato e os marcadores foram comparados antes/depois.
- Tipos completos de Core, Gateway, Members e testes Multiplayer passaram. Astro verificou **493 arquivos, zero erros, zero warnings e 13 hints em arquivos não alterados**. Logs `.cache/mp13-original-recovery-{core,gateway,members,test,funnel}-types.log`.
- Biome dos 18 arquivos TypeScript e diff sem erros. A prova de SQL nova foi incluída no runner protegido de fundação; fora dele, fica explicitamente pulada.

A revisão corrigiu quatro tipagens de fixtures apontadas por Astro: contrato esperado opcional, união de headers, metadados de `RowList` e versões diferentes do driver. O teste SQL agora usa o driver do próprio Funil e compara arrays de dados JSON, sem casts. O pool desse driver fecha antes de destruir o banco isolado. O primeiro teste da cadeia também revelou a ausência de IP de socket na execução em memória; a fixture fornece o IP sintético do proxy confiável configurado, sem alterar nenhuma regra produtiva de autenticação.

## Pendências preservadas

Consulta do original não é recuperação/aplicação transacional dos direitos. Falta ligar o consumidor por fonte, guardar/retomar pendências, tratar as fontes antigas sem manifesto original e concluir o financiamento com crédito e sua matriz. A rota pública de `entitlement_source.changed` continua retornando 503. O cliente novo não foi ligado automaticamente a ela.

Não houve push, merge, deploy, banco remoto ou conta real. Para implantação futura, o reader privado de Funil e a rota de Gateway precisam existir antes de compor o consumidor de Members; a ordem final e a ativação permanecem condicionadas ao aceite completo de MP-13.
