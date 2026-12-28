import { imagensDaMoldura, LETRAS } from '../bibliotecas/quadro/recursos'
import { arquivosDaTela } from './arquivos'
import { faixaDeComputacao, type Nivel } from './catalogo'

type Leitura = (endereco: string) => Promise<string>

/**
 * Retratos de quem aparece nos jogos, na idade da faixa (`/ilustra/cenas/rosto-<arquivo>.webp`).
 * O jogo lê pelo primeiro nome do arquivo: `images.debinha`.
 */
export const ROSTOS: Partial<Record<Nivel, readonly string[]>> = {
  'construtor-avancado': ['debinha', 'dede'],
  'inventor-basico': ['debinha-inventor', 'dede-inventor', 'julio'],
  'inventor-intermediario': ['debinha-inventor', 'dede-inventor', 'helena', 'julio'],
  'arquiteto-basico': ['debinha-arquiteto', 'dede-arquiteto', 'julio'],
  'visionario-intermediario': ['debinha-visionario', 'dede-visionario', 'helena'],
}

export async function molduraPublica(
  nivel: Nivel,
  signal: AbortSignal,
  url: Leitura,
  text: Leitura,
) {
  const [baloo, nunito, moldura, fala, tela, palco] = await Promise.all([
    url(LETRAS.baloo),
    url(LETRAS.nunito),
    imagensDaMoldura(faixaDeComputacao(nivel), signal, url),
    text('/computacao-comum/fala.js'),
    text('/computacao-comum/tela.js'),
    text('/computacao-comum/palco.css'),
  ])
  return { faixa: faixaDeComputacao(nivel), baloo, nunito, moldura, fala, tela, palco }
}

export async function jogoPublico(nivel: Nivel, url: Leitura, text: Leitura) {
  const ilhasDoFaisca = !nivel.includes('-')
  // Os níveis com atividades descritas no roteiro (`telas`).
  const comRodadas = /^(inventor-|arquiteto-(?!basico)|visionario-intermediario|realizador-)/.test(
    nivel,
  )
  const { pecas, arquivos } = arquivosDaTela(nivel)
  const [style, extra, images, roteiro, icons, rodadas, ilhas, jogos] = await Promise.all([
    pecas ? text(pecas) : '',
    text(arquivos.estilo),
    Promise.all(
      [
        // Quem aparece desenhado no jogo, sem o círculo dos retratos.
        ...(ilhasDoFaisca
          ? ['debinha', 'dede']
          : nivel === 'explorador-avancado'
            ? ['debinha', 'dede']
            : []
        ).map((nome): [string, string] => [nome, '/ilustra/' + nome + '-flat-busto.webp']),
        ...(ilhasDoFaisca
          ? [
              ['debinhaInteira', '/ilustra/debinha-flat.webp'] satisfies [string, string],
              ['dedeInteiro', '/ilustra/dede-flat.webp'] satisfies [string, string],
              // `helena` é o rosto que a moldura põe na janela do adulto.
              ['helenaBusto', '/ilustra/helena-flat-busto.webp'] satisfies [string, string],
            ]
          : []),
        // O rosto da Helena já vem de imagensDaMoldura em toda faixa. O busto da Faísca é outra arte.
        ...(ROSTOS[nivel] ?? [])
          .filter((arquivo) => arquivo !== 'helena')
          .map((arquivo): [string, string] => [
            arquivo.split('-')[0] ?? arquivo,
            '/ilustra/cenas/rosto-' + arquivo + '.webp',
          ]),
      ].map(async ([name, arquivo]) => [name, await url(arquivo)]),
    ),
    text(arquivos.roteiro),
    text(arquivos.icones),
    comRodadas ? text('/computacao-comum/rodadas.js') : '',
    ilhasDoFaisca ? text('/computacao-faisca/ilhas.js') : '',
    text(arquivos.jogos),
  ])
  return { nivel, style, extra, images, roteiro, icons, rodadas, ilhas, jogos }
}
