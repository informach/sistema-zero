# Limpeza do Estúdio em staging — investigação em execução

Atualização às20:51UTC: Gateway365e2a33f6/9b0c8c7d está ativo com inspeção protegida.
GET `/metrics` retornou200/private-no-store, circuito Hub fechado às20:35; as duas
validações inválidas Família→Gateway→Hub retornaram400 sem executar dreno. Às20:42–45
houve novas respostas503 do Hub e o circuito abriu. Portanto o reinício pela publicação
não resolveu a causa. Uma requisição de moderação retornou503 na primeira tentativa e200
na segunda, total2268ms; a repetição afeta também requisições que compartilham o upstream.

Inspeção do banco no processo real Hub, somente leitura e com timeout3s:61conexões idle,
nenhuma trava aguardada na fotografia. As20leituras Auth/Hub de maior máximo no
pg_stat_statements, com pelo menos3chamadas, tinham máximos entre7,9 e29,3ms; são estatísticas
acumuladas, sem afirmar ausência de falhas/timeout não contabilizado. Só nomes de relações,
contadores e hashes das consultas saíram do processo, sem SQL ou valores pessoais.
No recorte20:40–50UTC, CPU máxima por minuto foi0,012core Hub e0,059core Auth, memória
máxima146,4MB/152,5MB. Três leituras factuais de ciclo de vida de sujeitos aleatórios
inexistentes, sem sessão/credencial humana criada, retornaram200 em12–55ms; as janelas
permaneceram com1982–1989ms no relógio do Hub. Nenhuma delas concede acesso nem prova
o fluxo de uma sessão real. Não foi comprovado desvio de relógio nessas leituras.

Encontrada lacuna: o Hub não registrava erros de domínio503. Correção isolada registra
somente código público/status, sem mensagem, stack, causa, corpo ou identidade. Ramo
qa/hub-availability-observability-20261212, Full49024648133 em execução; sem deploy ainda.
Esse ramo também corrige o gerador do recibo público para aplicar Biome: os dados JSON
antes/depois são iguais. A falha de lint anterior veio do recibo público514bdf4d51.

Às18:00:42UTC, Família respondeu503 em POST /api/internal/studio-publication-cleanup,
com1036ms no total e1014ms no upstream. Implantação6d173a92, fonte0c71. A amostra da
hora tinha quatro requisições; seus percentis não qualificam desempenho de uso real.

Leituras protegidas, sem executar limpeza:

- R2: as três filas de publicação/reserva/capas adultas estavam vazias. Os três cursores
  de manutenção tinham última gravação às18:00:42UTC. Leituras usaram ListObjectsV2 e
  HeadObject, com a configuração explícita do serviço Família de staging; nenhum objeto
  foi alterado e nenhuma credencial foi registrada.
- Hub: as duas tabelas e a coluna author_id existem; zero tarefas adultas pendentes.
  PostgreSQL em transação readonly, timeout3s/lock1s, origem/deploy conferidos.
- Configuração: HMAC Família/Gateway e token Gateway/Hub coincidem. Endereços privados
  e portas3000/3010 coincidem com os serviços configurados.
- Gateway→Hub: DNS retorna IPv4/IPv6 e GET /health responde200 em7–10ms. Comandos sem
  o audience obrigatório, usados apenas para conferir validação, recebem400 diretamente
  no Hub e503 CIRCUIT_OPEN através do Gateway. Nenhum desses comandos chegou ao dreno.
- Gateway0c71/19e5b14e: configuração vem do módulo, circuito com cooldown10s e throughput
  mínimo20. O backend de estado não foi configurado no ambiente; aplica o default memory.
  Os logs recentes mostram bloqueios open_circuit; a causa da retenção ainda não foi provada.

Família recebeu outra publicação pública durante a leitura: d12435b8/d3202eca. Gateway
e Hub permaneceram0c71. As correções privadas da revisão continuam sem deploy.

O JSON protegido de /metrics foi estendido para observar estado no store, cópia local,
relógio e cooldown, preservando os tokens de tentativa no processo. A leitura não disputa
tentativas e mantém a resposta Prometheus existente. Precisa ser qualificada e publicada
para conferir o estado do processo que atende às requisições. Isso ainda não corrige nem
encerra o achado operacional.

Recibos ficam em tmp/revisao-familia-2026-12-10: staging-resource-http-observation,
staging-private-storage-read, staging-hub-cleanup-schema-read, staging-hub-cleanup-queues-read,
staging-cleanup-config-read, staging-cleanup-validation-probe e staging-gateway-hub-health-read,
todos com sufixo20261212. A conferência TLS dos cinco hosts passou, negociando TLS1.3/h2;
isso não substitui o acesso às configurações da zona Cloudflare, adiado nesta sessão.
