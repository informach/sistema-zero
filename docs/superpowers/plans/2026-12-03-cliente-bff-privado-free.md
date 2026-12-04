# Cliente BFF privado FREE

**Objetivo:** preparar o consumidor tipado do transporte privado existente, sem montar shell ou rotas públicas.

- Capturar learningDeliveryActor e SessionUser próprios uma vez por factory, sem refresh, ator do browser ou recondução após mutação.
- Definir inputs e respostas wire estritos em server/native-free-creations-wire.ts usando protocolos Core existentes, datas ISO e os envelopes reais inspect(view/readReceipt) e demais(result/readReceipt).
- Implementar server/native-free-creations-client.ts sobre Pick<GatewayModule,'gatewayFetchHmac'>: doze métodos literais, caminhos learner/adult derivados do ator capturado. Cada RPC começa seu próprio orçamento de até2s, sem renovar JWT ou reaproveitar recibo anterior.
- Reutilizar captureFreeToolAccessRead para correlação privada, janela original e checkpoint. Resultado nominal guarda envelope/sessão em campos privados e fornece captura explícita aos helpers de arquivos existentes; JSON não exporta SID/recibo.
- Não repetir engine de bytes/assinatura, nem inferir licença de chave ou recibo genérico. Validar método/tool/audience/item/revisão/nonce conforme o contrato fornece esses fatos.
- Preservar cancelamento, separar erros conhecidos de infraestrutura/resposta inválida e não ecoar corpo remoto inesperado. Sem retry/fallback legado.
- Provar os doze caminhos, corpo HMAC real com fetch double, correlações, sessão/input imutáveis, timeout/aborto/ACK tardio e sigilo da serialização. Sem SQL/build/tsc/browser.

Gateway compartilhado não é editado por esta unidade. Root foi avisado de que timeoutMs não é consumido pelo gatewayFetchHmac atual (o cliente fornece signal limitado) e da necessidade de redirect:error nesse transporte.
