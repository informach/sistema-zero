# MP-13: produtor e leitura da fonte financeira atual

Data: 30/11/2026. Estado: **checkpoint revisado e verificado localmente; MP-13 em andamento**. Não encerra MP-13, não habilita hospedagem e não autoriza promover o lote isoladamente. Nenhum push, deploy, cobrança, estorno real ou dado de cliente foi usado.

## Comportamento implementado

Payments persiste fatos completos da fonte financeira sem inventar uma conta Auth. A fonte é o pagamento avulso ou a assinatura real. Cada pagamento recorrente usa a fonte da assinatura. `save` de ambos os agregados e `recordPaidCycle` adquirem a mesma fence antes de locks de linhas; dados, snapshot imutável, cabeça e evento de outbox são gravados no mesmo commit.

Há dois hashes: um dos fatos, para ignorar mudanças meramente operacionais, e outro do snapshot, que inclui versão e horário. A fonte conserva a cabeça mesmo com zero capturas. Mudanças de período, confirmação do ledger e estorno do filho avançam essa cabeça. Contador do pai, claim de reconciliação e calendário indicativo não comprovam cobertura. Cancelar renovação conserva os períodos registrados. Período ou data de estorno ausente permanece ausente, sem derivação de `updatedAt`.

O evento `entitlement_source.changed` leva somente uma referência pequena. Vai exclusivamente ao consumidor proprietário e deduplica pelo eventId daquela versão; a chave do agregado sozinha perderia estornos e versões posteriores. Até 4.096 capturas e 2 MiB no snapshot, sem truncamento. Contato, cartão, token e metadata livre não entram nessa fronteira.

`POST /payments/internal/entitlement-sources/observe` verifica evento e hash da referência histórica e lê a cabeça atual sob a fence. Assim, uma referência de pagamento quitado anterior ao estorno devolve o estado atual estornado. O endpoint exige token interno configurado, HMAC e consumidor proprietário. Ausência de configuração não tem fallback de desenvolvimento. Respostas são `no-store`. Na borda, só o HMAC do funil alcança essa rota, com re-assinatura como o consumidor real do Gateway no Payments.

O verificador do Core confere fonte, proprietário, versão, hash, datas e observação menor que quinze segundos. Exige relógio confiável depois de esperas; um consumidor ainda precisa fazer essa verificação após seus RPCs e locks. O transporte sozinho não implementa essa disciplina nem substitui a transação de concessão.

## Achados corrigidos na revisão

1. A correlação do checkpoint anterior comparava o consumidor financeiro com `FUNNEL_CONSUMER_ID`. O Gateway re-assina como seu próprio consumidor no Payments, que pode ter outro nome. O transformer agora atesta `GATEWAY_CONSUMER_ID` após validar a assinatura. O header reservado é removido de toda entrada externa e o receptor de produção usa essa atestação. Um teste com nome diferente do padrão alcança a recuperação; assinatura incorreta, dono forjado e chamada direta sem token são recusados.
2. O teto por rota do Gateway antes dependia de Content-Length. Os caminhos que bufferizam para HMAC/resign passaram a usar o reader limitado do Core. Contam bytes do stream, cancelam ao exceder o teto, devolvem 413 e conservam finalizers. Há negativos sem tamanho declarado, com UTF-8 e stream que não termina, além do limite exato e assinatura do corpo intacta. O proxy sem buffer conserva o contrato global existente.
3. Um novo evento não pode receber sucesso genérico antes de a inbox de Members existir. O funil responde 503 a `entitlement_source.changed` antes do dedupe antigo. A entrega permanece pendente, inclusive após o teto normal e durante ausência de configuração do consumidor, com backoff limitado e alerta. Uma reentrega conserva a identidade e o corpo originais. Na publicação anterior à fila HTTP, uma falha permanente pode ir para DEAD; a retenção agora preserva esse evento financeiro para revisão, sem apagá-lo após trinta dias. A recuperação operacional auditada continua no aceite de operação; o ensaio SQL de replay é apenas uma fixture local.
4. A revisão SQL reproduziu a proteção ausente de imutabilidade e corrigiu a interação entre trigger de inserção e upsert de head. A escrita usa insert inicial ou update versionado sob a fence. Um trigger diferido exige publicação conjunta; versão sem cabeça/evento não commita.

