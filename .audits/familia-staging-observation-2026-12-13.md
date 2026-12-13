# Observação de staging antes da próxima implantação

Railway02:56–02:58UTC:27serviços em estado live e último deploySUCCESS,
sem patch de infraestrutura pendente. Isso não comprova todos os fluxos. A
consulta protegida do Gateway02:52:19 retornou200/private-no-store, source7ef,
deploy9b3a48da-f716-44e3-974a-0d79c169b9e5, circuitoHub fechado na captura.

Os logs da hora anterior ainda mostram o defeito de disponibilidade do Hub:
6070eventos com nível error no Gateway, não6070pedidos distintos. Os30eventos
recentes inspecionados são503 em hub-legacy-reports-read e hub-admin-read.
Na rota administrativa, count_distinct(requestId) por status registrou1721
identificadores com200 e2220com503 entre01:58:44e02:58:44UTC. É evidência
dos registros do Gateway, não ensaio de usuários nem taxa global do produto.
A correção do marcador de pausa ainda não estava implantada nessa captura.

Gateway: uso médio de aproximadamente0,0098núcleo e memória agregada172124032
bytes na janela consultada. Não há evidência aqui para escalar recursos como
correção desse defeito. Os cinco registros recentes do PostgreSQL rotulados
como error pelo coletor eram LOG de checkpoint normal, não exceções SQL.

Cloudflare02:52:27UTC: Worker ativo02f4eead-c82b-4dff-b0d4-656966a6cb3e,
100%,20bindings. PRO_ARTIFACTS/PYTHON_INPUTS/PYTHON_PREVIEWS apontam ao mesmo
bucket sistemazero-studio-artifacts-staging. Settings e versão concordam no
catálogo791b5c533b7722660ef08566beb1966050fe31ed2270f258b5bdf25701738463.
O preflight de bindings não prevê adições. Não há módulos disponíveis nessa
API para comprovar hash do código. Nenhuma mutação foi feita por esta leitura.

O CI da stagingcd73 iniciou sua implantação oficial depois dessa captura.
A próxima promoção deve esperar essa onda e preservar sua fonte; versões,
circuitos e fluxos precisam ser relidos após a implantação das correções.

O preflightAuth readonly03:09:43 encontrou3decisões existentes, nenhum
snapshot de política sem correspondência, nenhuma decisão incompatível com
a nova cerca e a FK anterior validada. O serviço já estava emcd73, deploy
8f8c4c34-f2c6-4189-a601-3433f5ff31b6. A tabela privada de governança ainda
não existia. Esse inventário não executou DDL ou confirmou consentimentos.

Atualização13/12,04:33UTC: Auth e Members efetivos já estão em b6cee40a2c,
deploysf0eb4565-9e88-44a0-b026-10ea63fbcc18 e2fcc8df0-1f6a-4e16-bcef-bdc24e1e1999.
Os mesmos três consentimentos continuam compatíveis, FK validada, nenhuma tabela
privada de governança. Anotações:0linhas,8192bytes, chave antiga presente e nenhuma
coluna da expansão privada. Não houve DDL por essas leituras.

Hub novo3c4b18f2-0e0a-4dc4-8b9e-8b523c538ff6 chegou aSUCCESS. Métrica protegida
04:31:38 no Gatewayb6/c4a1b807 mostrou circuitoHub fechado, sem reset manual.
RailQL04:30:48–04:32:48: rota hub-admin-read com124requestIds/200,1/401 e1sem
status; nenhuma série503. A rota histórica registrou122/503,1/401 e1semstatus,
conservando a contenção. Na janela anterior04:28–04:32 ainda havia41/503 na
rota administrativa durante a transição. São logs observados, não ensaio de
clientes ou prova de carga. Não apagar os eventos anteriores nem declarar toda
a coorte histórica destinada. Apps ainda estavam em build; onda pública aberta.

Cloudflare04:33:11: Worker02f e catálogo791b permanecem,20bindings, os três R2
apontam para sistemazero-studio-artifacts-staging, preflight sem adições. Nenhuma
ativação Worker ou escrita R2. Domínios04:37:58: os cinco hosts Railway staging
inventariados responderam200 na saúde, TLS1.3/certificado até24/02/2027. Sem
domínio customizado nesses serviços. O tempo pontual inclui DNS/TLS da máquina
da revisão; não é latência de servidor, LCP ou p95 de usuários autenticados.
