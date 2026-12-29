# G3 — fonte factual da coorte congelada

Entrega somente da unidade aprovada. Manifesto: `.tmp/g3-ranking-cohort-facts-manifest.json`; cópias integrais em `.tmp/g3-ranking-cohort-facts-frozen/`. Quatorze arquivos integrais e dois hunks compartilhados (dois exports Core; uma entrada503 Auth). Não aplicar o arquivo compartilhado inteiro por cima do WIP de outras frentes.

## Comportamento

`readSubjectFinancialFactsOn` extrai literalmente a observação já usada pelo Pensa. O wrapper Pensa delega a essa função; schemas V1 de origem/resultado são aliases da mesma projeção neutra. Pedido, canonicalização, hash, enumerações e decisões Pensa não mudaram. As falhas internas neutras continuam traduzidas ao erro próprio de cada finalidade.

Novo propósito `ranking_cohort_facts_v1`, POST `/auth/internal/ranking-cohort-facts`: token configurado + consumer Members exato, sem bearer mesmo vazio, x-auth-*, query ou barra alternativa. No-store é aplicado antes do parse somente ao path privado; rota pública alheia conserva cache. Sem composição/env ainda.

Alvos são identidade discriminada e geração UTC6, únicos e crescentes pela chave `kind:id` normalizada, de1 a50. O limite é por requisição, não inventário de ranking. Resposta estrita com eco integral, registro para cada alvo na mesma ordem, correlação P/A/geração, hash e prazo original. Um alvo ausente/divergente não é omitido: recebe not_current. Lifecycle terminal continua explicitamente observado (adult.active=false ou profile.status/admissionState); não é nova autorização, licença ou membro. Origem known/null permanece distinta de unqualified; a função não fabrica C a partir de A/B nem exige login de C histórico familiar.

Uma RR readonly por batch. Budget único capturado antes da transação, limitado pela janela pedida≤2s; guardas antes de cada SQL de fatos, após configuração de timeout, por alvo e depois da transação. Sem rebase por item nem HTTP sob lock. Timeout/falha invalida a resposta inteira, sem resultados parciais ou cause SQL.

## Provas dirigidas

- Core+regressão de contrato Pensa:9 testes/40 verificações,0 falhas.
- Auth serviço/HTTP:4/41,0 falhas; porta explicitamente dublada, sem alegação de stack real.
- Auth SQL novo:7/29,0 falhas; PostgreSQL GUID local criado/migrado/removido. A/P/B/C distintos, A/C removidos, namespaces coincidentes, geração/origem, null/unqualified, terminal, batch50, prazo acumulado e lock em alvo posterior.
- Regressão SQL/HTTP Pensa:6/38,0 falhas em outro GUID/processo serial.
- Biome13 arquivos TS: limpo. Não executados tsc/build/browser/global/remoto.

A prova RR usa AccessExclusive real em profiles, com espera observada em pg_stat_activity: após a primeira leitura adulta, C muda numa transação externa enquanto a leitura infantil espera. O batch conserva C anterior e uma nova chamada vê o novo C. A prova de timeout mantém o lock no alvo posterior: não devolve a observação adulta já lida, nem query/params/cause.

Comandos/logs exatos estão no manifesto. SQL usou FAMILY_IDENTITY_TEST_DATABASE_URL local15480 + FAMILY_IDENTITY_TEST_REQUIRED=1; os dois arquivos criam seus próprios bancos GUID e os apagam no afterAll. Nenhum processo SQL permanece. Não houve RED fabricado/removendo módulo novo nem alegação de execução anterior à implementação.

## Publicação conjunta e próximo checkpoint

Publicar juntos helper neutro+wrapper Pensa, leaf neutro+aliases Pensa e exports respectivos: separá-los quebra imports. O leaf de ranking, serviço/repo/rota, seu export e código503 formam a outra parte aditiva. Nenhum destes arquivos ativa ranking ou rota no composition-root.

Root deve revisar o conjunto e incluir a nova SQL dirigida nos gates canônicos quando integrar o produtor/consumidor. Cliente futuro precisa rejeitar redirects, no-store, conferir eco/hash/tuplas e minorar todas as janelas originais; ainda não existe nesta unidade. Próximo checkpoint implementará captura completa da coorte Members, batches, revalidação local/geração e consumidores únicos de ranking/liga/perfil público/Admin. As decisões V1 enumeradas no levantamento continuam obrigatórias, inclusive XP>0 no ranking versus membership de liga com zero factual e opt-out sem reescrever semana encerrada. Esta fonte não muda a sombra P1-03 nem fecha G3/P1-02.
