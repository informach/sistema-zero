# Carregamento após a integração dos perfis Kids

Workflow48677807148, candidatof07c66e99b, basea61e0cc88e. Os três jobs passaram. Cada aplicativo foi compilado nas duas versões, no mesmo runner Ubuntu, com Bun1.3.11 e Node22.24.0. Cada cenário abriu um processo standalone novo, sem cookies ou credenciais; Gateway e JWKS eram stubs locais que recusam qualquer chamada e exigem contador zero. Os recibos estão nos três artefatos `shell-cold-*` do workflow.

| Aplicativo | Primeiro GET /login: base → candidato | RSS após login: base → candidato | Primeira API healthz: base → candidato |
| --- | --- | --- | --- |
| Família | 3654 → 1038ms | 713183232 → 301137920 bytes | 4035 → 2069ms |
| Kids | 3587 → 1059ms | 669302784 → 293302272 bytes | 3384 → 2131ms |
| Escola | 2900 → 738ms | 607277056 → 225452032 bytes | 2819 → 1832ms |

As três respostas de login em cada versão foram200, com o mesmo hash do conteúdo de `main` e cache privado sem armazenamento. As APIs conservaram caminhos, status, corpo e cache. Família e Escola também recusaram dois POSTs com JSON malformado em `/api/auth/login`, com400 e sem chamar o Gateway. Kids só mede healthz nesse cenário, pois não exporta login adulto por senha. Nenhuma conta foi acessada ou mensagem enviada.

É uma amostra de primeira abertura por versão e cenário, com duas repetições quentes. Não mede p95, rede dos usuários, fluxos autenticados ou editores. Mostra melhoria da entrada e das APIs na integração, sem transferir a regressão observada para o primeiro healthcheck.

No navegador conectado, o login público da Família ainda na versão3ad mostrou LCP727ms, TTFB246ms e CLS0, sem throttling e com cache HTTP ignorado. Console sem erro/aviso. A captura foi uma amostra de laboratório; não há dados de campo. A comparação publicada e os fluxos autenticados continuam obrigatórios após a promoção do candidato.
