import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

/**
 * O que ainda está fora do design system no Kids, contado por arquivo. `trava.json` guarda a última
 * contagem: ela só pode diminuir. Depois de trocar uma tela pelas peças, rode
 * `bun run ds:trava` no community-kids para gravar o número menor.
 */
export const RAIZ = new URL('../../../../', import.meta.url)
export const ARQUIVO = new URL('./trava.json', import.meta.url)

const FAIXAS = 'faisca|explorador|construtor|inventor|arquiteto|visionario|realizador'

/** Os desenhos antigos. `--fx-toque` e as outras medidas da régua não entram. */
const DESENHOS = {
  classe: /(?<![\w-])(?:(?:fx|aq)-[a-z]|sz-btn-gradient)/g,
  controle: /<(?:button|input|textarea|select)\b/g,
  janela: /role="(?:alert)?dialog"|<dialog\b/g,
  cor: /-\[[^\]\s]*#[0-9a-f]{3,8}/gi,
} as const
export type Desenho = keyof typeof DESENHOS

export interface Trava {
  /** Arquivo → quantas vezes cada desenho antigo aparece. */
  telas: Record<string, Partial<Record<Desenho, number>>>
  /** Folha de estilo com nome de faixa → linhas. */
  folhas: Record<string, number>
  /** Componente com nome de faixa: não nasce mais nenhum. */
  porFaixa: Record<string, number>
}

const DO_KIDS = ['packages/community-kids/src', 'packages/member-shell/src']
const DAS_FERRAMENTAS = ['studio', 'pinta', 'molda', 'pensa', 'ui'].map((p) => `packages/${p}/src`)
/** Só as próprias peças. As bibliotecas têm telas, alternativas e diálogos visíveis no Kids. */
const FORA = /^packages\/ui\/src\/kids\//
const BIBLIOTECAS = 'packages/member-shell/src/components/activity-library/'

/**
 * O que abre por cima sem ser a peça `Janela`, com o motivo. Só entra aqui o que a peça não cobre.
 */
const PROPRIAS: Record<string, string> = {
  'packages/studio/src/official-extensions/cena-viva/TrazerExplorador.tsx':
    'a gaveta sobe por dentro do palco, e a mesa dos blocos continua em uso',
  'packages/studio/src/projects/galeria/jogar.tsx':
    'o jogo ocupa a tela inteira e pode ir para a tela cheia do navegador',
}

export function contar(): Trava {
  const trava: Trava = { telas: {}, folhas: {}, porFaixa: {} }
  const arquivos = execFileSync(
    'git',
    ['ls-files', '-co', '--exclude-standard', ...DO_KIDS, ...DAS_FERRAMENTAS],
    {
      cwd: RAIZ,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    },
  )
    .split('\n')
    .filter((nome) => /\.(?:tsx|ts|css)$/.test(nome) && !FORA.test(nome))
    .sort()
  for (const nome of arquivos) {
    let texto: string
    try {
      texto = readFileSync(new URL(encodeURI(nome), RAIZ), 'utf8')
    } catch {
      continue // apagado e ainda no índice
    }
    const daFaixa = new RegExp(`(?:^|[/-])(?:${FAIXAS})(?:[-./]|$)`).test(nome)
    if (nome.endsWith('.css')) {
      // Não deixar classes antigas voltarem disfarçadas em outra folha.
      const classes = texto
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .match(/\.(?:(?:fx|aq)-[a-z]|sz-btn-gradient)/g)
      if (classes) trava.telas[nome] = { classe: classes.length }
      if (nome.startsWith('packages/community-kids/src/')) {
        const cores = texto
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .match(/#[a-f\d]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(\s*\d/gi)
        if (cores) trava.telas[nome] = { ...trava.telas[nome], cor: cores.length }
      }
      if (daFaixa) trava.folhas[nome] = texto.split('\n').length
      continue
    }
    if (daFaixa && nome.endsWith('.tsx')) trava.porFaixa[nome] = 1
    if (!nome.endsWith('.tsx')) continue
    const doKids = DO_KIDS.some((pasta) => nome.startsWith(pasta))
    const contagem: Partial<Record<Desenho, number>> = {}
    for (const [desenho, busca] of Object.entries(DESENHOS) as [Desenho, RegExp][]) {
      if (
        desenho === 'controle' &&
        !nome.startsWith('packages/community-kids/src/') &&
        !nome.startsWith(BIBLIOTECAS)
      )
        continue
      if (desenho === 'cor' && !doKids) continue
      if (desenho === 'janela' && PROPRIAS[nome]) continue
      const vezes = texto.match(busca)?.length ?? 0
      if (vezes) contagem[desenho] = vezes
    }
    if (Object.keys(contagem).length) trava.telas[nome] = contagem
  }
  return trava
}

/** O que passou do que estava gravado, em frases. */
export function passou(antes: Trava, agora: Trava): string[] {
  const avisos: string[] = []
  for (const [nome, contagem] of Object.entries(agora.telas))
    for (const [desenho, vezes] of Object.entries(contagem) as [Desenho, number][]) {
      const teto = antes.telas[nome]?.[desenho] ?? 0
      if (vezes > teto) avisos.push(`${nome}: ${desenho} ${teto} → ${vezes}`)
    }
  for (const [nome, linhas] of Object.entries(agora.folhas)) {
    const teto = antes.folhas[nome] ?? 0
    if (linhas > teto) avisos.push(`${nome}: linhas ${teto} → ${linhas}`)
  }
  for (const nome of Object.keys(agora.porFaixa))
    if (!antes.porFaixa[nome]) avisos.push(`${nome}: arquivo novo com nome de faixa`)
  return avisos
}

export function lerTrava(): Trava {
  return JSON.parse(readFileSync(ARQUIVO, 'utf8')) as Trava
}
