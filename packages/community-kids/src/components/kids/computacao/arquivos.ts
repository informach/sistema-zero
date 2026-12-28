import type { Nivel } from './catalogo'

/** Endereços públicos somente da edição selecionada e dos arquivos comuns do quadro. */
export function arquivosDaTela(nivel: Nivel) {
  const path = '/computacao-faisca/'
  const pastas: Record<Nivel, string> = {
    'realizador-basico': '/computacao-realizador/basico/',
    'realizador-intermediario': '/computacao-realizador/intermediario/',
    'realizador-avancado': '/computacao-realizador/avancado/',

    'visionario-avancado': '/computacao-visionario/avancado/',
    'visionario-intermediario': '/computacao-visionario/intermediario/',
    'visionario-basico': '/computacao-visionario/basico/',
    'arquiteto-avancado': '/computacao-arquiteto/avancado/',
    'arquiteto-intermediario': '/computacao-arquiteto/intermediario/',
    'arquiteto-basico': '/computacao-arquiteto/basico/',
    'inventor-intermediario': '/computacao-inventor/intermediario/',
    'inventor-avancado': '/computacao-inventor/avancado/',
    'inventor-basico': '/computacao-inventor/basico/',
    basico: path,
    intermediario: path + 'intermediario/',
    avancado: path + 'avancado/',
    'explorador-basico': '/computacao-explorador/',
    'explorador-intermediario': '/computacao-explorador/intermediario/',
    'explorador-avancado': '/computacao-explorador/avancado/',
    'construtor-basico': '/computacao-construtor/',
    'construtor-avancado': '/computacao-construtor/avancado/',
    'construtor-intermediario': '/computacao-construtor/intermediario/',
  }
  const pasta = pastas[nivel]

  const comum = nivel.startsWith('realizador-') ? '/computacao-realizador/' : pasta
  // Os níveis com atividades descritas no roteiro (telas).
  const comRodadas = /^(inventor-|arquiteto-(?!basico)|visionario-intermediario|realizador-)/.test(
    nivel,
  )
  return {
    pasta,
    fala: '/computacao-comum/fala.js',
    tela: '/computacao-comum/tela.js',
    palco: '/computacao-comum/palco.css',
    rodadas: comRodadas ? '/computacao-comum/rodadas.js' : null,
    ilhas: !nivel.includes('-') ? '/computacao-faisca/ilhas.js' : null,
    pecas: nivel.startsWith('explorador-')
      ? pastas['explorador-basico'] + 'pecas.css'
      : nivel.startsWith('construtor-')
        ? pastas['construtor-basico'] + 'pecas.css'
        : !nivel.includes('-')
          ? path + 'pecas.css'
          : null,
    arquivos: {
      estilo: comum + 'style.css',
      roteiro: pasta + 'roteiro.json',
      icones: comum + 'icons.json',
      jogos: comum + (!nivel.includes('-') ? 'jogos.js?v=ilhas-fala' : 'jogos.js?v=fala'),
    },
  }
}

/** Mesmo conjunto de textos que a tela lê por fetch. Não inclui vídeo nem dados do aluno. */
export function antecipacoesDaTela(nivel: Nivel): string[] {
  const { arquivos, pecas, fala, tela, palco, rodadas, ilhas } = arquivosDaTela(nivel)
  const mar = ilhas ? `/mapas/computacao-faisca-${nivel}.svg` : null
  return [mar, ...Object.values(arquivos), pecas, fala, tela, palco, rodadas, ilhas].filter(
    (url): url is string => url !== null,
  )
}
