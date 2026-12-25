import { describe, expect, test } from 'bun:test'
import { Lightbulb } from 'lucide-react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Botao, BotaoComFigura } from '../../src/kids/botao'
import { emTexto, iconeDeTexto, type Jogo, TelaDeUmJogo, telaDoJogo } from '../../src/kids/moldura'

/** O que só muda na escrita: a barra no fim da etiqueta, o apóstrofo e a imagem que o React adianta. */
const igual = (texto: string) =>
  texto
    .replace(/^(<link rel="preload"[^>]*>)+/, '')
    .replaceAll(/><\/(path|circle|rect|line)>/g, '/>')
    .replaceAll('&#x27;', "'")

const JOGO: Jogo = {
  onde: { materia: 'computacao', faixa: 'Inventor', nivel: 'Básico' },
  nome: 'Um placar confiável',
  voltar: { liga: { 'data-go': 'map' }, rotulo: 'Voltar ao mapa' },
  rodadas: {
    feitas: [true, false, false],
    agora: 2,
    abrir: (rodada) => ({ 'data-go': `rodada:${rodada}` }),
    fechada: (rodada) => rodada === 3,
  },
  apoios: [
    {
      liga: { 'data-go': 'exemplo' },
      nome: 'Ver exemplo',
      nomeNoPe: 'Exemplo',
      papel: 'outro',
      icone: 'ver',
    },
  ],
  adulto: { liga: { 'data-go': 'adult' } },
  fala: {
    zappy: '/zappy.png',
    pergunta: 'Quanto é <b>2 &gt; 1</b>?',
    resposta: { tipo: 'quase', texto: 'Quase! <i>Olhe de novo.</i>' },
    ouvir: { liga: { 'data-go': 'listen' }, estado: 'falando' },
  },
  lugar: 'feira',
  palco: '<div class="arena"><button type="button">Peça</button></div>',
  dica: { liga: { 'data-go': 'hint' }, nome: 'Dica', acao: 'dica', aberto: true },
  botoes: [
    { liga: { 'data-go': 'reset' }, nome: 'Recomeçar', acao: 'recomecar', desligado: true },
    {
      liga: { 'data-go': 'journal' },
      nome: 'Diário',
      papel: 'outro',
      icone: { corpo: '<path d="M1 1h2"/>' },
    },
  ],
  acao: { liga: { 'data-go': 'check' }, nome: 'Testar', papel: 'terminar' },
}

describe('em texto', () => {
  test('a tela de um jogo sai igual à do React', () => {
    expect(igual(telaDoJogo(JOGO))).toBe(igual(renderToStaticMarkup(<TelaDeUmJogo {...JOGO} />)))
  })

  test('escreve o que vem de fora sem deixar virar etiqueta', () => {
    const nome = '<img src=x onerror="alert(1)"> & cia'
    expect(emTexto(<Botao papel="outro">{nome}</Botao>)).toContain(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; cia',
    )
    expect(emTexto(<BotaoComFigura acao="dica" data-go={'"><b>'} />)).toContain(
      'data-go="&quot;&gt;&lt;b&gt;"',
    )
  })

  test('o desenho do próprio jogo vira ícone das peças, com o mesmo tamanho dos outros', () => {
    const Do = iconeDeTexto('<path d="M3 3h18"/>')
    expect(iconeDeTexto('<path d="M3 3h18"/>')).toBe(Do)
    const [jogo, lucide] = [Do, Lightbulb].map((icone) =>
      emTexto(
        <BotaoComFigura icone={icone} cor="azul">
          Olhar
        </BotaoComFigura>,
      ),
    )
    expect(jogo).toContain('<path d="M3 3h18"/>')
    const semMiolo = (texto = '') =>
      texto.replace(/<svg[^>]*stroke-width="([^"]+)"[^>]*>.*<\/svg>/, 'svg $1')
    expect(semMiolo(jogo)).toBe(semMiolo(lucide))
  })
})
