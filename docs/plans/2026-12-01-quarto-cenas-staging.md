# Quarto, limpeza de cenas e paridade de código — 01/12/2026

Escopo autorizado pela usuária nesta sessão: concluir a limpeza de cenas; revisar as frentes do quarto/troféus e artes-3d; completar os assets privados no R2; integrar o código à staging local/remota sem perder Famílias/Escolas; publicar os ajustes do quarto em produção. O deploy de produção pode anteceder o de staging; seu código não pode faltar na branch staging.

## Regras

- Nenhum build, teste, instalação, geração Blender/GLB ou render pesado local. Workflows do GitHub para tudo isso.
- Nenhuma importação/publicação de cursos, mudança de certificados ou progressos dos ambientes para fazer a limpeza. A fala da usuária sobre staging foi esclarecida como paridade de código.
- Preservar campanhas, CT03, certificados, distribuição Python e Jornada4. Arquipélago V2/mundo completo permanece na fase final; este escopo é o quarto/editor existente e seus modelos.
- Preservar as alterações locais de certificados e outra frente. Não usar reset/stash/rebase forçado na branch compartilhada.

## Quarto e assets — prioridade de produção

- [x] Fontes localizadas: sistema-zero claude/morada-trofeus2ef1fcd8857938b4a82e75e32626a77a91fc72fb; artes-3d claude/vitrine-trofeus-vazia3b870ed773f71399ddcf5796cb588453f18a47bb. O commit2ef está fora da staging deliberadamente até o envio ao R2.
- [x] Catálogo:3.106peças/6.693arquivos,10chaves novas (9GLB+1miniatura). Oito troféus em metade da escala e vitrine vazia; outras cinco peças têm apenas pontos de apoio alterados, a revisar.
- [x] Workflow remoto46705622416: gerar com Bun1.3.11 nas fontes exatas; exigir catálogo byte a byte idêntico antes de qualquer pedido R2. Se houver diferença, parar o envio e comunicar o delta à usuária, conforme instrução recebida da frente.
- [x] Completar/verificar os dois buckets privados testes-privado e comunidade-sistema-zero-privado. Chaves morada por hash; PUT condicional sem sobrescrever. Verificar disponibilidade de todos e SHA-256 por GET dos novos/enviados.
- [x] Recibo guardado e usuária avisada: catálogo SHA-256 ce7fa06ccdd919addd692a1b288fb654504251c5782f7a9b51e6a3f873c0c63d idêntico; 6.693 arquivos conferidos por bucket, 10 enviados a cada um e novos hashes confirmados por GET. Integração2ef à staging agora está liberada pela prova dos assets.
- [ ] Revisar código de editor/Core/cliente Arquipélago em staging e2ef, fazer os ajustes concretos encontrados, qualificar no GitHub e promover a candidata restrita sobre main. O código final precisa estar na branch staging antes da promoção.
- [x] Arte integrada à main de artes-3d pelo PR1, merge3f9f28ce47ad8220c1f233e22b8c01e6605fac54; referência histórica3b870 preservada.
- [x] Removidos chave de deploy somente leitura, dois secrets temporários e cópia privada local após o envio. Lifecycle em .cache/morada-trofeus-20261201/credential-lifecycle.json. Nunca registrar valores.

## Limpeza de cenas — continua ativa

Plano específico:2026-12-01-limpeza-de-cenas.md. Fontes:84manifestos atuais;8cenas novas Meu Jeito e24previsões preservadas. Consultas readonly nos dois bancos classificaram29cenas de atividade+3de quiz sem referências, preservando copy-vs-original e lives por uso real na staging. Foram consultados blocos/arquivados, rascunhos/undo, respostas/resultados e snapshots de publicação; nenhuma identidade de aluno lida.

Workspace editorial sincronizado em102arquivos, preservando hashes de3alterações locais e removendo um projeto antigo limpo, recuperável no Git. O checkout de trabalho isolado é C:/Users/tocha/projects/sistema-zero-cenas-limpeza, branch cleanup/cenas-sem-manifesto-20261201 sobre maind31741126. Seus84manifestos foram integrados e os29IDs foram retirados da lista inicial; a retirada das implementações e sua qualificação ainda estão em andamento. Sem push/PR/deploy dessa candidata parcial.

## Paridade de staging

A sincronização automática main→staging não concluiu. A prévia de merge das fontes d31741126/984273ef detectou135arquivos com conflito; não houve merge/reset do checkout compartilhado. O trabalho CT03 completo em produção ainda tem arquivos ausentes na staging; certificados já possuem implementações equivalentes na linhagem da staging, com workload em0184 em vez de0177. Históricos de migrations precisam ser reconciliados preservando a geração oficial, sem copiar os dois increments equivalentes. PR308 preserva duas variáveis privadas CT03 e permanece aberto.

