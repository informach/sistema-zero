import { describe, expect, test } from 'bun:test'
import { Lightbulb } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  Alternativas,
  Folha,
  LegendaDoPlano,
  NotasDaProva,
  Pilulas,
  PlanoDaProva,
  Teclas,
  Topico,
  TrechosFeitos,
} from '../../src/kids/jogo'

const nada = () => {}
const duas = [
  { id: 'a', letra: 'A', rotulo: 'A: 9', conteudo: '9', escolhida: true },
  { id: 'c', letra: 'C', rotulo: 'C: 13', conteudo: '13', riscada: true },
]

describe('as peças da prova', () => {
  test('a alternativa diz a letra e o texto, e a escolhida fica marcada', () => {
    const tela = html(<Alternativas itens={duas} onEscolher={nada} />)
    expect(tela).toContain('aria-label="Alternativas"')
    expect(tela).toMatch(/aria-label="A: 9" aria-pressed="true"/)
    expect(tela).toContain('aria-label="C: 13, riscada"')
    // Riscar só existe quando a faixa tem.
    expect(tela).not.toContain('Riscar a')
  })

  test('riscar tem um botão por alternativa, menos em "Deixar em branco"', () => {
    const tela = html(
      <Alternativas
        itens={[...duas, { id: 'blank', rotulo: 'Deixar em branco', conteudo: 'Deixar em branco' }]}
        onEscolher={nada}
        onRiscar={nada}
      />,
    )
    expect(tela).toContain('aria-label="Riscar a A"')
    expect(tela).toContain('aria-label="Desfazer o risco da C"')
    expect(tela.match(/kz-alternativa__risco/g)?.length).toBe(2)
  })

  test('na correção a mesma lista não tem botão, e a resposta tem cor e desenho', () => {
    const tela = html(
      <Alternativas
        itens={[
          { ...duas[0]!, rotulo: 'A: 9 (certa)', resposta: 'certa' },
          { ...duas[1]!, rotulo: 'C: 13 (sua)', resposta: 'quase' },
        ]}
      />,
    )
    expect(tela).not.toContain('<button')
    expect(tela).toMatch(/<li aria-label="A: 9 \(certa\)"[^>]*data-resposta="certa"/)
    expect(tela.match(/kz-alternativa__marca/g)?.length).toBe(2)
  })

  test('o plano conta as questões pela prova inteira, não pelo trecho', () => {
    const questao = (numero: number) =>
      ({ numero, estado: 'livre', rotulo: `Questão ${numero}, sem resposta` }) as const
    const plano = (
      <PlanoDaProva
        rotulo="As 4 questões"
        trechos={[
          { nome: 'Trecho 1', questoes: [questao(1), questao(2)] },
          {
            nome: 'Trecho 2',
            lado: '38 min',
            questoes: [questao(3), { ...questao(4), atual: true }],
          },
        ]}
      />
    )
    const tela = html(plano)
    expect(tela).toContain('Trecho 2')
    expect(tela).toMatch(/aria-label="Questão 4, sem resposta" aria-current="step"/)
    // Sem para onde ir, as questões só mostram.
    expect(tela.match(/disabled=""/g)?.length).toBe(4)
  })

  test('conferida, marcada e as notas não dependem só da cor', () => {
    const legenda = html(
      <LegendaDoPlano
        itens={[
          { estado: 'respondida', nome: 'Respondida' },
          { estado: 'conferida', nome: 'Conferi' },
          { estado: 'marcada', nome: 'Vou verificar' },
        ]}
      />,
    )
    expect(legenda.match(/<svg/g)?.length).toBe(2)
    const notas = html(
      <NotasDaProva
        notas={[
          { numero: 1, certa: true, rotulo: 'Questão 1, certa' },
          { numero: 2, certa: false, rotulo: 'Questão 2, para treinar' },
          { numero: 3, certa: null, rotulo: 'Questão 3' },
        ]}
        abrir={nada}
      />,
    )
    expect(notas).toContain('data-resposta="certa"')
    expect(notas).toContain('data-resposta="quase"')
    expect(notas.match(/<svg/g)?.length).toBe(2)
  })

  test('as pílulas e as teclas têm nome de grupo', () => {
    const pilulas = html(
      <Pilulas
        titulo="Conferi por"
        apoio="(opcional)"
        itens={[
          { id: 'inverse', nome: 'Fiz a conta de volta' },
          { id: 'estimate', nome: 'Estimei' },
        ]}
        valor="estimate"
        onEscolher={nada}
      />,
    )
    expect(pilulas).toContain('role="group" aria-label="Conferi por"')
    expect(pilulas).toMatch(/aria-pressed="true"[^>]*>Estimei/)
    const teclas = html(
      <Teclas
        rotulo="Teclado de números"
        colunas={3}
        teclas={[
          { id: 'apagar', rotulo: 'Apagar o último número', conteudo: 'Apagar', tipo: 'palavra' },
        ]}
        onTecla={nada}
      />,
    )
    expect(teclas).toContain('--kz-colunas:3')
    expect(teclas).toContain('aria-label="Apagar o último número"')
  })

  test('a folha com título é uma região com nome', () => {
    expect(html(<Folha titulo="Vale treinar">x</Folha>)).toMatch(
      /<section aria-labelledby="([^"]+)"[^>]*><h2 id="\1" class="kz-nome">Vale treinar/,
    )
    expect(html(<Folha>x</Folha>)).toMatch(/^<div/)
    expect(
      html(
        <Topico icone={Lightbulb} cor="amarelo" titulo="Como pensar">
          <p>Tire 5 dos dois lados.</p>
        </Topico>,
      ),
    ).toContain('<b class="kz-nome">Como pensar</b>')
    expect(html(<TrechosFeitos feitos={1} total={3} />).match(/data-feito/g)?.length).toBe(1)
  })
})
