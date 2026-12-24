import { afterEach, describe, expect, mock, test } from 'bun:test'
import {
  DIAS_NA_CAIXA,
  diasNaCaixa,
  useCaixaDosTirados,
} from '@sistemazero/ui/creator-gallery-band-caixa'
import { quandoFoi, quandoMexeu } from '@sistemazero/ui/creator-gallery-band-explorador'
import {
  ExploradorGaleria,
  type ExploradorGaleriaProps,
} from '@sistemazero/ui/creator-gallery-band-explorador-galeria'
import { JanelaDoNome } from '@sistemazero/ui/creator-gallery-band-explorador-nome'
import {
  nomeDaCopia,
  nomeDaSugestao,
  nomeEmUso,
  nomeLivre,
  nomesParecidos,
  sugestoesDeNome,
} from '@sistemazero/ui/creator-gallery-band-nomes'
import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react'

/** As peças comuns das quatro galerias do Explorador (24/12/2026). */
afterEach(cleanup)

const DIA = 86_400_000

describe('os nomes', () => {
  test('a sugestão da plataforma volta com acento a partir do nome do arquivo', () => {
    expect(nomeDaSugestao('ceu-da-manha')).toBe('Céu da manhã')
    expect(nomeDaSugestao('ceu-da-manha-2')).toBe('Céu da manhã 2')
    expect(nomeDaSugestao('minha-nave')).toBeNull()
  })

  test('maiúscula, espaço e acento não fazem um nome diferente', () => {
    expect(nomeEmUso('  gato   HEROI ', ['Gato herói'])).toBe(true)
    expect(nomeLivre('Gato', ['gato', 'Gato 2'])).toBe('Gato 3')
    expect(nomeDaCopia('Gato 2', ['Gato', 'Gato 2'])).toBe('Gato 3')
  })

  test('três sugestões livres, e sortear troca as três', () => {
    const antes = sugestoesDeNome('ideia', [])
    expect(new Set(antes).size).toBe(3)
    expect(sugestoesDeNome('ideia', [], 1).some((nome) => antes.includes(nome))).toBe(false)
    expect(sugestoesDeNome('ideia', antes).some((nome) => nomeEmUso(nome, antes))).toBe(false)
    const parecidos = nomesParecidos('Gato', ['Gato'])
    expect(parecidos).toHaveLength(3)
    expect(parecidos.some((nome) => nomeEmUso(nome, ['Gato']))).toBe(false)
  })
})

describe('os dias', () => {
  test('a data como a criança fala', () => {
    const agora = new Date(2026, 11, 24, 15, 20).getTime()
    expect(quandoMexeu(agora - 60_000, agora)).toBe('hoje')
    expect(quandoMexeu(agora - DIA, agora)).toBe('ontem')
    expect(quandoMexeu(agora - 3 * DIA, agora)).toBe('na segunda-feira')
    expect(quandoMexeu(agora - 12 * DIA, agora)).toBe('em 12 de dezembro')
    expect(quandoFoi(agora, agora)).toBe('Hoje, às 15h20')
  })

  test('a caixa conta de 1 a 30 dias, mesmo com o relógio torto', () => {
    const agora = Date.parse('2026-12-24T12:00:00.000Z')
    expect(diasNaCaixa(new Date(agora + 30 * DIA).toISOString(), agora)).toBe(30)
    expect(diasNaCaixa(new Date(agora + 1).toISOString(), agora)).toBe(1)
    expect(diasNaCaixa(new Date(agora - DIA).toISOString(), agora)).toBe(1)
    expect(diasNaCaixa('torta', agora)).toBe(DIAS_NA_CAIXA)
  })

  test('trazer de volta logo depois de tirar relê a marca no servidor', async () => {
    const resolvidas: string[] = []
    const { result } = renderHook(() =>
      useCaixaDosTirados({
        list: async () => ({
          removed: [{ id: 'marca-1', itemId: 'gato', expiresAt: '2027-01-23T12:00:00.000Z' }],
        }),
        resolve: async (id, como) => {
          resolvidas.push(`${id}:${como}`)
        },
      }),
    )
    act(() => result.current.guardar('gato'))
    expect(result.current.hidden.has('gato')).toBe(true)
    await act(() => result.current.trazer?.('gato'))
    expect(resolvidas).toEqual(['marca-1:restored'])
    expect(result.current.hidden.has('gato')).toBe(false)
  })
})

