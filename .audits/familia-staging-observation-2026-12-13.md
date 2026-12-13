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
