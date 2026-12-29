import { faixaDeComputacao, type Nivel } from './catalogo'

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
  return {
    pasta,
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

// Os dois arquivos são gerados no build a partir dos mesmos endereços do modo de edição.
// O primeiro é compartilhado pelos três níveis da faixa. Não há dados da sessão aqui.
export function arquivosDoPacote(nivel: Nivel, anterior = false) {
  const faixa = faixaDeComputacao(nivel)
  const raiz = faixa === 'faisca' && !anterior ? '/computacao-mapas/v2/' : '/computacao-mapas/v1/'
  return {
    moldura: raiz + 'moldura-' + faixa + '.json',
    jogo: raiz + nivel + '.json',
  }
}

/** O preload e o quadro precisam pedir exatamente a mesma URL. */
export function pacotesDaTela(nivel: Nivel, edicao = process.env.NEXT_PUBLIC_EDICAO_MAPAS) {
  const caminhos = arquivosDoPacote(nivel)
  if (!edicao) return caminhos
  const query = `?edicao=${edicao}`
  return { moldura: caminhos.moldura + query, jogo: caminhos.jogo + query }
}
