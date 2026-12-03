/**
 * Monta o conteúdo do Passo a passo de "O Jogo do Meu Jeito" (`caderno-conteudo.json`) a partir da
 * fonte editorial das oito aulas (`qa/meu-jeito-conteudo-*.ts`, a mesma do `passo-a-passo.md`): a
 * experiência de cada aula (a ideia e o que investigar), uma folha por montagem, com os mesmos
 * passos, testes, ferramentas do Pinta e blocos da aula, e o fechamento de cada parte copiado do
 * recado da página. Aqui ficam só os textos que a aula não tem: as legendas dos prints, o que cada
 * ferramenta faz e os títulos das folhas de apresentação do Pinta.
 *
 * O caderno é um só, anexado na Parte 2 da Aula 1. `meu-jeito.test.ts` confere que o JSON gravado é
 * o que este arquivo monta: mudou a aula, rode de novo.
 *
 *   bun docs/aulas-interativas-tecnico/recursos/meu-jeito/montar-caderno.ts
 *   bun docs/aulas-interativas-tecnico/recursos/meu-jeito/gerar-caderno.ts
 *   SZ_CHECK_CHROMIUM=<chromium> node docs/aulas-interativas-tecnico/recursos/meu-jeito/renderizar-caderno.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { formatarJson } from '../../qa/formatar-json'
import { jeitoAulas, PASTA_MEU_JEITO } from '../../qa/gerar-meu-jeito'
import { ANIMACAO_NAVE, ANIMACAO_PEDRA } from '../../qa/meu-jeito-arte'
import type { JeitoTrecho } from '../../qa/meu-jeito-editorial'
import { goalCopyDaExperiencia, JEITO_EXPERIENCIAS } from '../../qa/meu-jeito-experiencias'
import { JEITO_ETAPAS, MEU_JEITO_NOME } from '../../qa/meu-jeito-projeto'

export const ARQUIVO_DO_CONTEUDO = resolve(import.meta.dir, 'caderno-conteudo.json')

type Item = Record<string, unknown>
type Marca = { n: string; alvo: string; text: string }

/** O que cada ferramenta do Pinta faz, e o recorte do botão dela (`telas/`). */
export const FERRAMENTAS: Record<string, { image?: string; text: string }> = {
  'Espelho lado a lado': {
    image: 'botao-espelho.png',
    text: 'Repete do outro lado o que você desenha.',
  },
  Lápis: { image: 'botao-lapis.png', text: 'Pinta um quadradinho de cada vez.' },
  Borracha: { image: 'botao-borracha.png', text: 'Apaga o quadradinho que saiu errado.' },
  'Balde de tinta': { image: 'botao-balde.png', text: 'Pinta de uma vez uma área fechada.' },
  Retângulo: { image: 'botao-retangulo.png', text: 'Desenha um retângulo: é só arrastar.' },
  'Conta-gotas': { image: 'botao-conta-gotas.png', text: 'Pega uma cor que já está no desenho.' },
  Linha: { image: 'botao-linha.png', text: 'Faz um risco reto: é só arrastar.' },
  'Selecionar e mover': {
    image: 'botao-selecionar-e-mover.png',
    text: 'Marca uma parte do desenho para arrastar para outro lugar.',
  },
  'Apagar quadro': {
    image: 'botao-apagar-quadro.png',
    text: 'Tira da animação o quadro escolhido.',
  },
  'Duplicar quadro': {
    image: 'botao-duplicar-quadro.png',
    text: 'Faz uma cópia do quadro escolhido, logo depois dele.',
  },
  'Fantasma do quadro anterior': {
    image: 'botao-fantasma.png',
    text: 'Mostra o quadro de antes, bem clarinho, por baixo do quadro escolhido.',
  },
  Prévia: { image: 'botao-previa.png', text: 'Mostra a animação do jeito que ela vai ficar.' },
  Reproduzir: { image: 'botao-reproduzir.png', text: 'Toca a animação na Prévia.' },
  'Configurações da animação': {
    image: 'botao-configuracoes.png',
    text: 'Abre a janela da animação, com a Velocidade.',
  },
  Velocidade: {
    image: 'botao-velocidade.png',
    text: 'Deixa a animação mais lenta ou mais rápida.',
  },
  Preenchimento: { image: 'botao-preenchimento.png', text: 'A cor de dentro da forma.' },
  Contorno: { image: 'botao-contorno.png', text: 'A cor da borda da forma.' },
  Caneta: { image: 'botao-caneta.png', text: 'Marca os pontos da forma, um clique por ponto.' },
  'Editar os pontos': {
    image: 'botao-editar-pontos.png',
    text: 'Mostra os pontos da forma, para escolher e arrastar.',
  },
  'Ponto suave': {
    image: 'botao-ponto-suave.png',
    text: 'Arredonda o canto do ponto escolhido.',
  },
  Ajustar: { image: 'botao-ajustar.png', text: 'Mostra o quadro inteiro de novo.' },
  Círculo: { image: 'botao-circulo.png', text: 'Desenha um círculo: é só arrastar.' },
  'Sem cor': { image: 'botao-sem-cor.png', text: 'Deixa a forma sem aquela cor.' },
  Selecionar: { image: 'botao-selecionar.png', text: 'Escolhe uma forma para mover.' },
  Polígono: { image: 'botao-poligono.png', text: 'Desenha uma forma de lados retos.' },
  Camadas: {
    image: 'botao-camadas.png',
    text: 'A lista das formas: a do alto da lista aparece na frente.',
  },
  'Levar bem para o fundo': {
    image: 'botao-levar-fundo.png',
    text: 'Leva a forma escolhida para trás de todas as outras.',
  },
  'Uma camada para a frente': {
    image: 'botao-uma-camada-frente.png',
    text: 'Traz a forma escolhida um passo para a frente.',
  },
}

