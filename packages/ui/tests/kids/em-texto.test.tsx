import { describe, expect, test } from 'bun:test'
import { Lightbulb } from 'lucide-react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Botao, BotaoComFigura } from '../../src/kids/botao'
import {
  emTexto,
  iconeDeTexto,
  type Jogo,
  janelaDoJogo,
  TelaDeUmJogo,
  TITULO_DA_JANELA,
  telaDoJogo,
} from '../../src/kids/moldura'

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

  test('a abertura troca o palco pelo convite, as rodadas e a telinha, com um botão só', () => {
    const jogo: Jogo = {
      ...JOGO,
      apoios: undefined,
      palco: undefined,
      dica: undefined,
      botoes: undefined,
      acao: undefined,
      abertura: {
        nomes: ['Experimentar', 'O que mudou?', 'Desafio'],
        telinha: {
          palco: '<div class="mesa"></div>',
          legenda: 'Toque na maçã.',
          deNovo: { 'data-go': 'again' },
        },
        chamando: true,
        mao: '<svg data-mao=""></svg>',
        acao: {
          liga: { 'data-go': 'start' },
          nome: 'Vamos!',
          papel: 'seguir',
        },
      },
    }
    const abertura = telaDoJogo(jogo)
    expect(igual(abertura)).toBe(igual(renderToStaticMarkup(<TelaDeUmJogo {...jogo} />)))
    expect(abertura).toContain('São 3 rodadas')
    expect(abertura).toContain('data-go="again"')
    expect(abertura).toContain('<svg data-mao="">')
    expect(abertura).toContain('<div class="mesa">')
    expect(abertura.match(/kz-botao--seguir/g)).toHaveLength(1)
    expect(abertura.match(/kz-balao"/g) ?? abertura.match(/kz-balao /g)).toHaveLength(1)
    expect(abertura).not.toContain('kz-pe')
    // Na Faísca não há lista para ler, e a placa tem o número da parada.
    const faisca = telaDoJogo({
      ...jogo,
      numero: 4,
      rodadas: undefined,
      abertura: jogo.abertura && { ...jogo.abertura, nomes: undefined },
    })
    expect(faisca).not.toContain('rodadas')
    expect(faisca).toContain('kz-balao--cima')
    expect(faisca).toContain('kz-placa__numero">4</b>')
    expect(faisca).not.toContain('kz-placa__lugar')
    expect(faisca).toContain('data-com-palavra')
  })

  test('o fim do jogo toma o lugar das peças, com a carta quando há pergunta', () => {
    const fim = telaDoJogo({
      ...JOGO,
      fala: undefined,
      palco: undefined,
      fim: {
        cena: { pronta: '/vitoria.webp' },
        carta: [
          { titulo: 'Desafio para explicar' },
          { campo: { nome: 'resposta', rotulo: 'Minha explicação', valor: 'a < b' } },
        ],
      },
    })
    expect(fim).toContain('Você fez o jogo todo!')
    expect(fim).toContain('<label for="resposta">Minha explicação</label>')
    expect(fim).toContain('>a &lt; b</textarea>')
    expect(fim).not.toContain('kz-balao')
    expect(fim).not.toContain('class="arena"')
  })

  test('a janela tem nome, fechar e o que o jogo pediu', () => {
    const { classe, html } = janelaDoJogo({
      titulo: 'Diário de testes',
      simbolo: { icone: 'diario', cor: 'laranja' },
      fechar: { 'data-go': 'close' },
      conteudo: [
        {
          lista: { nome: 'qual', rotulo: 'Atividade' },
          opcoes: [
            { valor: '0', nome: 'Primeira' },
            { valor: '1', nome: 'Segunda', escolhida: true },
          ],
        },
        {
          chave: {
            nome: 'narrar',
            rotulo: 'Narrar as rodadas',
            ligada: true,
            liga: { 'data-go': 'auto' },
          },
        },
        { recolhido: 'Conferência', dentro: [{ cru: '<table></table>' }] },
      ],
      acoes: [{ liga: { 'data-go': 'close' }, nome: 'Voltar ao jogo', papel: 'outro' }],
    })
    expect(classe).toBe('kz-janela kz-janela--gaveta')
    expect(html).toContain(`<h2 id="${TITULO_DA_JANELA}"`)
    expect(html).toContain('<option value="1" selected="">Segunda</option>')
    expect(html).toContain('data-go="auto" role="switch"')
    expect(html).toContain('aria-checked="true"')
    expect(html).toContain('<table></table>')
    expect(html.split('data-go="close"')).toHaveLength(3)
  })

  test('a janela que pergunta leva o Zappy e o Ouvir ao lado do título', () => {
    const { html } = janelaDoJogo({
      largura: 'comum',
      titulo: 'Quer parar agora?',
      zappy: 'blob:zappy',
      ouvir: { liga: { 'data-go': 'listen' }, estado: 'falando' },
      fechar: { 'data-go': 'close' },
    })
    expect(html).toContain('src="blob:zappy"')
    expect(html).toContain('data-go="listen"')
    expect(html).toContain('data-estado="falando"')
  })
})

test('no impedimento, Ouvir acompanha o recado da criança e sobe para a barra do jovem', () => {
  for (const faixa of ['Construtor', 'Inventor', 'Arquiteto', 'Visionário', 'Realizador']) {
    const texto = telaDoJogo({
      onde: { ...JOGO.onde, faixa },
      nome: JOGO.nome,
      voltar: JOGO.voltar,
      impedimento: {
        titulo: 'Este jogo ainda não abre',
        motivo: 'Volte ao mapa.',
        zappy: 'rosto.webp',
        ouvir: { liga: { id: 'voz' } },
        acoes: [{ nome: 'Voltar ao mapa', papel: 'outro', icone: 'mapa', liga: { id: 'retorno' } }],
      },
    })
    expect(texto).toContain('role="alert"')
    expect(texto).toContain('id="retorno"')
    expect(texto.match(/id="voz"/g)).toHaveLength(1)
    expect(texto.indexOf('id="voz"') > texto.indexOf('Este jogo ainda não abre')).toBe(
      ['Construtor', 'Inventor'].includes(faixa),
    )
  }
})
