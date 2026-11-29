# LG06 — aceite do Molda Cenários e Python

Estado: **concluído em produção em 29/11/2026**. Código `7fe1073a8`, Cenários/Regiões abertos aos alunos elegíveis, autoria do Arquipélago só equipe, uma release Python ativa. Aceites públicos aprovados, conta/reabertura/retrato e limpeza de QA confirmados. Builds, geração, typecheck, suítes e execução pesada exclusivamente no GitHub; localmente apenas edição/Git, consultas leves, transferência de artefatos e aceite leve publicado.

## Regra de acesso

Cenários aberto a quem já tem acesso ao Molda, com produto e faixas da Jornada conferidos pelo servidor. Sem piloto por lista. Acervo, espaço e campos de autoria/publicação do Arquipélago Vagalume exclusivos da equipe. Acesso ao Molda não concede produtos ou cursos Python. Regiões faz parte desta entrega; prévia isolada e Arquipélago V2 continuam em LG07/LG10.

## Fonte e preservação

- Candidata: `8735519b4c1469d22d6b4be393ce72f2488821a9`. [CI 13/13, tentativa 1](https://github.com/informach/sistema-zero/actions/runs/46203330050); [plano Railway aprovado](https://github.com/informach/sistema-zero/actions/runs/46203330053).
- [PR 302](https://github.com/informach/sistema-zero/pull/302), main `7fe1073a8f918782aa55369b885a5bfe5d4441fe`; árvore idêntica à candidata.
- Campanhas de `5400ea1d105390390a376444c2aecf9adc7ffa99`: 121/121 arquivos idênticos. Funnel e Referrals fora da onda LG06 de produção.
- Staging qualificada `e11323a5c`, [CI e onda de 16 serviços aprovados](https://github.com/informach/sistema-zero/actions/runs/46220919006), preservando famílias/Instituições até o lote 11. Lote 12 `e76051e37` preservado no repositório, com CI próprio; nenhuma substituição pela fonte antiga. Instituições independente preservada fora do CSV.
- [Preparação de código de produção](https://github.com/informach/sistema-zero/actions/runs/46213194827) aprovada: sete fontes exatas, saudáveis, predecessores retirados e Jornada v4 preservada, com modo desligado/regiões false e seletores anteriores. Antecipação somente das imagens já qualificadas; abertura funcional exige aceite da staging.

## Provas funcionais

| Percurso | Evidência |
| --- | --- |
| Produto/Jornada, propriedade, conta alheia, suporte e restrição do Arquipélago | [46195427017](https://github.com/informach/sistema-zero/actions/runs/46195427017), job scenarios aprovado |
| Compilador/importador reais, dados autorais e preservação de projeto/transporte/exports | Mesmo job scenarios |
| Cena completa JS Three, textura PNG real, objetos, relevo, água, caminhos, colisões, propriedades e regiões | [46202254178](https://github.com/informach/sistema-zero/actions/runs/46202254178), navegador real; três ciclos com descarte |
| Mesmo pacote no Python Raylib 3D Classic/Pro, módulo próprio preservado e regiões | Mesmo workflow; dois projetos do importador real na distribuição Linux exata |
| Pinta 2D/Phaser e publicação JS | [46197154019](https://github.com/informach/sistema-zero/actions/runs/46197154019), 32/32 |
| Python Pygame-ce, PGZero e Pinta regional | 46195427017, jobs correspondentes aprovados |
| Python Raylib 2D/3D e contraprovas de posição, forma, cor e dimensões | [46197517518](https://github.com/informach/sistema-zero/actions/runs/46197517518), 28/28, zero skip/flaky |
| 95 recibos visuais, cobertura dos blocos e metadados/export dos kits | Gallery 46195427017; [46203592670](https://github.com/informach/sistema-zero/actions/runs/46203592670) aprovou o passo oficial completo |
| Memória de mundos esparsos Pinta | [46201859064](https://github.com/informach/sistema-zero/actions/runs/46201859064), quatro repetições e suíte 3.024 aprovados/18 skip; mesmos tetos de 8 MiB/2 MiB, alocação de 12 MiB detectada |
| Fixture Kids de avisos de moderação, sem alterar produto | [46211350653](https://github.com/informach/sistema-zero/actions/runs/46211350653), erro original reproduzido; boundary 8/8 e Kids 1.792/1.792 |
| Planos/operações de aceite sem execução remota | [46206376237](https://github.com/informach/sistema-zero/actions/runs/46206376237), Node 24.22.0, preflight canônico nos dois ambientes |

Nenhum PNG/áudio de referência foi reescrito. O comparador Raylib segue a política nativa preexistente (canal 48 e até 0,5%); contraprovas confirmaram recusa das alterações visuais. A prova JS não promete equivalência de shaders entre engines ou desempenho de mundos de 2 km em aparelhos não medidos.

## Distribuição e ativação

Distribuição Linux `6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31`, release `2026-11-28-cenarios-1`, manifesto `cd2b449386dfcc7975b29faac0a378f8ce8c4daf222ce02e6de334e721a4a07e`. Uma release ativa para novas criações em cada ambiente; anteriores somente para compatibilidade de projetos existentes.

[Upload 46200084480](https://github.com/informach/sistema-zero/actions/runs/46200084480) aprovado: 129 arquivos + marcador + catálogo, 131 objetos por ambiente, 26.482.116 bytes por distribuição, hashes/tamanhos nativos conferidos. Nenhuma ativação implícita no upload. Credencial temporária removida e ausência conferida.

| Ambiente | Política Members aplicada | Catálogo Worker aplicado | Situação |
| --- | --- | --- | --- |
| Staging | `293ffdef232ef5f3239d5ccf1ec918e79c386cd42ffbf181651d034ffc6e14ec` | `791b5c533b7722660ef08566beb1966050fe31ed2270f258b5bdf25701738463` | Ativada e aprovada em 46228282769 |
| Produção | `1d2224e29fd44e80811c276ba597807017b43b3541d8763a74808719e839c38d` | `c961f52cc4f1930156871b9f52506f18f297af2360c5e698ae09159e9f97d1f5` | Ativada e aprovada em 46230138854; conta/reabertura/retrato e limpeza concluídos |

## Aceite publicado e limpeza

- Staging: [46228282769](https://github.com/informach/sistema-zero/actions/runs/46228282769) aprovado. Uma release Python ativa; cena própria anterior à onda reaberta sem armazenamento local, documento/revisão idênticos, conteúdo anterior preservado.
- Produção: [46230138854](https://github.com/informach/sistema-zero/actions/runs/46230138854) aprovado, operador `2e925aa0e`, código `7fe1073a8`. Entrega de 129 arquivos/16 representações gzip, metadados e CSP aprovados; inspeção, recusa de sintaxe e Turtle/entrada/PNG aprovados. Limpeza lógica confirmada, zero falhas e nenhum resultado remoto desconhecido.
- Conta de produção: criar, editar, salvar revisão 1 e reabrir sem dados locais aprovados; retrato 640×464 guardado e carregado. CORS UGC corrigido para o cabeçalho condicional if-none-match, preservando todas as regras anteriores; preflight adulto/infantil 204, origem alheia 403.
- Cena e mundo próprios dos dois ambientes removidos após backup, retornando 404; staging preserva o conteúdo anterior e produção retorna à lista inicialmente vazia. IDs/backups e recibos privados em `.cache/lg06/private-acceptance/`. Blobs sem referências seguem a política de coleta; não foi alegada remoção física imediata.
- Sete serviços LG06 saudáveis na fonte aprovada, predecessores retirados; nove serviços conferidos incluindo Funnel/Referrals, cujos deployments comerciais não mudaram. Nenhum post, recado, curso ou progresso alterado.

O recibo público qualifica a API e sua limpeza lógica. Autoria, importação, uso 3D e exportação têm as provas funcionais acima; o aceite de conta publicado foi leve. Não atribuir a esse recibo prova de cancelamento remoto, remoção física, desempenho de mundos de 2 km ou estreia do jogo. Prévia isolada segue em LG07, aparelhos reais em LG09 e Arquipélago V2 em LG10. A promoção Python prevista em LG08 foi concluída junto com LG06.

## Histórico da execução

**2026-11-29 03:06 UTC — tipos bloquearam a staging:** `46213048402` terminou em 12/13, sem job de deploy. Todas as suítes passaram; o typecheck encontrou incompatibilidades das entregas integradas de habilidades, moderação, uso de tempo e Instituições. Correção isolada: enum de habilidades a partir da lista canônica (sem inferir `never[]`), fixture de moderação derivado da porta real, tuplas/índices/headers tipados, linhas SQL comparadas como valores, quiz completo tipado pelo esquema e validação real do quiz importado. O caso intencionalmente inválido de habilidades continua negativo e explícito. Nenhuma regra de acesso, asserção ou deadline removida. Conferir tipos dos seis pacotes afetados, HTTP/fixtures e SQL descartável no GitHub antes da próxima rodada oficial. Produção continua saudável, com catálogo anterior e Cenários fechado.


**2026-11-29 03:14 UTC — correções de tipos aprovadas:** workflow `46218849492`, fonte da prova `9a0109f62`, correção `ec352fada`. Tipos dos seis pacotes aprovados; 177 testes aprovados, zero falhas, incluindo HTTP e PostgreSQL real de Members (107) e Instituições (11). Biome conferiu os nove arquivos sem modificações; seus SHA-256 são idênticos aos efetivamente executados no runner. Retomar o CI oficial dos 16 serviços com esses contratos corrigidos. Nenhuma implantação ou ativação feita pela prova.


**2026-11-29 03:20 UTC — lote 11 preservado e CI retomado:** antes do push, a staging avançou para `1866412f1` (correções de tipos da outra frente + Admin/convites/pessoas das Instituições). A integração `b406ac8eb` preserva essa linhagem e LG06. Os cinco conflitos eram representações de tipos/fixtures: mantido o contrato da porta de moderação e os guards explícitos, e preservado o fixture SQL parcial intencional da outra frente. Workflow oficial `46219754419`, CSV 16 e Instituições independente excluída. A rodada ancestral `46218602525` foi encerrada só após comprovar ancestralidade, ausência de job de deploy e substituta explícita pendente. A prova ampliada `46219867068`, fonte `31e5954da`, confere nove pacotes, testes novos e SQL sobre a integração atual, em paralelo com o CI. Aceite público preparado `67cacb29b`, ainda sem push, agora fixado em `b406ac8eb`. Produção permanece no código saudável `7fe1073a8`, Python anterior e Cenários fechado.


**2026-11-29 03:35 UTC — falhas novas do lote 11 antecipadas e corrigidas:** `46219867068` aprovou sete dos nove pacotes, mas encontrou o contrato de ref do Input no Admin e cinco incompatibilidades dos fixtures de convites. Fonte `e11323a5c` corrige o tipo compartilhado para as props nativas do React 19 (o componente já encaminha as props ao input), exige vínculo existente nos fixtures e tipa os contextos HTTP de recusa. Nenhuma asserção/limiar removido. CI oficial `46220919006`; a ancestral `46219754419` foi encerrada sem job de deploy após a substituta explícita ficar pendente. Prova ampliada `46220970963`, fonte `6be91d13f`, inclui dez pacotes, testes novos e SQL. Instituições observada em implantação independente da mesma fonte `e11323a5c`, preservada fora do CSV. Aceite preparado, ainda sem push, também fixado nessa fonte. Produção continua saudável e funcionalmente fechada para LG06.


**2026-11-29 03:45 UTC — integração completa aprovada antecipadamente:** `46220970963`, fonte `6be91d13f`, aprovou tipos dos dez pacotes, 455 testes, zero falhas, incluindo HTTP, interfaces, UI e SQL real de Members (107) e Instituições (15). Biome conferiu 12 arquivos sem modificá-los; SHA-256 dos 12 idênticos à fonte oficial `e11323a5c`. A árvore da prova só acrescenta seu próprio workflow de diagnóstico à árvore oficial. A rodada oficial `46220919006` continua na mesma fonte; nenhum novo ajuste ou reinício necessário. Produção ainda com catálogo anterior e Cenários fechado.


**Compatibilidade conferida na autoridade existente:** `createStudioAuthoringPolicy.assert` exige release ativa para publicar novas opções de autoria. Para um projeto com identidade imutável já existente, `createStudioProjectPolicy.resolve` conserva sua release e `resolveStudioProjectCapabilities` bloqueia execução por revogação, não por retirada. O Worker também aceita artefatos das releases `active`/`retired`. Assim, há uma opção nova ativa de autoria sem retirar edição, salvamento e execução dos projetos anteriores; identidades e manifestos históricos não são reescritos. A conferência publicada do catálogo ainda aguarda a ativação.


**2026-11-29 04:41 UTC — CI oficial aprovado em 13/13:** `46220919006`, tentativa 1, fonte `e11323a5c`, concluiu todas as suítes e o typecheck global. A etapa `deploy-staging` começou na mesma rodada, com CSV dos 16 serviços e Instituições independente preservada. Não antecipar os seletores Worker/Members: aguardar fonte, saúde e retirada dos predecessores na onda. Produção já tem código saudável `7fe1073a8`; Python novo/Cenários continuam sem ativação.


**2026-11-29 05:16 UTC — staging ativada; aceite publicado em andamento:** CI/onda `46220919006` aprovado, 16 serviços na fonte `e11323a5c`, predecessores retirados. Worker `4ca855ce-1b05-4ba4-a8c0-3a2463933780` preserva configuração/pools/imagem e troca somente os seletores. Members `348a90c9-f175-4d59-ba6b-97d0aa001617`, mesma fonte, carrega política `293ffdef…`, seis hosts, modo aberto/regiões true. A API confirma uma única release Python ativa (`2026-11-28-cenarios-1`); anteriores retiradas da autoria e mantidas para projetos existentes. Cena própria reaberta sem armazenamento local após a onda, revisão/documento idênticos ao backup. Cena e mundo próprios removidos, ambos 404, conteúdo anterior preservado. Aceite canônico no GitHub `46228282769` em andamento; produção continua sem ativação. Nova staging concorrente `e76051e37` observada, preservada; não substituir a fonte implantada nem cancelar seu CI.


**2026-11-29T05:21:05.068Z — aceite de staging aprovado; ativação funcional de produção:** [46228282769](https://github.com/informach/sistema-zero/actions/runs/46228282769), fonte do operador `10307393e`, aprovou entrega pública por hashes/representações/CSP e os três casos Python, com limpeza lógica confirmada e nenhum resultado remoto desconhecido. Recibos preservados em `.cache/lg06/public-acceptance-staging/`. Worker de produção promovido para `73a68208-68c2-4062-9721-5d95fa688b34`, somente seletores alterados, pools/imagem/cron/subdomínio preservados, 5+5 saudáveis. Configuração Members aplicada: política `1d2224e2…`, três hosts, modo aberto/regiões true, sem lista. Reinício da mesma fonte `7fe1073a8` em `1c0583b1-3952-48d1-9d97-2c995e856475` ainda em andamento; aceite final e limpeza de produção pendentes.


**2026-11-29 05:29 UTC — aceite de conta de produção e CORS corrigido:** fonte Members `7fe1073a8`, deployment `1c0583b1-3952-48d1-9d97-2c995e856475` saudável e predecessor `92def714…` REMOVED. API de acesso retorna aberto/regiões true; catálogo publicado tem exatamente uma release Python ativa `2026-11-28-cenarios-1`, anteriores retired para compatibilidade. Mundo/cena próprios criados pela interface, editados, salvos na revisão 1 e reabertos em contexto sem armazenamento local: documento/revisão idênticos ao backup.

O aceite identificou CORS ausente para o cabeçalho `if-none-match` no bucket UGC de produção, já corrigido em staging pelo procedimento existente `packages/member-shell/qa/cenarios-cors-staging.mjs`. Reprodução mínima: preflight somente content-type 204, com if-none-match 403 nos apps adulto/infantil. Aplicado exclusivamente esse cabeçalho à regra production, preservando as quatro origens, métodos, regra do Admin e bucket privado. Readback exato aprovado; preflights adulto/infantil passaram a 204; origem alheia continua 403. Retrato autoral passou a salvar e carregar na galeria (640×464), inclusive no contexto sem armazenamento local. Nenhuma mudança de código/rebuild necessária. Provas leves de configuração e interface, sem suíte pesada local. [Contrato CORS R2](https://developers.cloudflare.com/r2/buckets/cors/).

Cena e mundo de QA próprios removidos após backup, ambos 404; conta voltou ao estado inicial sem mundos. Limpeza lógica confirmada; não alegar remoção física imediata dos blobs sujeitos à política de coleta. Aceite público GitHub de produção `46228967184` ainda em execução. Nenhum post, recado, curso ou progresso alterado.


**2026-11-29 05:35 UTC — encerramento do operador de QA:** a primeira prova pública de produção `46228967184` aprovou entrega, todos os três oráculos, recusa de anônimo/release alheia, callbacks, captura PNG e todas as confirmações de limpeza. O resultado global FAILED é preservado: a limpeza final terminou após 240 s de trabalho (dentro do teto total de 300 s), e o checkpoint seguinte usou o prazo de trabalho já vencido. Nenhum resultado remoto desconhecido; prévia 404 e inputs 410 confirmados. Correção restrita ao operador QA: separar a última retirada no orçamento independente de 60 s de limpeza, sem alterar 240/60/300 s ou prazo das requisições; impedir novo trabalho após o prazo. Reprodução vermelha, teste completo e contraprovas de vencimento antes da captura/prazo total preparados na fonte `1ec4b77e0`, exclusivamente no GitHub. Não refazer deploy de produto para corrigir o operador, nem repetir execução sem limpar/conferir a anterior. LG06 aguarda a prova corrigida.


**2026-11-29 05:40 UTC — operador corrigido aprovado:** [46229992619](https://github.com/informach/sistema-zero/actions/runs/46229992619), fonte `33e942479`, reproduziu a falha original no checkpoint final (0/1) e aprovou os 29 testes com a correção (zero falhas, 964 asserções), também após formatação. Contraprovas recusam trabalho vencido antes da captura e prazo total vencido na limpeza. Os limites 240/60/300 s e os oráculos não mudaram. Arquivos conferidos pelos SHA-256 exatos. A fonte final do operador `2e925aa0e` iniciou o novo aceite público `46230138854`; a rodada anterior foi mantida como falha e não tinha recursos remotos pendentes.


**2026-11-29T05:48:10.146Z — LG06 concluído em produção; LG08 incorporada:** código `7fe1073a8f918782aa55369b885a5bfe5d4441fe`, Members `1c0583b1-3952-48d1-9d97-2c995e856475`, Worker `73a68208-68c2-4062-9721-5d95fa688b34`. Cenários aberto para quem já tem Molda, Regiões true, sem lista; autoria do Arquipélago Vagalume exclusiva da equipe, preservando produto/Jornada/perfis. Uma release Python ativa para novas criações, `2026-11-28-cenarios-1`; projetos existentes conservam seus manifestos e leitores compatíveis.

O [aceite público de produção](https://github.com/informach/sistema-zero/actions/runs/46230138854) passou na tentativa 1, fonte do operador `2e925aa0e`: 129 arquivos, 16 representações gzip, três oráculos Python, PNG/callbacks e limpeza lógica confirmados; zero falhas ou resultados remotos desconhecidos. A prova de regressão dessa mesma fonte [46230138824](https://github.com/informach/sistema-zero/actions/runs/46230138824) também passou. A falha anterior e sua reprodução permanecem registradas; nenhum prazo/oráculo foi relaxado. Os percursos completos JavaScript/Python, importação/execução/exportação e restrições foram qualificados nos workflows funcionais; o aceite de conta publicado confirmou criação, edição, salvamento, retrato e reabertura sem dados locais.

Conferência final: sete serviços LG06 na fonte exata e saudáveis, nove serviços conferidos incluindo as campanhas; predecessores retirados. Funnel e Referrals mantêm seus deployments da fonte comercial `5400ea1d1`, e os 121 arquivos comerciais permanecem preservados. Worker conserva configuração, imagem, pools, cron e subdomínio; Members usa política `1d2224e2…` e três hosts. CORS UGC corrigido apenas para if-none-match, origens/métodos/regra do Admin preservados; adulto/infantil 204 e origem alheia 403. QA próprio dos dois ambientes limpo logicamente após backup, conteúdo anterior preservado. Nenhum post, recado, curso ou progresso alterado; nenhuma execução pesada local.

A promoção Python definida na LG08 foi integralmente atendida pela LG06 e não exige outra promoção ou segunda opção de autoria. Próxima etapa: LG07, prévia isolada. LG03 segue parcial conforme a última leitura registrada; LG09 depende dos aparelhos reais e LG10 continua a estreia própria do Arquipélago V2.
