---
status: resolved
file: packages/member-shell/src/components/zappy-ouvir-button.tsx
line: 3
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Evitar carregar o motor de cenas na abertura de Criar

## Review Comment

A orientação nova de Criar monta ZappyOuvirButton. O botão e use-scene-voice importam funções de texto e fila pelo barrel @sistemazero/core/learning/scene. Esse caminho alcança voz.ts, cuja inicialização de SCENE_SPEECH_SLOTS executa discoverySpeechSteps/gardenSpeechSteps e importa o registro de guias livres e state. O fluxo de leitura da orientação precisa das funções puras de voz, mas passa a carregar também esse conteúdo das cenas.

Na comparação remota equivalente48702961457, com builds exatos3adf/a61, mesmo runner/backend sintético, cache de navegador frio e guia dispensado igualmente, a mediana de Criar até o link Pinta utilizável aumentou372→438ms na Faísca e378→443ms no Inventor, com553172/566138bytes adicionais e mais3requests. São três amostras por célula, não p95 nem significância estatística. Os bytes são do transporte controlado com compressão upstream desfeita, não custo de rede Railway. Ganhos em Início ou Criar aquecido não eliminam esse custo inicial.

O perfil remoto48704719759 preservou o manifesto exato de /(app)/criar/page: ZappyOuvirButton é cliente síncrono e lista o chunk3mec-58jii0fp.js,537169bytes. O chunk contém tanto as funções de voz quanto discovery/lighthouse/touch-response/came-back-inside. Isso confirma conteúdo de cenas no carregamento da página e uma causa concreta de peso desnecessário. Não demonstra que todos os65–66ms pertencem a esse módulo; a CPU diagnóstica não equivale ao delta total de latência.

Extraia o núcleo puro de reprodução/texto/dicionário de voz para um módulo leve, exponha um subpath explícito e preserve os mesmos bindings pelo módulo legado. Direcione apenas os imports dos dois clientes para esse caminho; um subpath que apenas reexporta o voz.ts pesado mantém a dependência. Preserve as funções, limites, chaves de áudio, fallback integral, contratos da autoria, handlers e gesto síncrono de áudio do Safari. Revalide os testes de voz/quiz/fala/foco, confirme a remoção das dependências de cenas do grafo inicial e repita a comparação equivalente antes de resolver o achado.

## Triage

- Decision: `ACCEPTED`
- Notes: Resolvido após fonte0a36c0e933 e prova remota48707867488. Bloco puro movido literalmente, bindings legados e handlers preservados, testes dirigidos aprovados. Manifesto exato e inventário posterior confirmam saída do chunk de cenas537169B da entrada de Criar e JS decodificado1486067→950607B. No par4b66→0a36,48medições preservadas, medianas de Criar frio568→523ms(F) e539→520ms(I); as outras seis medianas também menores. OutlierInventorCriarquente673ms preservado; não se afirma melhora de toda amostra, significância estatística ou equivalência com a comparação anterior3adf/a61. Zero pageErrors/invalid/external;59abortos em fase de navegação, sem declaração genérica de inocuidade. CI completo e implantação da correção são gates separados ainda pendentes nesta rechecagem. Nenhuma fonte de produto alterada pelo revisor.
