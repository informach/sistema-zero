import { describe, expect, it } from 'bun:test'
import {
  arrumacaoAoVivo,
  buildCenaArrumarRuntime,
  mesmaArrumacao,
  readCenaArrumado,
  separarArrumacao,
} from '../arrumacaoAoVivo'
import { cenaVivaRuntimeSource } from '../runtime'
import { codigoDoJogo } from '../stageRequests'

const jogo = (cabecalho: string[], andar = 1, topo = '') =>
  `${topo}SZCenaViva.runProject(function __szProjectRun() {
  // Ao iniciar
  SZCenaViva.cena({
${cabecalho.map((linha) => `    ${linha}`).join('\n')}
    roteiros: [
      {
        quando: "comecar",
        quem: "pronta:gato",
        com: [],
        fazer: function (eu) {
          eu.andar("direita", ${andar});
        },
      },
    ],
  });
});
`
const GATO = ['elenco: [', '  { quem: "pronta:gato", coluna: 1, linha: 2 },', '],']
const PRAIA = ['palco: "2d",', 'inicio: "pronta:praia",', ...GATO]

describe('arrumar o palco sem recarregar a prévia', () => {
  it('separa a arrumação dos programas', () => {
    const partes = separarArrumacao(jogo(PRAIA))
    expect(partes?.arrumacao).toEqual({
      inicio: 'pronta:praia',
      escolhido: '',
      elenco: [{ quem: 'pronta:gato', coluna: 1, linha: 2 }],
    })
  })

  it('sabe quando só os programas mudaram e o que não muda o jogo', () => {
    const outraCasa = PRAIA.map((linha) => linha.replace('coluna: 1', 'coluna: 2'))
    expect(mesmaArrumacao(jogo(PRAIA), jogo(PRAIA, 3))).toBe(true)
    expect(mesmaArrumacao(jogo(PRAIA), jogo(outraCasa))).toBe(false)
    expect(mesmaArrumacao('alert(1)', 'alert(1)')).toBe(false)
    const escolhido = [...PRAIA.slice(0, 2), 'escolhido: "pronta:gato",', ...GATO]
    expect(codigoDoJogo(jogo(escolhido, 1, '// Meu jogo\n\n'))).toBe(codigoDoJogo(jogo(PRAIA)))
    expect(codigoDoJogo(jogo(PRAIA, 3)) === codigoDoJogo(jogo(PRAIA))).toBe(false)
  })

  it('casa, escolhido, cenário e personagem novo são só arrumação, com o desvio das linhas', () => {
    const novo = jogo(
      [
        'palco: "2d",',
        'inicio: "pronta:noite",',
        'escolhido: "pronta:estrela",',
        'fora: ["pronta:lagoa"],',
        'elenco: [',
        '  { quem: "pronta:gato", coluna: 4, linha: 0 },',
        '  { quem: "pronta:estrela", coluna: 2, linha: 1, auto: true },',
        '],',
      ],
      1,
      '// Gerado pelo Sistema Zero Studio\n\n',
    )
    const mudanca = arrumacaoAoVivo(jogo(PRAIA), novo)
    expect(mudanca?.arrumacao.inicio).toBe('pronta:noite')
    expect(mudanca?.arrumacao.elenco).toHaveLength(2)
    expect(mudanca?.desvio).toBe(5)
  })

  it('programa, palco ou código fora do formato recarregam', () => {
    expect(arrumacaoAoVivo(jogo(PRAIA), jogo(PRAIA, 2))).toBeNull()
    expect(arrumacaoAoVivo(jogo(PRAIA), jogo(['palco: "3d",', ...PRAIA.slice(1)]))).toBeNull()
    expect(separarArrumacao('SZCenaViva.cena({ palco: "2d" })')).toBeNull()
    expect(separarArrumacao(jogo([...PRAIA, 'extra: 1,']))).toBeNull()
  })

  it('na mesa 3D, um personagem pronto que o documento não trouxe recarrega; tirar não', () => {
    const mesa = (elenco: string[]) => jogo(['palco: "3d",', 'inicio: "pronta:praia",', ...elenco])
    const dois = [
      GATO[0] ?? '',
      GATO[1] ?? '',
      '  { quem: "pronta:cachorro", coluna: 3, linha: 2 },',
      '],',
    ]
    expect(arrumacaoAoVivo(mesa(GATO), mesa(dois))).toBeNull()
    expect(arrumacaoAoVivo(mesa(dois), mesa(GATO))).not.toBeNull()
    // Desfazer o tirar: o documento refeito ainda leva o modelo de quem saiu.
    expect(arrumacaoAoVivo(mesa(GATO), mesa(dois), mesa(dois))).not.toBeNull()
  })

  it('o palco aberto refaz a cena com a arrumação e continua com ela no Rodar', () => {
    const ouvintes: ((evento: unknown) => void)[] = []
    const mandadas: unknown[] = []
    const linhas: number[][] = []
    const parent = { postMessage: (dado: unknown) => mandadas.push(dado) }
    const janela: any = {
      parent,
      addEventListener: (tipo: string, ouvinte: (evento: unknown) => void) => {
        if (tipo === 'message') ouvintes.push(ouvinte)
      },
      removeEventListener: () => undefined,
      __szCenaVivaPassos: (acesas: number[]) => linhas.push(acesas),
    }
    const rodar = (codigo: string) =>
      new Function('window', `var SZCenaViva = window.SZCenaViva;${codigo}`)(janela)
    rodar(cenaVivaRuntimeSource)
    rodar(buildCenaArrumarRuntime('https://estudio.example'))
    janela.SZCenaViva.__palco = '2d'
    rodar(jogo(PRAIA))
    const novo = jogo([
      ...PRAIA.slice(0, 3),
      '  { quem: "pronta:gato", coluna: 4, linha: 0 },',
      '],',
    ])
    const mudanca = arrumacaoAoVivo(jogo(PRAIA), novo)
    for (const ouvinte of ouvintes)
      ouvinte({
        source: parent,
        data: { type: 'sz:cena-viva-arrumar', id: 7, parado: true, ...mudanca, desvio: 3 },
      })
    const gato = () => janela.SZCenaViva.estado().personagens[0]
    expect(gato()).toMatchObject({ quem: 'pronta:gato', coluna: 4, linha: 0 })
    expect(mandadas.map(readCenaArrumado)).toEqual([7])
    janela.SZCenaViva.restart()
    expect(gato()).toMatchObject({ coluna: 4, linha: 0 })
    janela.__szCenaVivaPassos([10])
    expect(linhas.at(-1)).toEqual([13])
    janela.SZCenaViva.disposeAll()
  })
})
