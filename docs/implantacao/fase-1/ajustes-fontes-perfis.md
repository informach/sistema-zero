# Escolha da fonte para criar perfil — revisão P1-02

Recorte revisado: entrega `c16aa05ef`, incorporada por `3077c6fe2`. A criação e
o worker continuam responsáveis por reconferir guarda, declaração, custódia,
fonte e capacidade. A listagem é informativa e nunca concede acesso.

Três problemas foram reproduzidos em Postgres e corrigidos pela coordenação:
licença futura oculta; compra elegível escondida por cem fontes vencidas;
autorização D2 aceita fora da janela atual. Reviews043 registra os casos.

## Contrato da consulta

`GET /members/parents/families/:familyId/profile-sources` usa sessão parental
própria autenticada pelo Gateway, token interno configurado e D2 atual do Auth
para `manage_family`. Recusa contexto infantil, suporte e conta intermediária.
Todas as respostas da rota têm `Cache-Control: private, no-store`.

- `limit`: inteiro de1 a100, padrão50.
- `cursor`: opcional, no formato `kind:UUID`, fornecido pela página anterior.
- Resposta: `familyId`, `sources` e `page { limit, nextCursor }`.
- `nextCursor=null` encerra a paginação. O consumidor deve seguir as páginas
  enquanto houver cursor, sem interpretar a primeira página como inventário total.

A elegibilidade é aplicada no SQL antes do limite: família correta, fonte
confirmada com capacidade, concessão ativa da versão atual e término ainda
não vencido. Inclui concessões futuras, permitindo preparar um perfil antes
do início contratado. A autorização de uso continua respeitando o início da
licença. O contador de vagas e a reserva são reconferidos na operação de escrita.

Ordenação e cursor usam origem e UUID. Fontes `purchase` e `scholarship` com o
mesmo UUID permanecem distintas. Fontes vencidas não consomem o limite das
fontes elegíveis. Cada página possui seu snapshot SQL consistente e exige uma
nova conferência D2; o cursor não é uma autorização reutilizável.

## Janela de autoridade

Gateway e serviço conferem o eco exato de ator/SID, família e permissão. O
relógio é capturado antes da RPC; resposta futura, prazo vencido, recuo e frame
inválido falham como indisponibilidade. O serviço reconfere a mesma janela
depois de a transação de leitura terminar e de projetar o DTO final. Nenhuma
nova prova é obtida para salvar um resultado produzido fora do prazo original.

## Provas

RED SQL:2 testes passaram e3 falharam, reproduzindo os três problemas. GREEN
final:6 testes /24 asserções com Postgres próprio, incluindo cem fontes vencidas,
paginação, UUID coincidente em origens diferentes e prova de que licença futura
não libera uso antecipado pelo avaliador real de licenças. Transporte:4 testes /
37 asserções, com query, ator, token, cache, divergência e relógio.

A revisão independente final não encontrou residual neste delta. A fixture de
autoridade usa o contrato do Core, corrigindo também o erro de tipos apontado no
run095362188. Tipos globais e implantação deste novo delta são verificados no
GitHub; não são presumidos pelos testes dirigidos. Sem DDL neste bloco.

A P1-02 permanece aberta para os demais consumidores, dependências comerciais,
remoção distribuída, UX e provas integradas do plano. Esta revisão não presume
o SHA efetivamente implantado do produtor Auth nem encerra a admissão inteira.

Após a entrega da tela0b69c2687, a coordenação ligou a query do BFF à paginação
e o cliente percorre todas as páginas, recusando família divergente, cursor sem
avanço e cancelamento. BFF correlaciona família/nonce/perfil nas respostas de
criação e acompanhamento. Provas BFF/helper:8 testes /37 asserções. A revisão
completa da tela encontrou outros problemas de retomada/polling/família,
registrados em reviews044 e ainda pendentes. Esta ponte não fecha esses achados.