/** Os prints de cada parte do Pinta, com as marcas na ordem dos passos. */
const PRINTS: Record<string, Item> = {
  '3:primeiro-fogo': {
    layout: 'faixa',
    screens: [
      {
        image: 'pinta-quadros.jpg',
        caption: `A faixa Spritesheet, embaixo do Pinta, com a animação ${ANIMACAO_NAVE}.`,
        marks: [{ n: '1', alvo: 'quadro1', text: 'O quadro 1, escolhido' }],
      },
    ],
  },
  '3:segundo-quadro': {
    layout: 'faixa',
    screens: [
      {
        image: 'pinta-quadros.jpg',
        caption: 'Os botões dos quadros ficam na mesma faixa, à direita.',
        marks: [
          { n: '1', alvo: 'quadro2', text: 'O quadro 2' },
          { n: '2', alvo: 'apagar', text: '<b>Apagar quadro</b>' },
          { n: '3', alvo: 'duplicar', text: '<b>Duplicar quadro</b>' },
          { n: '4', alvo: 'fantasma', text: '<b>Fantasma do quadro anterior</b>' },
        ],
      },
    ],
  },
  '3:ritmo': {
    layout: 'dois',
    screens: [
      {
        image: 'pinta-previa.jpg',
        caption: 'A Prévia, no alto, à direita.',
        marks: [
          { n: '1', alvo: 'reproduzir', text: '<b>Reproduzir</b>' },
          { n: '2', alvo: 'configuracoes', text: '<b>Configurações da animação</b>' },
        ],
      },
      {
        image: 'pinta-velocidade.jpg',
        caption: 'A janela das Configurações da animação.',
        marks: [{ n: '3', alvo: 'velocidade', text: '<b>Velocidade</b>' }],
      },
    ],
  },
  '4:curvas': {
    layout: 'lado',
    screens: [
      {
        image: 'pinta-pontos.jpg',
        caption: 'Com Editar os pontos, a pedra mostra os pontos, e a barra de cima muda.',
        marks: [
          { n: '1', alvo: 'ponto', text: 'O ponto escolhido' },
          { n: '2', alvo: 'suave', text: '<b>Ponto suave</b>' },
        ],
      },
    ],
  },
  '5:chama': {
    layout: 'lado',
    screens: [
      {
        image: 'pinta-camadas.jpg',
        caption: 'A chama escolhida, já levada para o fundo da pilha.',
        marks: [
          { n: '1', alvo: 'fundo', text: '<b>Levar bem para o fundo</b>' },
          { n: '2', alvo: 'frente', text: '<b>Uma camada para a frente</b>' },
          { n: '3', alvo: 'chama', text: 'A chama, no fim da lista <b>Camadas</b>' },
        ],
      },
    ],
  },
  '5:segundo-quadro': {
    layout: 'faixa',
    screens: [
      {
        image: 'pinta-quadros-pedra.jpg',
        caption: `A faixa Spritesheet, com a animação ${ANIMACAO_PEDRA}.`,
        marks: [
          { n: '1', alvo: 'quadro2', text: 'O quadro 2' },
          { n: '2', alvo: 'apagar', text: '<b>Apagar quadro</b>' },
          { n: '3', alvo: 'duplicar', text: '<b>Duplicar quadro</b>' },
          { n: '4', alvo: 'fantasma', text: '<b>Fantasma do quadro anterior</b>' },
        ],
      },
    ],
  },
  '5:ritmo': {
    layout: 'lado',
    screens: [
      {
        image: 'pinta-previa-vetor.jpg',
        caption: 'A Prévia, no alto, à direita. Se ela estiver fechada, clique no nome dela.',
        marks: [{ n: '1', alvo: 'reproduzir', text: '<b>Reproduzir</b>' }],
      },
    ],
  },
}

