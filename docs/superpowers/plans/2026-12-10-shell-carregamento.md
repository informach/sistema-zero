# Primeira abertura dos aplicativos: composição do shell

Objetivo autorizado pela revisão integral: reduzir o custo de inicialização sem alterar sessão,
autorização, conteúdo, cache, handlers ou editores. Não se trata de aquecer artificialmente o
healthcheck, retirar verificações ou aumentar timeouts.

## Evidência inicial

Staging3ad, 10/12/2026: o Railway mediu11.005ms no primeiro /login do Escola,10.983ms na
aplicação; depois1.171ms. No Família, /login e API401 gastaram4.715/4.688ms na aplicação,
seguindo para35–51/16ms. Há também DNS local de3.055/3.099ms, separado dessa demora do servidor.

Perfil real, sem cookies, em processo isolado na imagem atual do Escola, sem reiniciar o serviço:
Node22.24.0, startup663ms, três respostas200 em17.541/111/55ms; RSS48.316.416→573.333.504B.
Inspeção de CPU: compilação CommonJS wrapSafe e coleta de lixo dominam; catálogo de blocos Python
do Estúdio aparece no caminho da entrada. O processo descartável encerrou após a prova.
Recibos locais ficam em tmp/revisao-familia-2026-12-10, fora do código publicado.

## Solução

Extrair `createShellContext` com a configuração, cookies, sessão e clientes únicos. O compositor
`composeShell` recebe essa mesma instância e acrescenta mídia e os handlers existentes. O
`createShell` antigo permanece como composição completa sobre as mesmas fábricas, sem algoritmo
alternativo. Nos três aplicativos, leituras importam a entrada de contexto; atalhos de rotas e
consumidores de mídia mantêm o compositor. Nenhum proxy, import dinâmico genérico ou cópia das
funções de autenticação. A configuração de cada app continua definida uma única vez.

Ordem e desempates de autorização preservados: funções e parâmetros são os mesmos; cookies,
single-flight, JWKS, audience e app não mudam. Não há cálculo numérico/RNG afetado. Direitos,
projetos, autoria e dados persistidos não são migrados por esta mudança.

## Verificação

- Prova de grafo sem tree-shaking: entrada completa recusa por mídia; contexto novo não alcança
  handlers, mídia nem Estúdio.1 caso/1 asserção aprovado.
- Contratos reais do shell, JWT/documento e tablet:42 casos/258 asserções aprovados.
- Escola, páginas, leituras, sessão, relatórios e BFF:48 casos/960 asserções aprovados.
- Leitura de autorização familiar:3 casos/9 asserções aprovados.
- Biome nos117 arquivos tocados e diff check limpos antes do commit.
- Pendente: tipos, interfaces e CI completo do SHA acumulado; comparação dos builds reais de
  Escola/Família/Kids no mesmo runner; deploy e conferência posterior em staging.

O workflow diagnóstico temporário compila baseline3ad e candidata sequencialmente no mesmo runner,
com Node22.24.0/Bun1.3.11, três requisições sem login por processo novo e perfil de CPU/memória.
Confere conteúdo principal por SHA256, status e política de cache. Não possui credenciais dos
serviços, não faz deploy, não prova LCP, p95 ou fluxo autenticado. Remover o workflow ao colher os
resultados e manter a ferramenta reutilizável de medição se ela ficar qualificada.

## Comparação completa no GitHub

Workflow48663126829, fd5357d, concluído com sucesso nos três jobs. Mesmo Node22.24.0,
Bun1.3.11 e runner para cada par; baseline3ad e candidata têm builds e processos separados.
Cada linha abaixo é uma primeira abertura e duas leituras aquecidas, sem cookies. Os aplicativos
usaram configuração efêmera de QA, mantendo as validações de produção, e não consultaram o
Gateway/JWKS local. Não foram usadas credenciais de serviços reais.

| App | Baseline, ms | Candidata, ms | RSS baseline → candidata, B | HTML, B |
|---|---|---|---|---|
| Família | 5998 / 28 / 21 | 1665 / 28 / 22 | 715120640 → 308461568 | 25942 |
| Escola | 3028 / 17 / 13 | 698 / 16 / 17 | 902635520 → 235675648 | 13331 |
| Kids | 3833 / 23 / 15 | 1028 / 21 / 18 | 628838400 → 293408768 | 21151 |

Nas18 respostas, status200 e cache privado/no-store. Cada par preservou o mesmo SHA256 do
conteúdo principal e o mesmo número de bytes. É uma amostra controlada de startup, não p95,
LCP ou fluxo autenticado. A prova de grafo protege a causa da redução; os contratos de sessão
protegem as verificações de acesso. Conferência depois do deploy continua obrigatória.

O diagnóstico anterior32fce4 passou apenas no Escola; Família/Kids recusaram no boot por faltar
configuração de QA e não produziram comparação. Corrigido o ambiente do diagnóstico, mantendo
as validações. Workflow temporário removido após a qualificação completa; permanece o comando
reutilizável scripts/qa/next-cold-start.cjs para servidores standalone descartáveis no CI.
