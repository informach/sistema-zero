---
provider: manual
pr:
round: 18
created_at: 2026-12-11T06:28:14Z
---

## Summary
- Total: 1
- Resolved: 1
- Unresolved: 0

## Escopo e deduplicação

Revisão dirigida de integração do lote9: boot do Gateway após a mudança de cwd introduzida pela inicialização direta e correção publicada PR349/fba21ff898, merge eb1a1ed6a664a8305927136c0293db9033f7f898. Rodadas001–017 deduplicadas; não repetem este problema. Na abertura, o total consolidado passou a 27 achados em 18 rodadas, dos quais 26 resolvidos e um high pendente; o fechamento abaixo resolve esse último achado. A revisão não edita fontes, configuração remota ou outros trabalhos em andamento.

O revisor leu o diff publicado, env.ts e o carregador, os trechos pertinentes dos testes existentes/novos, o entrypoint e Dockerfile. A configuração real tem 1048 rotas na fixture isolada usada pelo probe. O caminho padrão corrigido parte de import.meta.url; paths absolutos continuam absolutos pelo loader, overrides relativos continuam relativos ao cwd e JSON inline conserva precedência. O arquivo é copiado por COPY . . e o WORKDIR é /app. Nenhuma alteração de rota/autorização foi introduzida pelo fix.

## Evidência e limites

A frente principal informou a falha real de startup em a0ae3d9e-2f4a-4815-80d3-1d36e8ab7da8, logs RailQL de 06:17:23–28 UTC, sem GATEWAY_CONFIG_PATH remoto. O revisor não acessou o remoto nesta rodada. Confirmou independentemente o mecanismo com dois subprocessos sem arquivos .env, usando somente variáveis sintéticas: default relativo anterior na raiz falha exit1/Cannot find module; default corrigido carrega a configuração real, exit0 e 1048 rotas. Esse probe invoca o carregador de configuração e não o servidor completo, banco ou rede de produção.

Execução independente: bun --no-env-file test ./tests/unit/env.test.ts ./tests/unit/config.test.ts no pacote api-gateway, 91 pass/0 fail/512 asserts, incluindo configuração real, subprocesso rootCWD e override explícito. git diff --check do commit publicado saiu0. Lint completo, build pesado, navegador e deploy não foram executados pelo revisor; o defeito não é uma regra de formatação.

O check operacional anterior dos 11 comandos continuou correto quanto a manifest/Dockerfile, campos alterados e ausência de novo deployment naquela conciliação. Os 15 testes de lançamento/sinal sintéticos não exercitavam o bootstrap real do aplicativo; esta rodada registra o erro adicional observado quando o pipeline tentou implantá-lo. O serviço Gateway anterior permaneceu disponível segundo a evidência operacional informada. O CI48720507448 passou os testes e falhou na implantação; isso não é qualificação bem-sucedida do serviço. O novo canônico48727966780@eb1 ainda está em execução na informação recebida, sem declaração de CI verde ou boot resolvido.

## Exploração dos demais serviços

O explorador obrigatório existente explore_cohort concluiu a triagem, somente leitura, dos outros dez serviços que passaram ao lançamento direto: Auth, Catalog, Fiscal, Helpdesk, Marketing, Messaging, Payments, Referrals, AI e Institutions. Nenhum outro defeito de cwd foi confirmado. Fiscal resolve fontes DANFSe por import.meta.url; Messaging resolve logos por import.meta.dir e os Dockerfiles copiam os assets. O arquivo de backup editorial de Marketing é consumido por scripts separados, não pelo bootstrap do serviço. Nos demais serviços e no Core, a busca não encontrou leitura relativa de arquivo no bootstrap equivalente à falha do Gateway.

