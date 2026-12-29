import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { AcoesDaAtividade } from '@sistemazero/member-shell/components/atividade/acoes'
import {
  EstadoDoEnvio,
  JanelaDeEnviado,
  JanelaDeEnvio,
  ResultadoDoProjeto,
} from '@sistemazero/member-shell/components/atividade/enviar'
import { OutraVersao } from '@sistemazero/member-shell/components/atividade/outra-versao'
import {
  type LessonPlayerContextValue,
  LessonPlayerProvider,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { Gamepad2, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { KidsLessonCopy } from '@/components/kids/kids-lesson-copy'

/** O que o Estúdio, o Pinta e o Molda têm em comum dentro da aula. */
afterEach(cleanup)

function naAula(creatorBand: AgeBand | null, tela: ReactNode) {
  const player = {
    lessonId: 'aula',
    courseSlug: 'curso',
    viewerId: 'perfil',
    creatorBand,
  } as LessonPlayerContextValue
  const dentro = (
    <KidsLessonCopy>
      <LessonPlayerProvider value={player}>{tela}</LessonPlayerProvider>
    </KidsLessonCopy>
  )
  return render(
    creatorBand ? (
      <PecasDoKids chamarAdulto={() => <button type="button">Chamar um adulto</button>}>
        {dentro}
      </PecasDoKids>
    ) : (
      dentro
    ),
  )
}

const nada = () => {}

describe('a outra versão', () => {
  function abrir(
    band: AgeBand | null,
    carregar = async () => ({
      daqui: { quando: new Date(2026, 11, 20, 15, 20).getTime(), capa: null },
      outra: { quando: null, capa: 'data:image/png;base64,AAAA' },
    }),
  ) {
    const onTrocar = mock(nada)
    const onFechar = mock(nada)
    const view = naAula(
      band,
      <OutraVersao
        coisa="jogo"
        icone={Gamepad2}
        carregar={carregar}
        trocando={false}
        aviso={null}
        onTrocar={onTrocar}
        onFechar={onFechar}
      />,
    )
    return { view, chamadas: () => [onFechar.mock.calls.length, onTrocar.mock.calls.length] }
  }

  test('no Explorador, usar o daqui só fecha; usar o outro troca as versões de lugar', async () => {
    const { view, chamadas } = abrir('explorador')
    await waitFor(() => expect(view.queryByText(/às 15h20/) !== null).toBe(true))
    expect(view.getByText('Este jogo mudou em outro computador') !== null).toBe(true)
    fireEvent.click(view.getByRole('button', { name: 'Usar este' }))
    expect(chamadas()).toEqual([1, 0])
    fireEvent.click(view.getByRole('button', { name: /O outro/ }))
    fireEvent.click(view.getByRole('button', { name: 'Usar este' }))
    expect(chamadas()).toEqual([1, 1])
  })

  test('do Construtor em diante, o outro já vem marcado e o botão diz Trazer', () => {
    const { view, chamadas } = abrir('construtor')
    expect(view.getByText('Trazer a outra versão?') !== null).toBe(true)
    expect(view.getByRole('button', { name: /O outro/ }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(view.getByRole('button', { name: 'Trazer' }))
    expect(chamadas()).toEqual([0, 1])
  })

  test('sem conseguir ler a data, a escolha continua valendo', () => {
    const { view } = abrir('faisca', async () => {
      throw new Error('sem leitura')
    })
    expect(view.getByText('Qual destes é o seu?') !== null).toBe(true)
    expect(view.getByRole('button', { name: 'Este' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(view.getByRole('button', { name: 'Este outro' }))
    expect(view.getByRole('button', { name: 'Este outro' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(view.getByRole('button', { name: 'É este' }) !== null).toBe(true)
    expect(view.getByRole('button', { name: 'Chamar um adulto' }) !== null).toBe(true)
  })

  test('a janela de versões usa a largura da proposta de cada faixa', () => {
    for (const faixa of [
      'faisca',
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ] as const) {
      const { view } = abrir(faixa)
      expect(view.getByRole('dialog').classList.contains('kz-janela--larga')).toBe(
        !['faisca', 'explorador', 'construtor'].includes(faixa),
      )
      view.unmount()
    }
  })

  test('fora do Kids, a pergunta de sempre', () => {
    const { view, chamadas } = abrir(null)
    fireEvent.click(view.getByRole('button', { name: 'Cancelar' }))
    fireEvent.click(view.getByRole('button', { name: 'Trazer' }))
    expect(chamadas()).toEqual([1, 1])
  })
})

describe('enviar para a equipe', () => {
  const recado = {
    id: 'recado-da-aula',
    pergunta: 'Como foi montar o seu jogo?',
    exemplo: 'Se quiser, conte o que achou da brincadeira.',
    texto: '',
    maximo: 10,
    onMudar: mock((_: string) => {}),
    onFalado: mock((_: boolean) => {}),
    onOcupado: nada,
    voz: null,
  }
  const janela = (onEnviar: () => void, onFechar: () => void, capa: string | null = null) => (
    <JanelaDeEnvio
      titulo="Enviar o seu projeto?"
      frases={['A equipe vai receber o seu projeto do jeito que está agora.']}
      rotulo="Enviar"
      recado={recado}
      capa={async () => capa}
      igualAoComeco={{ frase: 'Ele ainda está igual ao começo.', voltar: true }}
      testes={null}
      enviando={false}
      parado={false}
      onEnviar={onEnviar}
      onFechar={onFechar}
    />
  )

  test('no Kids: a figura do jogo, o recado com limite, Enviar primeiro e "Voltar e mudar"', async () => {
    const onEnviar = mock(nada)
    const onFechar = mock(nada)
    const view = naAula('explorador', janela(onEnviar, onFechar, 'data:image/png;base64,AAAA'))
    await waitFor(() => expect(view.baseElement.querySelector('.kz-foto img') !== null).toBe(true))
    const caixa = view.getByLabelText('Como foi montar o seu jogo? (opcional)')
    expect(caixa.id).toBe('recado-da-aula')
    fireEvent.change(caixa, { target: { value: 'foi muito legal' } })
    expect(recado.onMudar.mock.calls.at(-1)).toEqual(['foi muito '])
    const nomes = view.getAllByRole('button').map((b) => b.textContent)
    expect(nomes.indexOf('Enviar')).toBeLessThan(nomes.indexOf('Agora não'))
    fireEvent.click(view.getByRole('button', { name: 'Enviar' }))
    fireEvent.click(view.getByRole('button', { name: 'Voltar e mudar' }))
    expect([onEnviar.mock.calls.length, onFechar.mock.calls.length]).toEqual([1, 1])
  })

  test('fora do Kids: o mesmo recado, com Cancelar', () => {
    const onFechar = mock(nada)
    const view = naAula(null, janela(nada, onFechar))
    fireEvent.click(view.getByRole('button', { name: 'Cancelar' }))
    expect(onFechar).toHaveBeenCalledTimes(1)
    expect(view.queryByRole('button', { name: 'Agora não' }) === null).toBe(true)
  })
})

describe('o que aconteceu com o envio', () => {
  const estado = (props: Partial<Parameters<typeof EstadoDoEnvio>[0]>) => (
    <EstadoDoEnvio enviado={false} frase="Envie o seu projeto." onTentar={nada} {...props} />
  )
  const FALHA = { frase: 'Não foi possível enviar o projeto. Tente de novo.', guardado: true }

  test('não foi: o trabalho está guardado, tentar de novo e, até o Explorador, um adulto', () => {
    const onTentar = mock(nada)
    const view = naAula('explorador', estado({ falha: FALHA, onTentar }))
    expect(view.getByRole('alert').textContent).toContain(
      'Não foi possível enviar o projeto. Ele está guardado aqui. Nada se perdeu.',
    )
    fireEvent.click(view.getByRole('button', { name: 'Tentar de novo' }))
    expect(onTentar).toHaveBeenCalledTimes(1)
    expect(view.queryByRole('button', { name: 'Chamar um adulto' }) !== null).toBe(true)
    cleanup()
    const maior = naAula('inventor', estado({ falha: FALHA }))
    expect(maior.queryByRole('button', { name: 'Chamar um adulto' }) === null).toBe(true)
  })

  test('sem o trabalho guardado, não promete que está', () => {
    const view = naAula(
      'explorador',
      estado({ falha: { frase: 'Seu projeto está muito grande para enviar.', guardado: false } }),
    )
    expect(view.getByRole('alert').textContent).toBe('Seu projeto está muito grande para enviar.')
  })

  test('antes do envio, a Faísca e o Explorador não recebem frase, só o motivo de não dar para enviar', () => {
    const frase = 'Continue construindo.'
    expect(naAula('explorador', estado({ frase })).queryByText(frase) === null).toBe(true)
    cleanup()
    expect(naAula('construtor', estado({ frase })).queryByText(frase) === null).toBe(false)
    cleanup()
    const motivo = 'Aqui o desenho não é enviado.'
    expect(naAula('faisca', estado({ semEnvio: motivo })).queryByText(motivo) === null).toBe(false)
  })

  test('na tela toda, só aparece o que aconteceu', () => {
    const view = naAula('construtor', estado({ cheia: true }))
    expect(view.queryByText('Envie o seu projeto.') === null).toBe(true)
    cleanup()
    const foi = naAula(
      'construtor',
      estado({ cheia: true, enviado: true, frase: 'Projeto enviado!' }),
    )
    expect(foi.getByRole('status').textContent).toContain('Projeto enviado!')
  })
})

test('os botões: Reduzir na tela toda, e enviar some na parte que não se envia', () => {
  const recomecar = mock(nada)
  const botoes = (cheia: boolean, enviar: Parameters<typeof AcoesDaAtividade>[0]['enviar']) => (
    <AcoesDaAtividade
      cheia={cheia}
      outras={[false, { rotulo: 'Recomeçar', icone: RotateCcw, onClick: recomecar }]}
      ampliar={{ onClick: nada }}
      enviar={enviar}
    />
  )
  const view = naAula('explorador', botoes(true, null))
  expect(view.getAllByRole('button').map((b) => b.textContent)).toEqual(['Recomeçar', 'Reduzir'])
  fireEvent.click(view.getByRole('button', { name: 'Recomeçar' }))
  expect(recomecar).toHaveBeenCalledTimes(1)
  cleanup()
  const enviar = {
    rotulo: 'Enviar meu projeto',
    enviando: false,
    parada: false,
    onClick: nada,
  }
  const fora = naAula(null, botoes(false, enviar))
  expect(fora.getAllByRole('button').map((b) => b.textContent)).toEqual([
    'Recomeçar',
    'Expandir',
    'Enviar meu projeto',
  ])
})

test('"Seu jogo foi!" só oferece Compartilhar onde a aula deixa', () => {
  const onCompartilhar = mock(nada)
  const view = naAula(
    'explorador',
    <JanelaDeEnviado titulo="Seu jogo foi!" onCompartilhar={onCompartilhar} onFechar={nada} />,
  )
  fireEvent.click(view.getByRole('button', { name: 'Compartilhar' }))
  expect(onCompartilhar).toHaveBeenCalledTimes(1)
  cleanup()
  const outra = naAula('explorador', <JanelaDeEnviado titulo="Seu jogo foi!" onFechar={nada} />)
  expect(outra.queryByRole('button', { name: 'Compartilhar' }) === null).toBe(true)
  expect(outra.getByRole('button', { name: 'Continuar a aula' }) !== null).toBe(true)
})

describe('resultado do projeto na aula', () => {
  for (const faixa of ['faisca', 'explorador', 'construtor'] as const) {
    test(`uma entrega guardada pode ser repetida no ${faixa}`, () => {
      const onEnviar = mock(nada)
      const onVoltar = mock(nada)
      const tela = naAula(
        faixa,
        <ResultadoDoProjeto
          falhou
          quando={null}
          capa={async () => null}
          onVoltar={onVoltar}
          onEnviar={onEnviar}
          onCompartilhar={nada}
        />,
      )
      expect(
        document.activeElement ===
          tela.getByRole('region', { name: 'Não foi possível enviar o projeto' }),
      ).toBe(true)
      expect(tela.queryByRole('button', { name: 'Compartilhar' })).toBeNull()
      expect(Boolean(tela.queryByRole('button', { name: 'Chamar um adulto' }))).toBe(
        faixa !== 'construtor',
      )
      fireEvent.click(tela.getByRole('button', { name: 'Tentar de novo' }))
      expect(onEnviar).toHaveBeenCalledTimes(1)
      fireEvent.click(tela.getByRole('button', { name: 'Voltar ao editor' }))
      expect(onVoltar).toHaveBeenCalledTimes(1)
    })
  }
  test('Compartilhar só aparece na aula que oferece a ação e a capa vem do projeto', async () => {
    const onCompartilhar = mock(nada)
    const props = {
      falhou: false,
      quando: '2026-12-24T18:20:00.000Z',
      capa: async () => '/capa.png',
      onVoltar: nada,
      onEnviar: nada,
    }
    const tela = naAula(
      'inventor',
      <ResultadoDoProjeto {...props} onCompartilhar={onCompartilhar} />,
    )
    expect(tela.getByRole('heading').textContent).toBe('Projeto enviado!')
    await waitFor(() => expect(tela.container.querySelector('img[src="/capa.png"]')).toBeTruthy())
    fireEvent.click(tela.getByRole('button', { name: 'Compartilhar' }))
    expect(onCompartilhar).toHaveBeenCalledTimes(1)
    tela.unmount()
    const semMural = naAula('realizador', <ResultadoDoProjeto {...props} />)
    await waitFor(() =>
      expect(semMural.container.querySelector('img[src="/capa.png"]')).toBeTruthy(),
    )
    expect(semMural.queryByRole('button', { name: 'Compartilhar' })).toBeNull()
    expect(semMural.getByRole('button', { name: 'Enviar de novo' })).toBeTruthy()
  })
})