/**
 * As partes que não cabem numa folha e o item que abre a continuação: os passos e os prints numa
 * folha, as ferramentas (ou o teste) e o envio na outra.
 */
const DIVIDIR: Record<string, string> = {
  '3:ritmo': 'tools',
  '5:chama': 'tools',
  '5:ritmo': 'tools',
  '8:teste-completo': 'tests',
}

/** As folhas que apresentam o Pinta, antes da primeira parte de pixel e da primeira de vetor. */
function apresentacaoDoPinta(tipo: 'pixel' | 'vetor'): Item {
  const pixel = tipo === 'pixel'
  const marcas: Marca[] = [
    { n: '1', alvo: 'reduzir', text: '<b>Expandir</b> e <b>Reduzir</b>' },
    { n: '2', alvo: 'ferramentas', text: 'A caixa de ferramentas' },
    pixel
      ? { n: '3', alvo: 'cores', text: 'As cores' }
      : { n: '3', alvo: 'cor', text: '<b>Preenchimento</b> e <b>Contorno</b>' },
    pixel
      ? { n: '4', alvo: 'quadros', text: 'Os quadros, na faixa <b>Spritesheet</b>' }
      : { n: '4', alvo: 'cores', text: 'As cores, com <b>Sem cor</b>' },
    { n: '5', alvo: 'enviar', text: '<b>Enviar meu desenho</b>' },
    { n: '6', alvo: 'desfazer', text: '<b>Desfazer</b>' },
  ]
  return {
    id: `pinta-${tipo}`,
    scene: pixel ? 'nave' : 'pedra',
    kicker: pixel ? 'Aulas 2 e 3 · O Pinta em pixel' : 'Aulas 4 e 5 · O Pinta em vetor',
    title: pixel ? 'A sua nave no Pinta' : 'A sua pedra no Pinta',
    subtitle: pixel
      ? `A nave é desenhada numa grade de 32 por 32 quadradinhos, em dois quadros da animação ${ANIMACAO_NAVE}.`
      : `A pedra é feita de formas, num quadro de 64 por 64, em dois quadros da animação ${ANIMACAO_PEDRA}.`,
    items: [
      {
        kind: 'screens',
        title: 'Veja como é na tela',
        layout: 'lado',
        screens: [
          {
            image: pixel ? 'pinta-pixel.jpg' : 'pinta-vetor.jpg',
            caption: pixel
              ? 'O Pinta ocupando a tela toda, com a nave desenhada.'
              : 'O Pinta ocupando a tela toda, com a pedra desenhada.',
            marks: marcas,
          },
        ],
      },
      {
        kind: 'tools',
        title: 'Os botões do bloco do Pinta',
        tools: [
          {
            image: 'botao-expandir.png',
            title: 'Expandir',
            text: 'O Pinta ocupa a tela toda.',
          },
          {
            image: 'botao-reduzir.png',
            title: 'Reduzir',
            text: 'O Pinta volta ao tamanho da aula.',
          },
          {
            image: 'botao-enviar-meu-desenho.png',
            title: 'Enviar meu desenho',
            text: 'Envia o desenho. Confirme em <b>Enviar</b>.',
          },
        ],
      },
      {
        kind: 'note',
        text: 'Se aparecer a janela <b>Dicas rápidas</b>, clique em <b>Entendi!</b>. O Pinta guarda o seu desenho sozinho. Se alguma coisa saiu diferente do que você queria, clique em <b>Desfazer</b> e tente de novo.',
      },
    ],
  }
}