function galeria(props: Partial<ExploradorGaleriaProps> = {}) {
  const aoTirar = mock(async (_id: string, _nome: string) => {})
  const aoAbrir = mock((_id: string) => {})
  const nomes = ['Dragão verde', 'Gato herói']
  render(
    <ExploradorGaleria
      ferramenta="pinta"
      chrome={null}
      itens={nomes.map((nome, i) => ({
        id: `d${i}`,
        nome,
        updatedAt: Date.now() - i * DIA,
        figura: null,
        tema: 'personagem',
      }))}
      falhou={false}
      aoTentar={() => {}}
      comecos={[]}
      aoFazerNovo={() => {}}
      primeiraVez={{ fala: 'Primeira vez' }}
      nomesEmUso={new Set(nomes)}
      aoAbrir={aoAbrir}
      aoRenomear={async () => {}}
      aoCopiar={async () => null}
      aoTirar={aoTirar}
      {...props}
    />,
  )
  return { aoTirar, aoAbrir }
}

describe('a galeria', () => {
  test('o Continuar é a mais nova e abre', async () => {
    const { aoAbrir } = galeria()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Continuar Dragão verde' }))
    })
    expect(aoAbrir.mock.calls[0]?.[0]).toBe('d0')
  })

  test('"Tirar daqui" some na hora, volta com "Trazer de volta" e nada é apagado', async () => {
    const { aoTirar } = galeria()
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Gato herói' }))
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: /^Tirar daqui/ }),
    )
    expect(screen.queryByRole('button', { name: 'Opções de Gato herói' }) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Trazer de volta' }))
    expect(screen.queryByRole('button', { name: 'Opções de Gato herói' }) !== null).toBe(true)
    expect(aoTirar).not.toHaveBeenCalled()
  })

  test('a falha diz que nada se perdeu e deixa tentar; vazia mostra a primeira vez', () => {
    const aoTentar = mock(() => {})
    galeria({ itens: [], falhou: true, aoTentar })
    expect(screen.queryByText('Seus desenhos não vieram agora.') !== null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(aoTentar).toHaveBeenCalledTimes(1)
    cleanup()
    galeria({ itens: [] })
    expect(screen.queryByText('Primeira vez') !== null).toBe(true)
  })
})

describe('a janela do nome', () => {
  test('nome repetido avisa, sugere parecidos e só guarda um livre', () => {
    const aoGuardar = mock((_nome: string) => {})
    render(
      <JanelaDoNome
        ferramenta="pinta"
        titulo="Que nome ele vai ter?"
        figura={null}
        tema="personagem"
        usados={['Bigode']}
        botao="Criar"
        aoFechar={() => {}}
        aoGuardar={aoGuardar}
      />,
    )
    const campo = screen.getByLabelText('Ou do seu jeito') as HTMLInputElement
    fireEvent.change(campo, { target: { value: 'bigode' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar' }))
    expect(screen.getByRole('alert').textContent).toContain('Você já tem um desenho com esse nome')
    expect(aoGuardar).not.toHaveBeenCalled()
    const sugestao = within(screen.getByRole('group', { name: 'Sugestões de nome' })).getAllByRole(
      'button',
    )[0]
    if (!sugestao) throw new Error('sem sugestão')
    fireEvent.click(sugestao)
    fireEvent.click(screen.getByRole('button', { name: 'Criar' }))
    expect(aoGuardar).toHaveBeenCalledWith(campo.value)
    fireEvent.change(campo, { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar' }))
    expect(screen.getByRole('alert').textContent).toContain('Escreva ou escolha um nome.')
  })
})
