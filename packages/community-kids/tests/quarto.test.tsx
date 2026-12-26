import { afterEach, describe, expect, mock, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import type {
  MoradaRoomControls,
  PecaEscolhida,
} from '../../member-shell/src/components/cosmetics/room/morada-room-controls'
import { QuartoDoKids } from '../../member-shell/src/components/cosmetics/room/quarto-kids'
import { RoomBuilder } from '../src/components/kids/room/room-builder'
import { renderNaFaixa } from './support/plataforma'
import { ComRota } from './support/rota'

/** "Meu quarto" nas sete faixas: uma tela só, com o que muda de uma para a outra. */

const nada = () => {}
const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const controles = (extra: Partial<MoradaRoomControls> = {}): MoradaRoomControls => ({
  carga: 'ready',
  abrirDeNovo: nada,
  saldo: { moedas: 20, semLimite: false },
  guardar: 'saved',
  guardarAgora: nada,
  porGravar: false,
  recado: '',
  limparRecado: nada,
  naoCoube: null,
  versoes: null,
  desfazer: null,
  refazer: null,
  naMao: null,
  largar: nada,
  peca: null,
  escolher: nada,
  soltar: nada,
  pegarNaMao: nada,
  mover: nada,
  subir: nada,
  descer: nada,
  virar: nada,
  maisUma: nada,
  tirar: nada,
  paraOChao: nada,
  porEmCimaDe: nada,
  pintar: nada,
  vestir: nada,
  comoVeio: nada,
  copiarCores: nada,
  colarCores: null,
  loja: {
    aba: 'moveis',
    abrir: nada,
    pecas: [
      {
        id: 'cama',
        nome: 'Cama nave',
        figura: '/cama.webp',
        situacao: 'preco',
        preco: 12,
        dica: '',
        usando: false,
      },
      {
        id: 'trofeu',
        nome: 'Troféu',
        figura: '/trofeu.webp',
        situacao: 'presa',
        preco: 0,
        dica: 'Conclua um curso!',
        usando: false,
      },
    ],
    temFiltro: true,
    filtro: 'todos',
    filtrar: nada,
    busca: '',
    buscar: nada,
    pegar: nada,
    semBichinho: null,
  },
  compra: null,
  desistir: nada,
  comprar: nada,
  clima: 'dia',
  mudarClima: nada,
  mudarTema: nada,
  revestir: nada,
  revestido: { piso: null, parede: null },
  pegarConstrucao: nada,
  noQuarto: [{ id: 'c1', nome: 'Cama', figura: '/cama.webp' }],
  guardarTudo: nada,
  passo: null,
  fecharGuia: nada,
  paredes: { agora: 'cut', mudar: nada },
  grade: { aVista: true, mudar: nada },
  girarVista: nada,
  aproximar: nada,
  afastar: null,
  verTudo: nada,
  tirarFoto: async () => null,
  ...extra,
})
const CAMA: PecaEscolhida = {
  id: 'c1',
  nome: 'Cama',
  figura: '/cama.webp',
  onde: 'floor',
  emCimaDe: null,
  cor: '#1b5cf3',
  trocaCor: true,
  copia: true,
  altura: false,
  partes: [
    { id: 'cor:azul', nome: 'Azul', cor: '#1b5cf3' },
    { id: 'material:face_a', nome: 'Tecido', cor: null, textura: null },
  ],
  apoios: [{ id: 'm1', nome: 'Mesa', figura: '/mesa.webp', aqui: false }],
}

function quarto(
  extra: Partial<MoradaRoomControls> = {},
  { onSair = nada, onAula }: { onSair?: () => void; onAula?: () => void } = {},
) {
  return (faixa: AgeBand) => (
    <ComRota>
      <QuartoDoKids
        c={controles(extra)}
        faixa={faixa}
        cena={null}
        voltar="Voltar para Meu espaço"
        onSair={onSair}
        onAula={onAula}
      />
    </ComRota>
  )
}
const abrir = (faixa: AgeBand, ...args: Parameters<typeof quarto>) =>
  renderNaFaixa(faixa)(quarto(...args)(faixa))
/** As faixas em que a condição vale, na ordem delas. */
const nas = (ver: (faixa: AgeBand) => boolean) =>
  AGE_BANDS.filter((faixa) => {
    const sim = ver(faixa)
    cleanup()
    return sim
  })
const tem = (extra: Partial<MoradaRoomControls>, role: string, name: string | RegExp) =>
  nas((faixa) => {
    abrir(faixa, extra)
    return screen.queryAllByRole(role, { name }).length > 0
  })
const DO_EXPLORADOR = AGE_BANDS.slice(1)
const DO_CONSTRUTOR = AGE_BANDS.slice(2)

describe('Meu quarto: o que cada faixa vê', () => {
  test('em todas: o nome, o Voltar, as moedas, o Desfazer e nada amarelo sem compra', () => {
    for (const faixa of AGE_BANDS) {
      const { container } = abrir(faixa)
      expect(container.textContent).toContain('Meu quarto')
      expect(container.textContent).toContain('O que vai entrar?')
      for (const name of ['Voltar para Meu espaço', 'Desfazer', 'Pronto!'])
        expect([faixa, name, screen.queryAllByRole('button', { name }).length]).toEqual([
          faixa,
          name,
          1,
        ])
      expect(screen.queryAllByLabelText('20 moedas').length > 0).toBe(true)
      expect(container.querySelectorAll('.kz-botao--seguir')).toHaveLength(0)
      cleanup()
    }
  })

  test('a Faísca começa por quatro famílias; o Explorador vê as oito, a busca e os filtros', () => {
    expect(tem({}, 'searchbox', 'Procurar uma peça')).toEqual([...DO_EXPLORADOR])
    expect(tem({}, 'button', 'Construir')).toEqual([...DO_EXPLORADOR])
    expect(tem({}, 'button', 'Troféus')).toEqual([...DO_EXPLORADOR])
    expect(tem({}, 'button', 'Ver mais')).toEqual(['faisca'])
    abrir('faisca')
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))
    for (const name of ['Troféus', 'Plantas', 'Clima', 'Tema', 'Construir', 'No quarto'])
      expect(screen.getByRole('button', { name })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Móveis' }))
    expect(screen.getByRole('button', { name: /Cama nave/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.queryByRole('button', { name: /Cama nave/ }) === null).toBe(true)
  })

  test('em volta do quarto: a foto só no Explorador; as paredes, a grade e o zoom depois dele', () => {
    expect(tem({}, 'button', 'Tirar foto')).toEqual(['explorador'])
    expect(tem({}, 'button', 'Refazer')).toEqual([...DO_CONSTRUTOR])
    expect(tem({}, 'button', 'Grade')).toEqual([...DO_CONSTRUTOR])
    expect(tem({}, 'tab', 'Cortadas')).toEqual([...DO_CONSTRUTOR])
    expect(tem({}, 'button', 'Aproximar')).toEqual([...DO_CONSTRUTOR])
    // Quem chegou perto com os dedos sempre tem como voltar.
    expect(tem({ afastar: nada }, 'button', 'Ver tudo')).toEqual([...AGE_BANDS])
  })

  test('a peça escolhida: quatro botões na Faísca, setas e cores depois, as partes no Construtor', () => {
    const extra = { peca: CAMA }
    expect(tem(extra, 'button', 'Tirar do quarto')).toEqual([...AGE_BANDS])
    expect(tem(extra, 'button', 'Mudar de lugar')).toEqual(['faisca'])
    expect(tem(extra, 'button', 'Para a esquerda')).toEqual([...DO_EXPLORADOR])
    expect(tem(extra, 'button', 'Mais uma')).toEqual([...DO_EXPLORADOR])
    expect(tem(extra, 'button', 'A cor de antes')).toEqual(['explorador'])
    expect(tem(extra, 'button', 'Cores de antes')).toEqual([...DO_CONSTRUTOR])
    expect(tem(extra, 'group', 'Qual parte')).toEqual([...DO_CONSTRUTOR])
    expect(tem(extra, 'button', /^Mesa/)).toEqual([...DO_CONSTRUTOR])
  })

  test('a primeira vez: a janela dos três passos até o Explorador, a dica por cima depois', () => {
    expect(tem({ passo: 1 }, 'dialog', 'Monte o seu quarto!')).toEqual(['faisca', 'explorador'])
    expect(tem({ passo: 1 }, 'button', 'Pular')).toEqual([...DO_CONSTRUTOR])
  })

  test('a construção: quatro partes até o Explorador, seis depois', () => {
    abrir('explorador')
    fireEvent.click(screen.getByRole('button', { name: 'Construir' }))
    expect(screen.getByRole('button', { name: 'Chão' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Acabamentos' }) === null).toBe(true)
    cleanup()
    abrir('construtor')
    fireEvent.click(screen.getByRole('button', { name: 'Construir' }))
    expect(screen.getByRole('button', { name: 'Acabamentos' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Festas' })).toBeTruthy()
  })
})

describe('Meu quarto: os gestos', () => {
  test('a parte escolhida muda sozinha; sem parte, muda a cor da peça toda', () => {
    const pintar = mock(nada)
    const vestir = mock(nada)
    abrir('construtor', { peca: CAMA, pintar, vestir })
    fireEvent.click(screen.getByRole('button', { name: 'Verde' }))
    expect(pintar).toHaveBeenCalledWith('#0b7a54')
    fireEvent.click(screen.getByRole('button', { name: 'Tecido' }))
    fireEvent.click(screen.getByRole('button', { name: 'Verde' }))
    expect(vestir).toHaveBeenCalledWith('material:face_a', { color: '#0b7a54' })
  })

  test('o troféu por conquistar diz como e não abre a compra', () => {
    const pegar = mock(nada)
    abrir('construtor', { loja: { ...controles().loja, pegar } })
    const trofeu = screen.getByRole('button', { name: /Conclua um curso!/ }) as HTMLButtonElement
    expect(trofeu.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Cama nave/ }))
    expect(pegar).toHaveBeenCalledWith('cama')
  })

  test('"Achar" acende a peça antes de mexer, até o Explorador', () => {
    const escolher = mock(nada)
    abrir('explorador', { escolher })
    fireEvent.click(screen.getByRole('button', { name: 'No quarto' }))
    expect(screen.getByText('1 coisa no quarto')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Achar: Cama' }))
    expect(escolher).toHaveBeenCalledWith('c1')
    cleanup()
    abrir('construtor')
    fireEvent.click(screen.getByRole('button', { name: 'No quarto' }))
    expect(screen.getByRole('button', { name: 'Mexer: Cama' })).toBeTruthy()
  })

  test('guardar tudo na caixa pergunta antes, só no Explorador', () => {
    const guardarTudo = mock(nada)
    abrir('explorador', { guardarTudo })
    fireEvent.click(screen.getByRole('button', { name: 'No quarto' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar tudo na caixa' }))
    expect(guardarTudo).not.toHaveBeenCalled()
    const janela = within(screen.getByRole('dialog'))
    fireEvent.click(janela.getByRole('button', { name: 'Guardar tudo' }))
    expect(guardarTudo).toHaveBeenCalledTimes(1)
  })

  test('a peça na mão que não cabe mostra o motivo na frase do Kids', () => {
    abrir('explorador', {
      naMao: { id: 'cama', nome: 'cama', onde: 'floor', problema: 'Ocupa o lugar de mesa.' },
    })
    expect(screen.getByText('Aqui não cabe. No lugar já tem: mesa.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Parar' })).toBeTruthy()
  })
})

describe('Meu quarto: as janelas', () => {
  const compra = { nome: 'Cama nave', figura: '/x.webp', preco: 12, ocupado: false }

  test('comprar pergunta antes, com o nome da peça', () => {
    const comprar = mock(nada)
    abrir('explorador', { compra, comprar })
    const janela = within(screen.getByRole('dialog'))
    expect(janela.getByText('Quer esta peça?')).toBeTruthy()
    expect(janela.getByText('Cama nave')).toBeTruthy()
    expect(comprar).not.toHaveBeenCalled()
    fireEvent.click(janela.getByRole('button', { name: 'Quero!' }))
    expect(comprar).toHaveBeenCalledTimes(1)
  })

  test('sem moedas, diz quanto falta e leva à aula; dentro do jogo, só fecha', () => {
    const cara = { compra: { ...compra, preco: 30 } }
    abrir('explorador', cara, { onAula: nada })
    const janela = within(screen.getByRole('dialog'))
    expect(janela.getByText('Faltam 10 moedas')).toBeTruthy()
    expect(janela.queryByRole('button', { name: 'Quero!' }) === null).toBe(true)
    expect(janela.getByRole('button', { name: 'Fazer uma aula' })).toBeTruthy()
    cleanup()
    abrir('explorador', cara)
    expect(screen.queryByRole('button', { name: 'Fazer uma aula' }) === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Entendi' })).toBeTruthy()
  })

  test('com duas versões, a mais nova vem marcada e a pessoa escolhe', () => {
    const escolher = mock((_daqui: boolean) => {})
    abrir('explorador', { versoes: { nova: null, daqui: null, escolher } })
    const janela = within(screen.getByRole('dialog'))
    const ficar = janela.getByRole('button', { name: 'Ficar com este' })
    fireEvent.click(ficar)
    expect(escolher).toHaveBeenLastCalledWith(false)
    fireEvent.click(janela.getByRole('button', { name: /O que está aqui/ }))
    fireEvent.click(ficar)
    expect(escolher).toHaveBeenLastCalledWith(true)
  })

  test('"Pronto!" guarda o que falta antes de sair', () => {
    const onSair = mock(nada)
    const guardarAgora = mock(nada)
    const { rerender } = abrir(
      'explorador',
      { porGravar: true, guardar: 'idle', guardarAgora },
      {
        onSair,
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Pronto!' }))
    expect(guardarAgora).toHaveBeenCalledTimes(1)
    expect(onSair).not.toHaveBeenCalled()
    rerender(quarto({ guardarAgora }, { onSair })('explorador'))
    expect(onSair).toHaveBeenCalledTimes(1)
  })

  test('não guardou: a janela diz o motivo que dá para resolver, e a peça continua na tela', () => {
    const { rerender } = abrir('construtor', { porGravar: true, guardar: 'saving' })
    rerender(
      quarto({
        porGravar: true,
        guardar: 'error',
        recado: 'Uma peça não cabe onde está.',
      })('construtor'),
    )
    const janela = within(screen.getByRole('dialog'))
    expect(janela.getByText('Ainda não guardei o quarto')).toBeTruthy()
    expect(janela.getByText('Uma peça não cabe onde está. Mude o lugar dela.')).toBeTruthy()
  })

  test('não guardou, na Faísca: a frase curta, um adulto por perto e o X para continuar', () => {
    const naTela = (extra: Partial<MoradaRoomControls>) => (
      <PecasDoKids chamarAdulto={() => <button type="button">Chamar um adulto</button>}>
        {quarto(extra)('faisca')}
      </PecasDoKids>
    )
    const { rerender } = renderNaFaixa('faisca')(naTela({ porGravar: true, guardar: 'saving' }))
    rerender(naTela({ porGravar: true, guardar: 'error' }))
    const janela = within(screen.getByRole('dialog'))
    expect(janela.getByText('Ele continua aqui na tela.')).toBeTruthy()
    expect(janela.getAllByRole('button', { name: 'Chamar um adulto' })).toHaveLength(1)
    expect(janela.getAllByRole('button', { name: 'Fechar' })).toHaveLength(1)
    expect(janela.queryAllByRole('button', { name: 'Continuar aqui' })).toHaveLength(0)
  })
})

describe('a página do quarto', () => {
  test('a carga que falha mostra o Voltar e o "Tentar de novo"', async () => {
    globalThis.fetch = Object.assign(
      mock(async () => Promise.reject(new TypeError('offline'))),
      { preconnect: originalFetch.preconnect },
    )
    renderNaFaixa('construtor')(
      <ComRota>
        <RoomBuilder />
      </ComRota>,
    )
    await waitFor(() =>
      expect(screen.queryAllByRole('button', { name: 'Tentar de novo' })).toHaveLength(1),
    )
    expect(screen.getByRole('button', { name: 'Voltar para Meu espaço' })).toBeTruthy()
  })

  test('a página é a mesa inteira, sem outra moldura em volta', () => {
    const pagina = readFileSync(join(import.meta.dir, '../src/app/(app)/quarto/page.tsx'), 'utf8')
    expect(pagina).toContain('return <RoomBuilder />')
    expect(pagina).not.toContain('KidsBand')
  })
})
