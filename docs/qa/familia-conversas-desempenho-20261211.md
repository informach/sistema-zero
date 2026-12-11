# Leitura em lote de conversas da equipe

F45 da revisão integral. O endpoint aceitava até 50 conversas, mas conferia o dono
escolar, a mensagem do corte e o watermark anterior com consultas individuais.

O PostgreSQL descartável foi medido no runner com Bun1.3.11: três aquecimentos e dez
medições por lote. O perfil de chamadas confirmou os grupos repetidos entre os cinco
maiores. Oportunidade: impacto3 × confiança5 / esforço2 = 7,5. Acesso, cercas e ordem
das travas permanecem; não foi acrescentado cache de autorização.

| Conversas | SQL anteriores | Dono escolar em lote | Corte e gravação em lote |
|---|---:|---:|---:|
| 1 | 18 | 17 | 15 |
| 10 | 108 | 98 | 69 |
| 50 | 508 | 458 | 309 |

A verificação do dono usa o mesmo predicado correlacionado, na primeira leitura do
lote. A gravação usa um comando com os cortes já validados e conversas já travadas;
um corte sem mensagem impede todo o INSERT. O watermark continua monotônico, a ordem
dos recibos permanece por UUID e os timestamps ficam no PostgreSQL, com microssegundos.
Não há mudança de RNG ou ponto flutuante. Os hashes dos recibos normalizados foram
iguais nas três versões para os três tamanhos.

Reprodução anterior da consulta por escola: run48742237698/2acf34, negativa. Correção
isolada: run48742797422/de7c34, aprovada. Reprodução anterior da gravação individual:
run48745013485/cd4353, negativa. Correção do comando atômico:
run48745820203/685047, aprovada; as 41 regressões SQL de ajuda/roteamento/leitura
também passaram. Incluem lote misto escolar/plataforma recusado sem efeito parcial,
concorrência inversa, estado idempotente, corte zero, mensagens novas, precisão e rollback.

As medianas observadas no lote50 foram246,52ms antes e75,86ms depois. São jobs
diferentes: isso não estima causalmente a redução de latência nem representa p95 de
staging. A redução determinística verificada foi de199 consultas,39,17%, no lote máximo.
Dados completos e hashes: [recibo JSON](familia-conversas-desempenho-20261211.json).

Qualificação integrada e publicação ainda necessárias. O rollback de cada alavanca
é independente: reverter685047 (gravação), depoisde7c34 (dono escolar), se necessário.
O benchmark permanece opt-in pelo ambienteSZ_FAMILY_TEAM_READ_PROFILE=1 no banco
local descartável exigido pelo harness; não se executa contra bases reais de clientes.
