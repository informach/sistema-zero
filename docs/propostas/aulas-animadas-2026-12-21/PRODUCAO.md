# Produção sem HeyGen

O plano completo está em [Pilotos](index.html#roteiros), [Produção](index.html#producao), [Acervo](index.html#acervo), [Qualidade](index.html#qualidade) e [Implantação](index.html#economia).

Fluxo de cada aula: roteiro (fala ElevenLabs + storyboard na seção “Na tela”) → voz com tempo por caractere → cena no EdiSVG a partir do acervo → atuação, boca e câmera → montagem no EdiAula → revisão no player → publicação pelo fluxo de cursos.

## O que já existe no código (Informach Apps)

- `scripts/cursos/lib/edisvg.ts` (neste repositório): importação e serialização de cenas `.edisvg`.
- `apps/edisvg/src/shared/rig.ts` e `packages/edi-motion/src/rig`: ossos, vínculos, deformação e interpolação.
- `apps/edisvg/src/main/pipelineEngine.ts` e `renderer/src/pipelines/narration.ts`: narração e tempo das palavras. Falta a tabela de poses de boca para o português e levar o áudio para o arquivo exportado.
- `apps/edisvg/src/main/linkRender.ts`: render RGBA → WebM VP9 com alfa, para personagem sobre captura real.
- `apps/edisvg/src/shared/presenterFraming.ts`: enquadramentos e guias em 1920 × 1080.
- `apps/ediaula/scripts/aula-automatica/preparar-pastas.py` e `editar-parte.sh`: hoje esperam `HeyGen.mp4`; a entrada passa a ser `aula.mp4` + `origem.json`.

## Implantação

1. Elenco dos pilotos: poses de gesto e expressões; Dedé Inventor e a família reunida.
2. Cadeia técnica: bocas no EdiSVG, áudio no export, entrada neutra no EdiAula; um trecho de 20 s até o player.
3. Três pilotos publicados em staging e testados pela equipe pedagógica.
4. Primeira onda, nesta ordem: Pensamento computacional, Computação, Matemática, Educação financeira e o curso dos pais.
5. Os novos cursos de criação de jogos já nascem nesta linguagem. Os sete da Faísca estão prontos para produzir em [Criação de Jogos](../../aulas-interativas/faisca/criacao-de-jogos/producao-flat2d/README.md), com o Estúdio em SVG extraído do editor.

As horas de cada etapa dos pilotos viram a referência de custo por minuto (simulador no capítulo 17).
