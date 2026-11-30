# P1-02 — memória da tipagem do Members

O rastreio do GitHub `46509881263`, em `88dfd19`, reproduziu o esgotamento do
heap de 8 GiB, sem diagnóstico TypeScript anterior ao aborto. Foram 4min53s e
8.482 MiB de RSS máximo (8.685.372 KiB). O rastreio parcial foi preservado mesmo
com a falha do compilador.

`src/interfaces/http/server.ts` consumiu 48,356s na verificação; 48,336s pertencem
à expressão que encadeava os controladores. Os registros de tempo mostram o
custo crescente das combinações sucessivas. A anotação anterior no helper de
teste não eliminou a falha e não constitui correção comprovada.

## Alteração isolada e equivalência

Cada controlador continua com seus tipos, schemas e handlers verificados. A
composição registra os mesmos plugins na mesma instância Elysia e na mesma
ordem, em chamadas independentes. O tipo de todas as rotas acumuladas deixa de
ser transportado entre os controladores. Nenhum consumidor do servidor usa
Eden: a composição de produção usa `listen`/`stop`; os testes usam HTTP.

Não há cast, `any`, supressão, arquivo excluído, mudança de heap, paralelismo ou
redução da verificação. Não foram alterados os corpos dos controladores, a
ordem dos hooks globais, a autenticação nem as regras de negócio.

Antes e depois, o inventário do servidor real construído pelo helper apresentou
432 registros de rotas, na mesma ordem e com as mesmas quantidades de hooks,
SHA-256 `cb6db200595c91b4273f209bbaa3dd6ce96407f138e975dacb21b8024fc99129`.
Isso cobre a configuração do helper, não todos os plugins opcionais de produção.
O diff também conserva as condições e os argumentos de todos os plugins opcionais.

Verificações focadas após a alteração: SQL de capacidade/reserva 29/123 e HTTP
mais validação de borda 28/101; Biome e `git diff --check` aprovados. Artefatos
locais de diagnóstico ficam em
`D:/sistema-zero-review-fase1-20261129-evidencias/members-types-profile-88dfd19`
e `members-routes-{before,after}.json`.

Revisão independente somente leitura não encontrou regressão concreta. Conferiu
a mutação da mesma instância na versão instalada do Elysia, a ordem dos hooks e
os consumidores reais. Não substitui a qualificação remota de memória.

## Comparação e limites

A nova execução do workflow de diagnóstico mantém Node24, Bun1.3.11,
dependências congeladas, heap8192 e a verificação completa do pacote. Preserva
tempo/RSS/rastreio. O gate normal continua obrigatório; o workflow de diagnóstico
não implanta nem substitui checks.

A comparação `46512666740`, em `a3105d428`, concluiu a análise em 2min15s,
com RSS máximo de 4.548.348 KiB (4.442 MiB), queda de aproximadamente 48%.
O compilador gerou os diagnósticos e o rastreio completo. Encontrou um TS2345 na
fixture de headers de `access-rights.repository.test.ts`: a união inferida dos
objetos introduzia propriedades opcionais `undefined`, incompatíveis com
`Record<string, string>`. A lista passa a declarar esse tipo de entrada; os seis
casos de rejeição e suas asserções permanecem iguais. Não há cast nem retirada
de validação. A execução seguinte ainda precisa qualificar essa correção; o
resultado anterior demonstra a redução de memória, mas não é um check aprovado.

Ordem de respostas e desempates de domínio permanecem iguais; ponto flutuante
e aleatoriedade não se aplicam à alteração. Caso a comparação revele regressão,
reverter apenas o commit desta composição, preservando o diagnóstico e os
demais blocos da P1-02. Nenhum ganho de desempenho em produção é alegado.
