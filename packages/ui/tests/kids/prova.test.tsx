import { describe, expect, test } from 'bun:test'
import { Lightbulb } from 'lucide-react'
import { isValidElement, type ReactNode } from 'react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import { Abas } from '../../src/kids'
import {
  Alternativas,
  BarrasDeValor,
  ComATurma,
  ComPlano,
  FestaDaProva,
  FiguraParaRiscar,
  Folha,
  LegendaDoPlano,
  NotasDaProva,
  NotasPeloCriterio,
  OndeEsta,
  Palco,
  PapelDeDesenho,
  PeDoJogo,
  Pilha,
  Pilulas,
  PlanoDaProva,
  Teclas,
  Topico,
  TrechosFeitos,
  ValorParaMexer,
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

  test('a lista que mostra só algumas abre a questão certa da prova', () => {
    const abertas: number[] = []
    const plano = PlanoDaProva({
      abrir: (indice) => abertas.push(indice),
      trechos: [
        {
          questoes: [
            { numero: 3, posicao: 2, estado: 'pulada', rotulo: 'Questão 3, pulada' },
            { numero: 9, posicao: 8, estado: 'livre', rotulo: 'Questão 9, sem resposta' },
          ],
        },
      ],
    })
    const tocar = (no: ReactNode): void => {
      if (Array.isArray(no)) for (const filho of no) tocar(filho)
      if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(no)) return
      if (no.type === 'button') no.props.onClick?.()
      tocar(no.props.children)
    }
    tocar(plano)
    expect(abertas).toEqual([2, 8])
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

  test('o "=" da calculadora ocupa a linha inteira', () => {
    const teclas = html(
      <Teclas
        rotulo="Calculadora"
        colunas={5}
        onTecla={() => {}}
        teclas={[
          { id: '1', rotulo: '1', conteudo: '1' },
          { id: '=', rotulo: 'igual', conteudo: '=', larga: true },
        ]}
      />,
    )
    expect(teclas.match(/data-larga/g)).toHaveLength(1)
    expect(teclas).toMatch(/aria-label="igual"[^>]*data-larga/)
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

  test('as folhas sem título e sem nome não viram região', () => {
    expect(html(<Pilha>figura</Pilha>)).toStartWith('<div')
    expect(html(<Pilha aria-label="O enunciado em partes">partes</Pilha>)).toStartWith(
      '<section aria-label="O enunciado em partes"',
    )
  })

  test('o plano ao lado só existe quando a tela tem plano', () => {
    expect(html(<ComPlano>palco</ComPlano>)).toBe('palco')
    const tela = html(<ComPlano plano="questões">palco</ComPlano>)
    expect(tela).toContain('<aside class="kz-carta kz-plano-ao-lado" aria-label="Plano da prova">')
  })

  test('onde a pessoa está vem escrito, e a barrinha diz a mesma coisa', () => {
    const tela = html(
      <OndeEsta feito={7} total={15} barrinha>
        Questão 7 de 15
      </OndeEsta>,
    )
    expect(tela).toContain('<b>Questão 7 de 15</b>')
    expect(tela).toMatch(/role="progressbar" aria-label="Questão 7 de 15"[^>]*aria-valuenow="7"/)
  })

  test('a figura só recebe o lápis quando dá para riscar', () => {
    expect(html(<FiguraParaRiscar>figura</FiguraParaRiscar>)).not.toContain('<svg')
    const parada = html(<FiguraParaRiscar onRisco={nada}>figura</FiguraParaRiscar>)
    expect(parada).toContain('data-rabisco="desligado"')
    const ligada = html(
      <FiguraParaRiscar riscando riscos={[[[1, 2]]]} onRisco={nada}>
        figura
      </FiguraParaRiscar>,
    )
    expect(ligada).toContain('data-rabisco="ligado"')
    expect(ligada).toContain('d="M1 2 l0.1 0"')
  })

  test('o desenho guardado aparece no papel e fecha o lápis', () => {
    const papel = { rotulo: 'Área para desenhar', largura: 640, altura: 400, onRisco: nada }
    expect(html(<PapelDeDesenho {...papel} riscos={[]} />)).toContain('data-rabisco="ligado"')
    const guardado = html(
      <PapelDeDesenho {...papel} riscos={[]} guardado={{ src: '/d.png', nome: 'O desenho' }} />,
    )
    expect(guardado).toContain('alt="O desenho"')
    expect(guardado).toContain('data-rabisco="desligado"')
  })

  test('a nota pelo critério é botão só para quem se dá a nota', () => {
    const itens = [
      { id: '10', nota: '10', texto: 'Mostrou por que vale sempre', rotulo: 'Me dou 10' },
      { id: '0', nota: '0', texto: 'Em branco', rotulo: 'Me dou 0' },
    ]
    expect(html(<NotasPeloCriterio itens={itens} />)).not.toContain('<button')
    const tela = html(<NotasPeloCriterio itens={itens} escolhida="10" onEscolher={nada} />)
    expect(tela).toMatch(/aria-label="Me dou 10" aria-pressed="true"/)
    expect(tela).toMatch(/aria-label="Me dou 0" aria-pressed="false"/)
  })

  test('o valor para mexer tem nome, e a barra tem o número escrito', () => {
    const tela = html(<ValorParaMexer rotulo="Caixas" valor={3} de={1} ate={9} onMexer={nada} />)
    expect(tela).toMatch(/type="range" aria-label="Caixas" min="1" max="9"/)
    expect(tela).toContain('<b>3</b>')
    expect(
      html(<BarrasDeValor itens={[{ nome: 'Previsão', valor: '12', parte: 0.5, cor: 'azul' }]} />),
    ).toContain('<b>12</b>')
  })

  test('a aba do item diz o estado dele', () => {
    const tela = html(
      <Abas
        rotulo="Itens"
        abas={[{ id: 'a', nome: 'Item a', dito: 'Item a: falta' }]}
        aberta="a"
        onAbrir={nada}
      />,
    )
    expect(tela).toMatch(/role="tab" aria-label="Item a: falta" aria-selected="true"/)
  })

  test('no celular as pausas empilham os botões', () => {
    expect(html(<PeDoJogo emPilha>pé</PeDoJogo>)).toContain('data-em-pilha="true"')
    expect(html(<Palco noChao>turma</Palco>)).toContain('data-no-chao="true"')
    expect(html(<ComATurma turma="turma">folha</ComATurma>)).toContain('folhaturma')
    expect(
      html(<FestaDaProva cena="cena" titulo="Você entregou o simulado" conta="Acertou 9 de 15" />),
    ).toContain('Acertou 9 de 15')
  })
})