A staging continua sendo alterada pela outra frente (c7aa5a672 na última leitura); atualizar a base antes de resolver conflitos, manter suas funcionalidades e validar remotamente. Não marcar a paridade como concluída por equivalência presumida ou merge ours.

## Review do quarto e qualificação em andamento

A consulta readonly encontrou 10 casas/218 instâncias em produção e quatro tipos de troféu com cópias já guardadas. A regra recebida deduplicava ao ler; a candidata agora conserva as instâncias existentes e compara a escrita com as identidades da revisão persistida para recusar novas cópias. Testes de leitura/salvar/reabrir, retirada, rejeição de cópias novas e conflito de revisão estão sendo qualificados exclusivamente no GitHub, workflow46707976814. Nenhum deploy desta candidata foi iniciado.

O primeiro envio46704473726 passou o catálogo, mas falhou no primeiro HEAD com credencial local antiga; nenhum catálogo foi antecipado. O envio concluído usou a configuração ativa do Admin, sem registrar seus valores, e os acessos temporários foram revogados.

### Revisão da candidata de produção

PR [310](https://github.com/informach/sistema-zero/pull/310), base de produção `d31741126`; PR [311](https://github.com/informach/sistema-zero/pull/311) concilia essa base e o quarto com a staging `70098ff7b`, preservando Famílias/Escolas e a linhagem de migrations. Nenhum deploy do quarto iniciado.

Além da preservação dos troféus existentes, a revisão corrigiu: arraste no referencial da instância, liberação da câmera com dois toques, atributos atuais ao mover peças, cancelamento ao escolher outra peça/área, limite da parede real, altura de peças apoiadas, escolha de troféus antigos no quarto atual e colocação de vitrine com troféu em um único passo de desfazer. O troféu pendente pertence à sessão de colocação e é descartado ao trocar de peça.

Provas remotas:

- [46715566766](https://github.com/informach/sistema-zero/actions/runs/46715566766): testes novos reproduzem três regressões nas APIs anteriores; os 172 testes anteriores passam.
- [46720707470](https://github.com/informach/sistema-zero/actions/runs/46720707470): quatro cenários falham na versão anterior e passam após as correções. Chromium real, 120 arquivos privados lidos e verificados, nenhuma falha de asset e nenhuma escrita no R2. Inclui desfazer vitrine+troféu e cancelar o troféu pendente.
- [46720918526](https://github.com/informach/sistema-zero/actions/runs/46720918526): 178 testes dirigidos, tipos dos seis consumidores e build independente aprovados. O runner usa 8 GiB de heap, após esgotamento do limite padrão de 4 GiB na rodada anterior. Nenhum compilador local.
- [46720696033](https://github.com/informach/sistema-zero/actions/runs/46720696033): tipos de Core/Members e 3.050 testes do Members passam; 1.225 casos de banco opt-in pulados não contam como prova SQL. Ajustes dos testes de autoria preservam os IDs antigos de Meu Jeito. Formatação corrigida e conferência final em andamento.

As credenciais temporárias de QA foram revogadas após os testes de navegador. A publicação continua condicionada ao CI integral da candidata final, paridade de código na staging, controlador canônico e conferência das casas persistidas depois do Members, antes da liberação dos clientes.

Fechamento dos eventos de ponteiro: [46725290978](https://github.com/informach/sistema-zero/actions/runs/46725290978) reproduziu um arraste indevido após retirar a peça durante a pressão; com a limpeza compartilhada dos eventos, os cinco cenários de navegador passam. O zoom precisa mudar efetivamente para aprovar a recuperação da câmera. As 120 leituras privadas continuam sem falhas e sem escritas. [46725302193](https://github.com/informach/sistema-zero/actions/runs/46725302193) aprovou os tipos do renderizador e Kids; [46726157899](https://github.com/informach/sistema-zero/actions/runs/46726157899) aprovou 583 testes, incluindo todos os contratos dos controladores e a conferência dos limites do novo grupo de tipos. Os limites anteriores dos demais jobs foram preservados.

O merge de staging `7ab6ab28d` foi incorporado à conciliação em `f2639feb6`, com árvore idêntica à já verificada `dcde730de`. O catálogo continua byte a byte igual ao enviado ao R2. A nova rodada integral deve usar o fechamento dos eventos de ponteiro, e não a candidata anterior.

O CI da fonte `50127df56` encerrou o terceiro lote Chromium no limite global de 30 minutos: preparo de aproximadamente nove minutos, 136 dos 166 testes aprovados e nenhuma asserção falhada até a interrupção. A rodada anterior do mesmo lote levou 24min57s. O orçamento do job passa a 40 minutos; prazos dos testes, três lotes, cobertura e gates permanecem os mesmos. Os 403 contratos de CI/CD passaram no workflow46740779899. A hidratação foi dividida por cena, preservando 41.888 asserções e cinco segundos por caso (86 testes aprovados no workflow46733818825). Nova fonte exige CI integral antes de promover; nenhuma publicação do quarto iniciada.
