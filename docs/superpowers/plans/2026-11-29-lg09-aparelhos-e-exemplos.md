# LG09 — qualificação simulada dos exemplos atuais

## Critério vigente

Por decisão da usuária em 29/11/2026, qualificar **os exemplos atuais e registrar seus limites**, usando testes remotos e simulação. Aparelhos reais e tamanhos ampliados da auditoria ficam para avaliações futuras, fora do bloqueio desta etapa.

Estado: **concluída no escopo simulado**, em 2026-11-29T21:54:44.426Z. Mundo completo e inventário aprovados em [46313645015](https://github.com/informach/sistema-zero/actions/runs/46313645015); [leitura final46313943606](https://github.com/informach/sistema-zero/actions/runs/46313943606) aprovada.

O aceite comprova funcionamento, cobertura e estabilidade nos runners. Não certifica FPS, memória física de GPU, bateria, aquecimento ou experiência de toque em um aparelho real. Nenhum tamanho-alvo ampliado é apresentado como construído ou qualificado.

## Restrições operacionais

- Instalações, builds, geradores, testes e medições pesadas somente no GitHub Actions. Localmente: edição, Git, metadados e leitura de recibos pequenos.
- Sem deploy, rollback, flags, catálogo, cursos, progresso, permissões ou projetos de conta. Preservar campanhas, LG06/LG07 e alterações das outras sessões.
- Não tocar as abas originais do Pinta.
- Produto fixado em `f45209fca800525e6e819ce1102ead68dc14278d`, fonte publicada pela LG07. Operadores em branches próprias, com prova de equivalência de `packages/`, `.railway/` e `scripts/ci/`.
- Manter os testes canônicos, assertions, durações e tetos existentes. Nenhuma segunda distribuição Python, executor ou versão de produto.

## Provas e execução

| Frente | Prova | Situação |
| --- | --- | --- |
| Contratos dos exemplos e cenários | 77 casos | Aprovados no GitHub |
| Motores | 14 casos; cinco configurações 3D com dez reinícios; regiões com dez voltas | Aprovados no workflow canônico |
| Jogo D | 7 casos; sessão de 601281 ms, 55 voltas e 770 passagens | Aprovados |
| Mundo de 2 km | Duas coletas de 90 s, CPU1 e CPU4, SwiftShader | Coleta aprovada como diagnóstico; sem régua física de FPS |
| Cobertura regional completa | Cinco percursos pelas 16 regiões, carregamento real e retorno ao mesmo ponto | Cinco voltas aprovadas, 16 regiões em cada; 91 geometrias, 6 texturas e 9 programas estáveis nos retornos |
| Python 3D | Dois casos em três navegadores, seis execuções; distribuição ativa exata | Aprovados e recibos qualificados |
| Python 2D atual | Nove jogos da galeria e update(None), Chrome e Chromium | 20/20 aprovados |
| Reino Zero e Pro atuais | Reino Zero, dois casos Ultra e nove kits Pro | 12/12 aprovados após instalar o compilador canônico ausente na primeira tentativa |
| Texturas do mundo atual | Inventário somente de leitura, incluindo uniforms compilados do solo e confronto com o contador do renderer | Aprovado: inventário 6/6 nos retornos; 88.099.860 bytes (84,02 MiB) estáveis, abaixo dos 96 MiB lógicos; sem certificação de VRAM |

## Critérios para concluir

- [x] Fixar fonte e inventariar as referências atuais.
- [x] Qualificar os contratos, motores, Jogo D e Python 3D existentes.
- [x] Qualificar os nove jogos Python 2D em dois navegadores.
- [x] Qualificar Reino Zero e os nove kits Pro atuais, sem pulos nem redução de critérios.
- [x] Comprovar cinco percursos pelas 16 regiões, sem erros de página e com os mesmos recursos no retorno.
- [x] Conferir inventário lógico de texturas com cobertura igual à contagem do renderer, incluindo samplers do shader do solo, orçamento lógico de 96 MiB e estabilidade nas quatro voltas aquecidas.
- [x] Consolidar a leitura dos recibos e atualizar quadro gradual e QA com alcance e limites explícitos.

## Método da memória e resultados rejeitados

O contador antigo da página de medida varre propriedades diretas dos materiais e omite samplers injetados pelo MaterialDoSolo. Seu zero não comprova memória nula.

Foi tentado o MemoryInfra oficial do Chromium. A gravação longa perdeu eventos e foi rejeitada. Na calibração, a exportação JSON usou IDs internos de snapshots diferentes dos GUIDs retornados pelo CDP, conforme o exportador oficial do Perfetto. Gravações curtas resolveram essa correlação, mas a categoria GPU não demonstrou observar a textura conhecida: o aumento veio de buffers de transferência e permaneceu após excluir a textura. Essas tentativas **não aprovam o orçamento de texturas**.

A prova vigente usa inventário somente de leitura do exemplo: referências dos materiais, uniforms já compilados, fundo/ambiente e alvos de sombras, deduplicando pelos handles efetivamente registrados pelo renderer. A quantidade inventariada deve coincidir com a quantidade de texturas do renderer; tipo/dimensões ausentes ou formatos não suportados impedem o aceite. O cálculo conservador usa quatro componentes, tamanho do tipo e cadeia de mipmaps. É **estimativa lógica da simulação**, excluindo custos do driver e memória física. Nenhum método injeta wrappers em WebGL ou modifica o jogo.

Fontes: [Tracing/CDP](https://chromedevtools.github.io/devtools-protocol/tot/Tracing/), [GPU MemoryInfra](https://chromium.googlesource.com/chromium/src/+/master/docs/memory-infra/probe-gpu.md), [exportação de snapshots do Perfetto](https://github.com/google/perfetto/blob/main/src/trace_processor/export_json.cc).

O inventário foi coletado inicialmente e após cada uma das cinco voltas, sempre no mesmo ponto. Não mede o pico entre quadros ou durante cada travessia. Os cinco casos de dimensões, tipos e mipmaps passaram no GitHub; o leitor final recalculou os bytes e conferiu cobertura e estabilidade.

## Limites e trabalho futuro

- Mundo JavaScript existente de 2 km: 16 regiões e cerca de 1200 objetos; não equivale à meta de 5 mil objetos.
- Reino Zero Ultra atual: referência de 7297 blocos; não equivale à ampliação para 9 mil.
- Python 3D: fixture de relevo de 1,6 km com percurso de 2 km, distinta da cena JavaScript.
- Demais metas ampliadas de arquivos, mapas, personagens, fases e tamanho dos kits continuam propostas.
- Nenhum aparelho físico foi medido. O [roteiro físico](../../qa/lg09/roteiro-aparelhos.md) fica disponível para avaliação futura.
- A página publicada conserva o contador parcial; seus bytes não servem para certificar o orçamento físico. Esta LG09 é de qualificação, sem implantação.
- Sessões longas e limites de memória locais continuam proibidos; todo trabalho pesado futuro também deve ir ao GitHub.

[Quadro gradual](../../plans/2026-11-23-plano-de-liberacao-gradual.md) · [QA e recibos](../../qa/2026-11-29-lg09-aparelhos-e-exemplos.md) · [Auditoria dos tetos](../../plans/2026-11-23-auditoria-dos-tetos-proposta.md).