Limite concreto: os carregadores de certificado Fiscal e Payments aceitam PATH relativo explicitamente configurado, mas priorizam BASE64. As opções são NFSE_CERT_PFX_PATH/BASE64 e EFI_CERTIFICATE_PATH/BASE64; não foi lida a configuração remota desses serviços nesta revisão e não existe evidência de um PATH relativo ativo. Esse caso não foi aberto como defeito presumido. A conclusão é de triagem estática, sem inicializar os dez serviços ou certificar seu boot real. O revisor reconferiu os pontos de leitura de fontes, logos e certificados indicados pelo explorador.

Conferência operacional posterior informada pela frente principal: get_service_config consultado com ambiente staging explícito retornou, em variableNames das variáveis diretas de cada serviço, NFSE_CERT_PFX_BASE64 presente e NFSE_CERT_PFX_PATH ausente no Fiscal; EFI_CERTIFICATE_BASE64 presente e EFI_CERTIFICATE_PATH ausente no Payments. Não foram consultados valores. Essa observação não confirma conteúdo não vazio, certificado válido, caminho absoluto, resolução de referências ou boot; apenas fecha a hipótese de PATH relativo declarado diretamente por esses nomes no instante da consulta. O revisor não executou consulta remota nem inferiu garantia temporal a partir dessa presença.

A frente principal também repetiu os dois arquivos de teste do Gateway: 91 pass/0 fail/512 asserts, em 4,19 s. A informação operacional mantém a tentativa a0ae3d9e em 8f como FAILED e a anterior3da35792 em 4b66 como SUCCESS; o canônico48727966780@eb1 ainda está em andamento, com sete jobs aprovados na última leitura informada. Isso não encerra a condição de boot saudável abaixo.

## Condição de resolução

O critério é confirmar a nova implantação do Gateway com o SHA corrigido saudável/SUCCESS e o carregamento da configuração no boot. Os testes dirigidos aprovam a correção de fonte; não substituem a prova operacional posterior. Nenhuma conclusão sobre toda a entrega Kids, todas as rotas reais ou outros serviços é derivada apenas desses testes.

## Fechamento após boot real corrigido

O revisor leu os recibos gateway-startup-regression.json e gateway-corrected-boot.json e fez conferência remota independente, somente leitura, com projeto415d5a1c-5f75-432c-8445-b395d0977ce3, ambiente stagingf634cff6-aafb-4804-8b69-172fad4e946e e serviço2b7748bc-d3e3-4aff-bd94-3f514b53c44f explícitos. describe_service oficial retornou serviço live, startCommand bun packages/api-gateway/src/index.ts, nenhum staged e latest deployment657ff0c7-8f41-42b7-ae9d-f8cac8fa3eb9 SUCCESS. list_deployments oficial confirmou esse ID no SHAeb1a1ed6a664a8305927136c0293db9033f7f898, a tentativa a0ae3d9e FAILED no SHA8f e a anterior3da35792 REMOVED no SHA4b66. Variáveis foram observadas somente por nomes, sem valores.

GET público independente em https://api-gateway-staging-9fa3.up.railway.app/readyz, às07:14:39.197 UTC de11/12/2026, retornou HTTP200. O revisor calculou SHA2565d26f3120ff639819645121ce7e97a69d8e1d1615a081576cfccfe7fbf65268c, igual ao hash do recibo, sem imprimir ou salvar o conteúdo da resposta. A inicialização saudável no comando direto e a prontidão pública satisfazem o critério do defeito de caminho padrão. Não se afirma ausência de todos os erros de aplicação ou validação de todas as rotas a partir desse GET.

Issue001 resolvido: rodada018 com1achado high,1resolvido,0pendentes. O total consolidado agora é27achados/27resolvidos em18rodadas. O canônico48727966780 ainda estava publicando os demais serviços na informação recebida; este fechamento não declara o pipeline completo verde, todos os sete serviços publicados ou o lote9 concluído. A falha histórica permanece preservada em seu recibo e não é reinterpretada como implantação bem-sucedida. Apenas estes dois artefatos de revisão foram editados; nenhuma configuração remota, fonte de produto ou deploy foi alterado pelo revisor.