## Banco e migrações

- `0032_entitlement_source_snapshots`: gerada pelo Drizzle a partir do schema, cria as tabelas `entitlement_source_snapshots` e `entitlement_source_heads`.
- `0033_entitlement_source_guards`: customizada pelo fluxo oficial, protege imutabilidade, identidade, sequência e publicação conjunta.
- Não houve edição manual de migrations geradas ou snapshots. As novas tabelas não varrem nem reescrevem compras antigas. Nenhuma migração foi aplicada fora de bancos descartáveis locais.

O inventário dos writers examinou também claims do pagamento/assinatura, `subscription-billing.repository.ts` e `cycle-history-review.repository.ts`. Os dois últimos alteram projeção indicativa ou contadores/auditoria, não capturas, ledger ou períodos pagos. O worker de recuperação de período continua usando os mesmos repositórios de negócio e, portanto, a mesma fence.

## Limites do checkpoint e próxima parte

**Ainda não existe a aplicação V2 completa em Members.** Faltam a normalização com comprador real e benefício congelado, inbox e cabeça de fonte com zero intervalos, concessão/projeção/rightsEpoch/outbox na mesma transação e recuperação sob eventos fora de ordem. Os handlers antigos de `payment.paid` e a confirmação síncrona ainda precisam respeitar a mesma autoridade atual; proteger só hosting deixaria outro acesso ressuscitar. Nenhuma dessas garantias é inferida dos testes do produtor.

Compras avulsas empilhadas precisam usar a âncora realmente persistida em Members. Revogação tem instante efetivo explícito. Concessão manual e licença mantêm origem própria, sem assinatura artificial. A autoridade institucional continua em MP-14; mapa comercial, sandbox e integração da base Hub permanecem pendentes.

A ativação deve instalar e conferir leitores antes de habilitar o fluxo integrado, aplicar as migrações e confirmar o código de todos os processos escritores. Um processo financeiro antigo fora da fence impede aceitar este protocolo. A retenção/recuperação de filas deve ser ensaiada junto ao consumidor final. Também permanece a investigação adjacente da criação síncrona incerta, descrita no plano técnico.

## Evidência

Os recibos locais ficam em `.cache/mp13-source-*.log` e `.cache/mp13-financial-*.log`. Os testes SQL usam serviços descartáveis e ambiente filho verificado, sem fallback para o banco de desenvolvimento ou produção.

- Regressão de Funil, Payments, Gateway e contratos direcionados do Core: **1.866 passaram, 27 pulados, zero falhas**, 232.964 asserções, 176 arquivos. Os pulados incluem integrações com seus próprios gates; não foram contados como SQL executado.
- PostgreSQL da fonte financeira: **12 passaram, zero falhas**, 63 asserções. Duas conexões independentes, rollback por falha injetada de outbox, ledger posterior ao filho, reparo do recibo antigo, estorno pelo repositório real, telemetria sem versão nova, zero capturas, propriedade, hashes, guards diretos e retenção/replay da dead letter. Não é teste de duas máquinas ou homologação do consumidor final.
- Regressão PostgreSQL de Payments: **18 passaram, zero falhas**, 89 asserções. Inclui a fila anterior de períodos, estorno durável, controle de versão e rollback conjunto com os novos produtores ligados.
- Typechecks completos de Core, Payments e Gateway passaram. Astro conferiu 480 arquivos: **zero erros, zero avisos e 12 hints**. O build do Funil concluiu; Rollup registrou uma anotação do pacote Zod que remove durante o build.
- Drizzle: geração sem alterações, hashes preservados e journals/snapshots válidos em Multiplayer, Members, Hub, Funil e Payments.

Biome: 36 arquivos próprios conferidos, sem diagnósticos. `git diff --check` limpo. A suíte de fonte usa duas conexões/handles reais; não afirmar ensaio multiprocesso ou produção com base nisso. A integração da raiz compartilhada continua dependente da base Hub descrita no checkpoint MP-11.