const BOTOES =
  /(Enviar meu desenho|Verificar projeto|Objetivo cumprido!|Projeto enviado!|Desenho enviado!|Próxima parte|Concluir aula|Reduzir|Compartilhar|Publicar)/g
/** Os nomes dos botões em negrito; o "confirme em Enviar" também. */
export const comBotoes = (t: string) =>
  t.replace(BOTOES, '<b>$1</b>').replace(/confirme em Enviar\b/g, 'confirme em <b>Enviar</b>')

/** O fechamento da parte: o fim do recado da página, a partir do primeiro pedido de botão. */
function fechamento(t: JeitoTrecho): string {
  const inicio = [
    'Teste no seu jogo',
    'Clique em Verificar projeto',
    'Quando gostar,',
    'Clique em Reduzir,',
    'Quando terminar,',
  ]
    .map((m) => t.ponte.indexOf(m))
    .filter((i) => i >= 0)
  if (!inicio.length) throw new Error(`${t.key}: o recado não diz como sair da parte`)
  return t.ponte.slice(Math.min(...inicio))
}

const ROTULO_DO_FECHAMENTO: Record<string, string> = {
  build: 'Verificar e continuar',
  delivery: 'Verificar e enviar',
  desenho: 'Guardar e continuar',
  'entrega-desenho': 'Enviar o desenho',
  fecho: 'Concluir aula',
}

const ehMontagem = (t: JeitoTrecho) =>
  ['build', 'delivery', 'desenho', 'entrega-desenho', 'fecho'].includes(t.kind)

/** O texto "Entregas" do Passo a passo em texto, o mesmo do fim do `passo-a-passo.md`. */
function entregas(): string {
  const md = readFileSync(resolve(PASTA_MEU_JEITO, 'passo-a-passo.md'), 'utf8')
  const texto = md.split('\n## Entregas\n')[1]?.trim()
  if (!texto) throw new Error('O passo-a-passo.md não tem a seção Entregas')
  return texto
}

