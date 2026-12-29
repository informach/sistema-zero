import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type AberturaDeUmJogo,
  type FimDeUmJogo,
  type JanelaDoJogo,
  type Jogo,
  janelaDoJogo,
  porNaTela,
  telaDoJogo,
} from '@sistemazero/ui/kids/moldura'
import { ZAPPY_SRC } from '../../../lesson-ui/mascot'
import { acompanharOPalco } from './cabe-no-palco'
import { arrumarJanela } from './janelas'
import { MESA_DAS_FINANCAS } from './palco'
import { DO_JOGO, folhaDaTela } from './regras'

/** O que só a plataforma sabe: o rosto da Helena e a cena da festa na idade da faixa. */
export type ArtesDaTela = { helena: string; cena: FimDeUmJogo['cena'] }

type Faixa = Exclude<AgeBand, 'faisca'>
export type NivelDoJogo = 'basico' | 'intermediario' | 'avancado'
const FAIXA: Record<Faixa, string> = {
  explorador: 'Explorador',
  construtor: 'Construtor',
  inventor: 'Inventor',
  arquiteto: 'Arquiteto',
  visionario: 'Visionário',
  realizador: 'Realizador',
}
const NIVEL: Record<NivelDoJogo, string> = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}
const POSE = {
  pensando: ZAPPY_SRC.thinking,
  falando: ZAPPY_SRC.speaking,
  festejando: ZAPPY_SRC.celebrating,
}
/** As preferências da conta que as peças leem: moram na raiz da página e não entram sozinhas aqui. */
const PREFERENCIAS = ['data-sz-ouvir', 'data-sz-large-controls']

/** O lugar do palco, que o `porNaTela` não mexe. */
const VAGA = '<div data-fica></div>'

/** Uma janela que se relê: recebe se a voz está falando. */
type FichaDaJanela = (falando: boolean) => JanelaDoJogo

export type TelaDasFinancas = Omit<
  Jogo,
  'onde' | 'palco' | 'solto' | 'fala' | 'fim' | 'abertura'
> & {
  fala?: Omit<NonNullable<Jogo['fala']>, 'zappy'> & { zappy: keyof typeof POSE }
  /** A festa das três estrelas, no lugar do palco. */
  fim?: Omit<FimDeUmJogo, 'cena'>
  /** Antes de começar. A telinha mostra o que o jogo desenhar. */
  abertura?: Omit<AberturaDeUmJogo, 'telinha'> & {
    telinha: Omit<AberturaDeUmJogo['telinha'], 'palco'>
  }
}

/**
 * A tela de um jogo de Educação financeira, igual nas seis faixas: a barra, a fala, o pé, a festa e as
 * janelas vêm do design system, e o jogo desenha só o que fica no palco. Dentro de uma aula o jogo não
 * passa por aqui: lá ele continua como nos vídeos gravados.
 */
export function abrirTela(
  raiz: ShadowRoot,
  {
    faixa,
    nivel,
    css,
    mesa = MESA_DAS_FINANCAS,
    menorMedida,
    artes,
    sinal,
  }: {
    faixa: Faixa
    nivel: NivelDoJogo
    /** O que o jogo já tinha, e o desenho novo do que fica no palco. */
    css: string
    mesa?: string
    /** Na Vila tudo mede em `--u`: a mesa alta diminui até isto, em px, antes de o palco rolar. */
    menorMedida?: number
    artes?: ArtesDaTela
    sinal: AbortSignal
  },
) {
  raiz.innerHTML = `<style>${folhaDaTela(css, mesa)}</style><div id="surface" data-band="${faixa}"><main id="play" hidden><div id="tela"></div></main><dialog id="library"></dialog><div id="notice" class="kz-aviso" role="status" hidden></div></div>`
  const pegar = (id: string) => raiz.getElementById(id) as HTMLElement
  const moldura = pegar('surface')
  const tela = pegar('tela')
  const janela = pegar('library') as HTMLDialogElement
  for (const nome of PREFERENCIAS) {
    const valor = raiz.ownerDocument.documentElement.getAttribute(nome)
    if (valor !== null) moldura.setAttribute(nome, valor)
  }
  const palco = raiz.ownerDocument.createElement('div')
  palco.id = 'palco'
  palco.className = DO_JOGO
  palco.setAttribute('data-fica', '')
  acompanharOPalco({ moldura, tela, palco, menorMedida, sinal })
  let atual: TelaDasFinancas | null = null
  let ficha: FichaDaJanela | null = null
  let falando = false
  let esperando = false

  function desenhar() {
    if (!atual) return
    // A janela aberta pelo mapa não tem jogo atrás dela.
    pegar('play').hidden = false
    const { fala, fim, abertura, acao, ...resto } = atual
    const conferir = [acao ?? []].flat()
    porNaTela(
      tela,
      telaDoJogo({
        onde: { materia: 'financas', faixa: FAIXA[faixa], nivel: NIVEL[nivel] },
        ...resto,
        acao: esperando
          ? conferir.map((botao) =>
              'papel' in botao ? { ...botao, ocupado: 'Conferindo' } : botao,
            )
          : conferir,
        ...(fim
          ? { fim: { cena: artes?.cena ?? { pronta: POSE.festejando }, ...fim } }
          : abertura
            ? {
                abertura: { ...abertura, telinha: { ...abertura.telinha, palco: VAGA } },
              }
            : { solto: true, palco: VAGA }),
        ...(fala && !fim
          ? {
              fala: {
                ...fala,
                zappy: POSE[fala.zappy],
                ouvir: fala.ouvir && { ...fala.ouvir, estado: falando ? 'falando' : 'parado' },
              },
            }
          : {}),
      }),
    )
    const vaga = tela.querySelector('[data-fica]')
    if (vaga && vaga !== palco) vaga.replaceWith(palco)
  }
  /** Relê a janela de blocos que está aberta: o que a pessoa escreveu continua no campo. */
  function atualizar() {
    if (ficha && janela.open) porNaTela(janela, janelaDoJogo(ficha(falando)).html)
  }
  // Fechou, ou o jogo escreveu uma janela dele: não há mais blocos para reler.
  const soltar = () => {
    ficha = null
  }
  arrumarJanela({ janela, sinal, aoMontar: soltar })
  janela.addEventListener('close', () => janela.open || soltar(), { signal: sinal })

  return {
    palco,
    janela,
    /** Troca o que mudou em volta e desenha o palco de novo. */
    pintar(proxima: TelaDasFinancas, miolo: string) {
      atual = proxima
      desenhar()
      if (!proxima.fim) palco.innerHTML = miolo
    },
    /** Só o que está em volta: o palco fica como está. */
    emVolta(proxima: TelaDasFinancas) {
      atual = proxima
      desenhar()
    },
    /** A voz começou ou parou. */
    voz(ligada: boolean) {
      if (falando === ligada) return
      falando = ligada
      desenhar()
      atualizar()
    },
    /** A resposta foi e ainda não voltou. */
    conferindo(sim: boolean) {
      esperando = sim
      desenhar()
    },
    /** Uma janela feita só de blocos do design system. */
    abrir(nova: JanelaDoJogo | FichaDaJanela) {
      ficha = typeof nova === 'function' ? nova : () => nova
      const { titulo } = ficha(falando)
      const { classe, html } = janelaDoJogo(ficha(falando))
      janela.className = classe
      janela.setAttribute('aria-label', titulo)
      janela.innerHTML = html
      if (!janela.open) janela.showModal()
      janela.scrollTop = 0
    },
    atualizar,
  }
}
