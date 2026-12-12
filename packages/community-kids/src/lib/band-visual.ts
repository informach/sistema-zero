import type { AgeBand } from '@sistemazero/core/age-bands'

/**
 * Qual apresentação visual de faixa a plataforma usa (propostas visuais de 11/12/2026: a Faísca,
 * 5–6 anos, o Explorador, 7–8, o Construtor, 9–10, e o Inventor, 11–12). As demais faixas e a falta
 * de faixa seguem as telas comuns.
 *
 * ⚠️ Toda tela que muda por faixa pergunta AQUI, nunca compara a faixa sozinha. As quatro dividem as
 * peças `fx-*` (`app/faisca.css`), cada uma num tamanho (`tamanhoFx`: `--ex` no Explorador, `--co`
 * no Construtor, `--in` no Inventor). Onde a regra é só das faixas pequenas (o caminho em curva da
 * Faísca, os blocos de cor), use `jeitoPequeno`; onde é das faixas de projeto (o plano, a lista de
 * casos, o acervo em lista), use `jeitoDeProjeto`. ⚠️ Nas FERRAMENTAS a pergunta é outra:
 * `creatorBandLayout` (core) continua só Faísca e Explorador, porque muda o trilho e as barras do
 * Pinta e do Molda.
 */
export type BandVisual = 'faisca' | 'explorador' | 'construtor' | 'inventor'

export function bandVisual(band: AgeBand | null | undefined): BandVisual | null {
  return band === 'faisca' || band === 'explorador' || band === 'construtor' || band === 'inventor'
    ? band
    : null
}

/** A Faísca e o Explorador: as faixas que ainda usam o jeito pequeno das telas. */
export function jeitoPequeno(visual: BandVisual | null): visual is 'faisca' | 'explorador' {
  return visual === 'faisca' || visual === 'explorador'
}

/**
 * O Construtor e o Inventor: as faixas de projeto. O Inventor usa as telas do Construtor um passo
 * mais densas e acrescenta o que é dele (as partes do projeto, o diário de testes, a Ponte).
 */
export function jeitoDeProjeto(visual: BandVisual | null): visual is 'construtor' | 'inventor' {
  return visual === 'construtor' || visual === 'inventor'
}

/** O modificador de tamanho das peças `fx-*` de cada faixa (a Faísca usa o tamanho base). */
export function tamanhoFx(visual: BandVisual | null): 'ex' | 'co' | 'in' | null {
  return visual === 'explorador'
    ? 'ex'
    : visual === 'construtor'
      ? 'co'
      : visual === 'inventor'
        ? 'in'
        : null
}

/**
 * As faixas mais velhas com apresentação PRÓPRIA sobre as telas comuns: o Arquiteto (13–14 anos,
 * proposta de 11/12/2026), o Visionário (15–17) e o Realizador (18+), da proposta "Atividades,
 * perfil, apoios e ferramentas nas 7 faixas" (12/12/2026). Não é layout simplificado: as
 * ferramentas continuam completas, por isso NÃO entram em `bandVisual`/`creatorBandLayout` (que
 * ligam as versões das crianças pequenas no Pinta, no Molda e no menu de ladrilhos grandes). O
 * estilo vem de `[data-band="…"]` (`app/arquiteto.css`, `app/visionario.css`, `app/realizador.css`)
 * e dos componentes de `components/kids/arquiteto/`.
 *
 * ⚠️ As telas próprias do Arquiteto comparam `bandTheme(band) === 'arquiteto'`: o Visionário e o
 * Realizador ganham o desenho (menu, superfície, tipografia e as peças comuns), não as telas dele.
 */
export type BandTheme = 'arquiteto' | 'visionario' | 'realizador'

export function bandTheme(band: AgeBand | null | undefined): BandTheme | null {
  return band === 'arquiteto' || band === 'visionario' || band === 'realizador' ? band : null
}
