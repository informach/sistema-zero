---
provider: manual
pr:
round: 17
created_at: 2026-12-11T03:22:25Z
---

## Summary
- Total: 1
- Resolved: 1
- Unresolved: 0

## Escopo e evidência

Revisão dirigida de desempenho do Início/Criar publicado, baseada na comparação equivalente48702961457 e no perfil de dependências48704719759. Rodadas001–016 deduplicadas; este achado não repete o custo do schema Zod na entrada do Studio da rodada012. Ele cobre o import do runtime de cenas pelo apoio de voz na página Criar.

O revisor conferiu48linhas/8células com3amostras por versão, medianas e hashSHA256fe62664cda152badfab2c4f915e281a72a22bf3e4f012ec25eb019dbeed29edf do artefato docs/qa/kids-perfis-plataforma-20261210/controlled-ssr-comparison.json. O manifesto preservado .cache/kids-profile-48704719759/candidate-criar-client-manifest.js declara a rota exata e o componente ZappyOuvirButton síncrono; seu chunk3mec-58jii0fp.js mede537169bytes e contém os marcadores de voz e cenas. O grafo fonte passa por LearningOrientation, ZappyOuvirButton/useSceneVoice, learning/scene e voz.ts com SCENE_SPEECH_SLOTS. O explorador obrigatório existente explore_cohort confirmou independentemente o grafo, a avaliação de SCENE_SPEECH_SLOTS, o módulo cliente389614 no manifesto exato e as funções falasDaCena/gardenSpeechSteps/lighthouseKeyNotCase no mesmo chunk de537169bytes, desnecessárias para ouvir a orientação.

Não foram executados build, navegador, perfil ou suíte pesada locais. Lint completo não foi iniciado no escopo somente leitura autorizado; o achado é de grafo/medição e não corresponde a regra de formatação. As melhorias nas quatro células de Início e nas duas células aquecidas de Criar foram mantidas na evidência. O único aborto estacionário da comparação é baseline Faísca /pinta; não foi atribuído à candidata nem usado como este defeito. Nenhuma fonte foi editada.

## Limites e condição de resolução

Três amostras por célula, backend em memória e transporte TLS local que desfaz compressão upstream não constituem p95, significância estatística, latência de backend real ou tamanho comprimido de produção. O perfil confirma conteúdo não necessário no carregamento, mas não atribui integralmente os65–66ms a uma única função. A condição de resolução é preservar o comportamento, retirar a dependência pesada e remedir a candidata corrigida nas mesmas condições. A regra de desempenho de docs/ambientes-e-fluxo.md mantém a qualificação/promoção pendente enquanto a regressão do fluxo afetado não for resolvida.

## Rechecagem da correção de fonte

Delta local da branch fix/kids-platform-voice-entry-20261211 revisto antes do commit. O novo export learning/voice aponta para scene/voice-playback.ts, dependente apenas de audio-url. O bloco puro movido conserva exatamente7807bytes com LF final após normalizar CRLF, SHA256895b025bbf2b40ef6fbd08bcd8b56e9aadf33ab077c9257f38fe3392a98ac730. Probe independente comparou o bloco à fonte anterior, confirmou igualdade do restante de voz.ts desde semPontoFinal e igualdade integral dos dois componentes após substituir somente o caminho do import. Algoritmos, texto, limites, dicionário e gesto síncrono de áudio permanecem. O legado importa os bindings necessários e reexporta o mesmo módulo, sem cópias.

Execução independente no Core: bun test ./tests/voice-playback-entry.test.ts ./src/learning/scene/voz.test.ts ./src/learning/scene/voz-quiz.test.ts,37pass/0fail/80asserts. O novo teste valida identidade dos bindings e orçamento de16KiB para o subpath em bundle de navegador; probe Bun.build independente produziu1286bytes. O teste testa o subpath, não o grafo de entrega do Next nem a latência da página completa. git diff --check dirigido aos sete arquivos passou. Testes de foco/fala adicionais foram informados pela frente principal, sem execução repetida pelo revisor nesta rechecagem. Nenhum build Next, perfil ou navegador local executado. Achado aceito e ainda pending; aguarda manifesto/recursos Next posteriores e benchmark remoto equivalente.

## Fechamento após grafo e remedição remotos

Execução48707867488 concluída, par independente baseline4b66a87166f8e11069a8c949c3b3387612d34de0→candidate0a36c0e933f4bb854d7dcd91711d8cbd6d7143d8. O revisor recalculou e validou48linhas/8células, três amostras por versão/célula, listas de tempos, medianas de tempos/bytes/requests e hashSHA256b1804abb7420179e63fdf9a6d5ddfab05f28346bf28677beb7c6c2f6e8c26367 do raw docs/qa/kids-perfis-plataforma-20261210/controlled-ssr-voice-fixed.json. As oito medianas foram menores: HomeFc2118→2097,Fw1621→1461,Ic617→570,Iw517→515; CriarFc568→523,Fw300→289,Ic539→520,Iw306→298ms. A amostra673ms de Inventor/Criar/quente está retida e impede afirmar melhora de toda amostra. Três medições por célula não demonstram significância estatística nem p95.

O perfil separado na mesma execução tem duas linhas, somente Faísca/Criar/frio e profiler ativo, explicitamente rotulado como diagnóstico de CPU/recursos, sem falsa descrição de três amostras ou ordem alternada. O inventário decodificado confirmou JS1486067→950607bytes, menos535460bytes; o maior chunk posterior mede270072bytes. Os manifestos exatos de /(app)/criar/page mantêm ZappyOuvirButton id389614 síncrono, mas retiram da candidata o chunk3mec-58jii0fp.js de537169bytes presente na baseline; o inventário de recursos confirma sua ausência. Isso, a extração literal e o teste de fronteira leve comprovam a remoção da dependência de cenas não necessária, sem remover o apoio de voz.

Zero pageErrors, invalid e externalRequests no ensaio sem profiler. Os59requestfailed registrados têm fase navigation; essa classificação não prova por si só que todos são inofensivos. Nenhum aborto estacionário nesse ensaio. Nenhuma afirmação de CPU total ou memória estável a partir da medição reduzida/heap sem GC forçado.

As comparações3adf→a61 e4b66→0a36 têm baselines distintas e não são concatenadas para calcular um delta causal único entre3adf e a correção. O fechamento cobre o custo inicial excessivo do017 e a remedição da correção com upstream atual. git diff --exit-code0a36..HEADc3ff para packages/scripts/.github/bun.lock saiu0, confirmando que o commit posterior altera documentação sem mudar a fonte medida. Issue001 resolvido; total1/resolvido1/pendente0. O lote9, CI completo posterior e implantação da correção continuam gates separados, não aprovados por este fechamento. Nenhuma fonte foi editada pelo revisor.