export function conteudoDoCaderno() {
  const aulas = jeitoAulas()
  const id = (n: number, key: string) => `aula-${n}-${key}`
  const paginas: Item[] = [
    {
      id: 'abertura',
      kicker: 'Passo a passo do projeto',
      title: MEU_JEITO_NOME,
      subtitle: 'A Nave Contra Asteroides com a sua nave e as suas pedras.',
      items: [
        {
          kind: 'views',
          images: [
            { scene: 'jogo-trilha', caption: 'Antes: a nave e as pedras da trilha' },
            { scene: 'jogo-meu-jeito', caption: 'Depois: a sua nave e as suas pedras' },
          ],
        },
        {
          kind: 'text',
          text: 'Em oito aulas, a Nave Contra Asteroides fica do seu jeito: você desenha a nave e a pedra no Pinta, dentro da aula, e leva os desenhos para o jogo no Estúdio. A aparência muda; as regras continuam as mesmas.',
        },
        {
          kind: 'box',
          tone: 'note',
          title: 'Use quando precisar',
          text: 'Este é o seu Passo a passo do projeto! Nele estão os passos de cada parte, com as ferramentas do Pinta e os blocos do Estúdio que você vai usar. Quando precisar de um passo, você pode ler aqui mesmo ou clicar em <b>Baixar</b> para guardar.',
        },
        {
          kind: 'note',
          text: 'No alto de cada página estão a aula e a parte, como na tela da aula. As páginas de cada aula estão na página {{pagina:encontre}}.',
        },
      ],
    },
    {
      id: 'encontre',
      kicker: 'Seu passo a passo do projeto',
      title: 'Encontre seu passo',
      subtitle:
        'Cada aula abre com o jogo pronto e uma experiência, tem as montagens e termina com o quiz.',
      items: [
        {
          kind: 'index',
          days: aulas.map((a) => {
            const partes = a.trechos.filter(ehMontagem)
            return {
              kicker: `Aula ${a.numero} · ${a.ferramenta === 'pinta' ? 'Pinta' : 'Estúdio'}`,
              title: a.title,
              text: partes.map((t) => t.title).join(' · '),
              pages: `Páginas {{pagina:${id(a.numero, 'experiencia')}}} a {{ultima-pagina:${id(a.numero, partes.at(-1)?.key ?? '')}}}`,
            }
          }),
        },
      ],
    },
  ]
  for (const a of aulas) {
    const n = a.numero
    const e = JEITO_EXPERIENCIAS[n]
    const copia = goalCopyDaExperiencia(n)
    const parteDa = (t: JeitoTrecho) => a.trechos.indexOf(t) + 1
    const experiencia = a.trechos.find((t) => t.kind === 'experience')
    if (!experiencia) throw new Error(`A Aula ${n} não tem experiência`)
    paginas.push({
      id: id(n, 'experiencia'),
      aula: n,
      secao: 'experiencia',
      scene: n <= 1 ? 'jogo-trilha' : n <= 3 ? 'nave' : n <= 5 ? 'pedra' : 'jogo-meu-jeito',
      kicker: `Aula ${n} · Parte ${parteDa(experiencia)} · Experiência`,
      title: e.titulo,
      subtitle: e.ideia,
      items: [
        {
          kind: 'box',
          tone: 'experience',
          title: 'O que investigar',
          list: e.metas.map((m) => {
            const label = copia[m]?.label
            if (!label) throw new Error(`Aula ${n}: meta ${m} sem texto`)
            return label
          }),
        },
        { kind: 'note', text: comBotoes(experiencia.ponte) },
      ],
    })
    // O Pinta se apresenta depois da experiência, antes da primeira parte de desenho.
    if (n === 2) paginas.push(apresentacaoDoPinta('pixel'))
    if (n === 4) paginas.push(apresentacaoDoPinta('vetor'))
    for (const t of a.trechos.filter(ehMontagem)) {
      const estudio = t.kind === 'build' || t.kind === 'delivery'
      const pinta = t.kind === 'desenho' || t.kind === 'entrega-desenho'
      const itens: Item[] = (t.steps ?? []).map((s, i) => ({
        kind: 'step',
        number: i + 1,
        text: s,
      }))
      const prints = PRINTS[`${n}:${t.key}`]
      if (prints) itens.push({ kind: 'screens', title: 'Veja como é na tela', ...prints })
      if (estudio) {
        const etapa = t.etapa
        if (!etapa) throw new Error(`${a.slug}/${t.key}: montagem do Estúdio sem etapa`)
        itens.push({
          kind: 'drawing',
          title: 'Confira se ficou assim',
          before: JEITO_ETAPAS[JEITO_ETAPAS.indexOf(etapa) - 1],
          after: etapa,
          focus: t.blockTypes ?? [],
        })
      }
      if (pinta && t.ferramentas?.length)
        itens.push({
          kind: 'tools',
          title: 'As ferramentas desta parte',
          tools: t.ferramentas.map((nome) => {
            const f = FERRAMENTAS[nome]
            if (!f) throw new Error(`${a.slug}/${t.key}: ferramenta sem card: ${nome}`)
            return { ...(f.image ? { image: f.image } : {}), title: nome, text: f.text }
          }),
        })
      if (t.tests?.length) itens.push({ kind: 'tests', title: 'Teste', list: t.tests })
      itens.push({
        kind: 'delivery',
        title: ROTULO_DO_FECHAMENTO[t.kind],
        text: comBotoes(fechamento(t)),
      })
      const folha = {
        id: id(n, t.key),
        aula: n,
        secao: t.key,
        scene: estudio
          ? n === 1
            ? 'jogo-trilha'
            : n === 6
              ? 'jogo-nave'
              : 'jogo-meu-jeito'
          : n === 2
            ? 'nave'
            : n === 3
              ? 'nave-fogo'
              : n === 4
                ? 'pedra'
                : n === 5
                  ? 'pedra-chama'
                  : 'jogo-meu-jeito',
        kicker: `Aula ${n} · Parte ${parteDa(t)} · ${pinta ? 'Pinta' : estudio ? 'Estúdio' : 'Mural'}`,
        title: t.title,
        subtitle: t.objective ?? t.ponte,
      }
      // A parte que não cabe continua na folha seguinte.
      const abre = DIVIDIR[`${n}:${t.key}`]
      const corte = abre ? itens.findIndex((i) => i.kind === abre) : -1
      if (corte > 0) {
        paginas.push({ ...folha, items: itens.slice(0, corte) })
        paginas.push({
          ...folha,
          id: `${folha.id}-continua`,
          kicker: `${folha.kicker} · continuação`,
          items: itens.slice(corte),
        })
      } else paginas.push({ ...folha, items: itens })
    }
  }
  paginas.push({
    id: 'entregas',
    scene: 'jogo-meu-jeito',
    kicker: MEU_JEITO_NOME,
    title: 'Entregas e quiz',
    subtitle: 'Cada aula tem uma entrega, e o quiz vem depois dela.',
    items: [
      { kind: 'box', tone: 'note', title: 'Como enviar', text: comBotoes(entregas()) },
      {
        kind: 'note',
        text: 'Este curso não concede certificado, e publicar no Mural é opcional.',
      },
    ],
  })
  return {
    curso: MEU_JEITO_NOME,
    capa: {
      linha1: 'O Jogo do',
      linha2: 'Meu Jeito',
      frase:
        'Todos os passos para desenhar a sua nave e as suas pedras e levar os desenhos para o jogo.',
      fraseBaixo: 'Do primeiro quadradinho ao jogo com a sua cara.',
    },
    cenas: {
      'jogo-trilha': 'A Nave Contra Asteroides da trilha, com a nave azul e as pedras cinzentas',
      'jogo-nave': 'O jogo com a nave desenhada no Pinta e as pedras da trilha',
      'jogo-meu-jeito': 'O jogo com a nave e as pedras desenhadas no Pinta',
      nave: 'A nave em pixel art no quadro do Pinta',
      'nave-fogo': 'A nave em pixel art com o fogo do motor, no quadro do Pinta',
      pedra: 'A pedra de vetor com três crateras, no quadro do Pinta',
      'pedra-chama': 'A pedra de vetor com a chama atrás, no quadro do Pinta',
    },
    paginas,
  }
}

if (import.meta.main) {
  const conteudo = conteudoDoCaderno()
  writeFileSync(ARQUIVO_DO_CONTEUDO, formatarJson(conteudo))
  console.log(`meu-jeito: caderno com ${conteudo.paginas.length} folhas`)
}
