---
provider: manual
pr:
round: 17
created_at: 2026-12-11T03:22:25Z
---

## Summary
- Total: 1
- Resolved: 0
- Unresolved: 1

## Escopo e evidência

Revisão dirigida de desempenho do Início/Criar publicado, baseada na comparação equivalente48702961457 e no perfil de dependências48704719759. Rodadas001–016 deduplicadas; este achado não repete o custo do schema Zod na entrada do Studio da rodada012. Ele cobre o import do runtime de cenas pelo apoio de voz na página Criar.

O revisor conferiu48linhas/8células com3amostras por versão, medianas e hashSHA256fe62664cda152badfab2c4f915e281a72a22bf3e4f012ec25eb019dbeed29edf do artefato docs/qa/kids-perfis-plataforma-20261210/controlled-ssr-comparison.json. O manifesto preservado .cache/kids-profile-48704719759/candidate-criar-client-manifest.js declara a rota exata e o componente ZappyOuvirButton síncrono; seu chunk3mec-58jii0fp.js mede537169bytes e contém os marcadores de voz e cenas. O grafo fonte passa por LearningOrientation, ZappyOuvirButton/useSceneVoice, learning/scene e voz.ts com SCENE_SPEECH_SLOTS. O explorador obrigatório existente explore_cohort confirmou independentemente o grafo, a avaliação de SCENE_SPEECH_SLOTS, o módulo cliente389614 no manifesto exato e as funções falasDaCena/gardenSpeechSteps/lighthouseKeyNotCase no mesmo chunk de537169bytes, desnecessárias para ouvir a orientação.

Não foram executados build, navegador, perfil ou suíte pesada locais. Lint completo não foi iniciado no escopo somente leitura autorizado; o achado é de grafo/medição e não corresponde a regra de formatação. As melhorias nas quatro células de Início e nas duas células aquecidas de Criar foram mantidas na evidência. O único aborto estacionário da comparação é baseline Faísca /pinta; não foi atribuído à candidata nem usado como este defeito. Nenhuma fonte foi editada.

## Limites e condição de resolução

Três amostras por célula, backend em memória e transporte TLS local que desfaz compressão upstream não constituem p95, significância estatística, latência de backend real ou tamanho comprimido de produção. O perfil confirma conteúdo não necessário no carregamento, mas não atribui integralmente os65–66ms a uma única função. A rodada permanece com1achado médio pendente até preservar o comportamento, retirar a dependência pesada e remedir a candidata corrigida nas mesmas condições. A regra de desempenho de docs/ambientes-e-fluxo.md mantém a qualificação/promoção pendente enquanto a regressão do fluxo afetado não for resolvida.

## Rechecagem da correção de fonte

Delta local da branch fix/kids-platform-voice-entry-20261211 revisto antes do commit. O novo export learning/voice aponta para scene/voice-playback.ts, dependente apenas de audio-url. O bloco puro movido conserva exatamente7807bytes com LF final após normalizar CRLF, SHA256895b025bbf2b40ef6fbd08bcd8b56e9aadf33ab077c9257f38fe3392a98ac730. Probe independente comparou o bloco à fonte anterior, confirmou igualdade do restante de voz.ts desde semPontoFinal e igualdade integral dos dois componentes após substituir somente o caminho do import. Algoritmos, texto, limites, dicionário e gesto síncrono de áudio permanecem. O legado importa os bindings necessários e reexporta o mesmo módulo, sem cópias.

Execução independente no Core: bun test ./tests/voice-playback-entry.test.ts ./src/learning/scene/voz.test.ts ./src/learning/scene/voz-quiz.test.ts,37pass/0fail/80asserts. O novo teste valida identidade dos bindings e orçamento de16KiB para o subpath em bundle de navegador; probe Bun.build independente produziu1286bytes. O teste testa o subpath, não o grafo de entrega do Next nem a latência da página completa. git diff --check dirigido aos sete arquivos passou. Testes de foco/fala adicionais foram informados pela frente principal, sem execução repetida pelo revisor nesta rechecagem. Nenhum build Next, perfil ou navegador local executado. Achado aceito e ainda pending; aguarda manifesto/recursos Next posteriores e benchmark remoto equivalente.
