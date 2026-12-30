import {
  diaDaOficina,
  posicoesIniciais,
  praticaDaOficina,
} from '@sistemazero/core/activity-games/oficina'
import type { SimConfig } from '@sistemazero/core/activity-games/simulador'
import { type PassoDaDemonstracao, type RoteiroDaDemonstracao, toca } from './tipos'

const escolher = (...choices: string[]) => [
  { id: 'fim', label: 'Escolha uma figura', inside: true, choices },
]

/** Uma mesa descartável. Só a faixa e o tipo de ferramenta vêm da missão.
 * Não copia enunciados, arquivos, respostas ou o histórico da criança. */
export function roteiroDoComputador(c: SimConfig): RoteiroDaDemonstracao | null {
  const app = c.apps[0]
  if (!app) return null
  const pequeno = c.band === 'faisca'
  const mostrar = (
    dados: Partial<SimConfig>,
    primeiro: PassoDaDemonstracao,
    ...mais: PassoDaDemonstracao[]
  ): RoteiroDaDemonstracao => ({
    exemplo: {
      mechanic: 'simulador',
      version: 1,
      id: 'exemplo-laboratorio',
      band: c.band,
      apps: [app],
      files: [],
      pages: [],
      fields: [],
      data: [],
      labels: [],
      model: 'desktop',
      title: 'Veja como funciona',
      goal: primeiro.fala,
      help: primeiro.fala,
      ...dados,
    },
    passos: [primeiro, ...mais],
  })
  // Estas práticas abrem direto na ferramenta, inclusive no desafio final.
  // Mostre um modelo novo no teclado da faixa, sem usar o texto da rodada.
  if (c.apps.length === 1 && app === 'Digitação' && c.typing) {
    const texto = c.typing.phrase ?? ''
    const modelo = (phrase: string) => ({ typing: { level: 1, round: 1, phrase } })
    if (pequeno && /\d/.test(texto))
      return mostrar(
        modelo('313'),
        toca('Tecla 3', 'Olho o primeiro desenho. Toco no três.', 650),
        toca('Tecla 1', 'Agora, no um.', 650),
        toca('Tecla 3', 'E no três de novo!'),
      )
    if (pequeno)
      return mostrar(
        modelo('oi'),
        toca('Tecla O', 'Olha a letra redondinha. Toco na igual.', 850),
        toca('Tecla I', 'Agora é a vez do I.'),
      )
    if (/[ãõ]/i.test(texto))
      return mostrar(
        modelo('lã'),
        toca('Tecla L', 'Começo pelo L.', 650),
        toca('Tecla do til', 'Para fazer o Ã, toco primeiro no til.', 850),
        toca('Tecla A', 'Depois toco no A. As duas teclas formam o Ã.'),
      )
    if (/[áéíóú]/i.test(texto))
      return mostrar(
        modelo('pé'),
        toca('Tecla P', 'Começo pelo P.', 650),
        toca('Tecla do acento agudo', 'Toco no acento antes da vogal.', 850),
        toca('Tecla E', 'Agora toco no E e a letra aparece com acento.'),
      )
    if (/\d/.test(texto))
      return mostrar(
        modelo('42'),
        toca('Tecla 4', 'Na fileira de cima, digito o quatro.', 850),
        toca('Tecla 2', 'Depois o dois. Confiro a ordem dos números.'),
      )
    if (c.band !== 'explorador' && /[A-Z]/.test(texto))
      return mostrar(
        modelo('Oi'),
        toca('Shift esquerdo', 'No teclado da tela, toco em Shift.', 850),
        toca('Tecla O', 'O primeiro toque na letra produz um O maiúsculo.', 800),
        toca('Tecla I', 'Agora o I sai em minúscula.'),
      )
    return mostrar(
      modelo('sol'),
      toca('Tecla S', 'Começo pela primeira letra de sol. Toco no S.', 700),
      toca('Tecla O', 'Sigo a luz até o O.', 700),
      toca('Tecla L', 'Termino com o L.'),
    )
  }
  if (c.apps.length === 1 && app === 'Oficina de Ideias' && typeof c.workshop === 'object') {
    if (c.workshop.pratica) {
      const original = praticaDaOficina(c.band, diaDaOficina(c.workshop))
      // Use apenas a mecânica da parada, com os dados de outro cenário.
      for (let scenario = 1; scenario <= 9; scenario++) {
        if (scenario === c.workshop.scenario) continue
        for (let round = 1; round <= 3; round++) {
          const workshop = { scenario, round, pratica: true as const }
          const t = praticaDaOficina(c.band, diaDaOficina(workshop))
          if (
            !t ||
            t.tipo !== original?.tipo ||
            (JSON.stringify(t.pecas) === JSON.stringify(original.pecas) && t.cena === original.cena)
          )
            continue
          const antes = posicoesIniciais(t)
          const i = antes.findIndex((v, j) => v !== t.meta[j])
          if (i < 0) continue
          const dados = { workshop }
          if (t.tipo === 'medir') {
            const mais = antes[i]! < t.meta[i]!
            return mostrar(
              dados,
              toca(
                mais ? 'Aumentar' : 'Diminuir',
                mais ? 'Toco no mais para colocar mais um.' : 'Toco no menos para tirar um.',
              ),
            )
          }
          const nome = (s: string) => s.replaceAll('|', ', ')
          const item = nome(t.pecas[t.meta[i]!]!)
          if (t.tipo === 'entregar' || t.tipo === 'trocar') {
            const trocar = t.tipo === 'trocar'
            return mostrar(
              dados,
              toca(
                item,
                trocar ? 'Primeiro escolho o que vai entrar.' : 'Primeiro escolho uma peça.',
                900,
              ),
              toca(
                'Pôr ' + item + ' em ' + nome(t.lugares[i]!),
                trocar ? 'Agora toco onde quero trocar.' : 'Agora toco no lugar dela.',
              ),
            )
          }
          if (t.tipo === 'escolher')
            return mostrar(dados, toca(item, 'Olho as opções e toco na minha escolha.'))
          return mostrar(
            dados,
            toca(item, 'Toco para colocar uma peça.', 950),
            toca('Tirar ' + item + ' do lugar 1', 'Para tirar, toco nela lá embaixo.'),
          )
        }
      }
    }
    // Uma única escolha, em uma situação diferente das paradas do mapa.
    const oficina = { workshop: { round: 1, scenario: 2 } }
    switch (c.band) {
      case 'faisca':
        return mostrar(
          oficina,
          toca(/^Pôr maçã na cesta/, 'Olha o pedido! Toco na maçã.', 1000),
          toca(/^Pôr maçã na cesta/, 'Mais uma! Olha as duas maçãs na cesta.'),
        )
      case 'explorador':
        return mostrar(
          oficina,
          toca(/^Pôr maçã na cesta/, 'Coloco uma maçã na cesta. Ela custa uma moeda.', 1000),
          toca(/^Pôr maçã na cesta/, 'Com mais uma maçã, são duas frutas e duas moedas.'),
        )
      case 'construtor':
        return mostrar(oficina, toca('Aumentar copos', 'Toco no mais para preparar mais limonada.'))
      case 'inventor':
        return mostrar(
          oficina,
          toca(/Vibração/, 'Escolho um sinal e observo a mudança no protótipo.'),
        )
      case 'arquiteto':
        return mostrar(
          oficina,
          toca(/^30 por dia/, 'Escolho uma equipe pela quantidade que produz por dia.'),
        )
      case 'visionario':
        return mostrar(
          oficina,
          toca('Diminuir copos preparados', 'Reduzo a quantidade de copos e comparo os custos.'),
        )
      case 'realizador':
        return mostrar(
          oficina,
          toca(/^R\$\s*800/, 'Seleciono um valor para a proposta e confiro o resultado.'),
        )
    }
  }
  if (!/^lab-[012]-[012]-[012]-0$/.test(c.id)) return null
  switch (app) {
    case 'Arquivos': {
      const files: SimConfig['files'] = [
        { id: 'caixa', name: 'Caixa', kind: 'pasta', folder: 'pc', body: '' },
        { id: 'lua', name: 'Lua', kind: 'imagem', folder: 'pc', body: '', art: 'lua' },
        { id: 'pipa', name: 'Pipa', kind: 'imagem', folder: 'pc', body: '', art: 'pipa' },
        { id: 'arvore', name: 'Árvore', kind: 'imagem', folder: 'pc', body: '', art: 'arvore' },
      ]
      return pequeno
        ? mostrar(
            { files },
            toca(/Pipa/, 'Toco na pipa.', 650),
            toca('Guardar Pipa em Caixa', 'Agora toco na caixa. A pipa ficou guardada!'),
          )
        : mostrar(
            { files },
            toca(/Pipa/, 'Seleciono a imagem da pipa.', 750),
            toca(/^Copiar/, 'Copiar deixa o original no lugar.'),
          )
    }
    case 'Navegador': {
      const words = [
        { nome: 'Lua', art: 'lua' },
        { nome: 'Pipa', art: 'pipa' },
        { nome: 'Árvore', art: 'arvore' },
      ]
      const pages = [...words, { nome: 'Vento', art: 'vento' }].map(({ nome, art }) => ({
        id: art,
        title: nome,
        author: 'Zappy',
        date: 'Hoje',
        body: nome === 'Vento' ? 'O vento ajuda a pipa a subir.' : `Uma figura de ${nome}.`,
        source: 'zappy',
        tags: art === 'vento' ? 'pipa vento' : nome.toLowerCase(),
        art,
      }))
      if (!pequeno && c.band !== 'explorador') {
        // Nas faixas que digitam, começar com a pesquisa feita, sem simular o teclado.
        return {
          ...mostrar(
            { model: 'pesquisa', pages },
            toca(/^Vento/, 'Entre os resultados de “pipa”, abro o texto sobre o vento.'),
          ),
          buscaInicial: 'Pipa',
        }
      }
      return mostrar(
        { model: 'pesquisa', words, pages },
        toca(
          /^Pipa$/i,
          pequeno ? 'Toco na pipa para procurar.' : 'Escolho uma palavra para pesquisar.',
          950,
        ),
        toca(/^Vento/, pequeno ? 'Olha o vento que faz a pipa voar!' : 'Abro um dos resultados.'),
      )
    }
    case 'Desenho': {
      const coracao = '010010111111111111011110001100000000'
      return mostrar(
        {
          draw: {
            size: 6,
            colors: ['azul', 'vermelho'],
            model: coracao.replaceAll('1', '2'),
            start: '020020222222220222022220002200000000',
          },
        },
        toca('Vermelho', 'Escolho o vermelho.', 550),
        toca('Linha 3, coluna 3, vazio', 'Pinto o quadradinho que falta.'),
      )
    }
    case 'Mensagens':
      return mostrar(
        { mail: { to: 'Helena', notes: ['Recebi o aviso.', 'Qual é o horário?'] } },
        toca('Qual é o horário?', 'Escolho a mensagem e confiro o destinatário antes de enviar.'),
      )
    case 'Ajustes':
      return mostrar({ offline: true }, toca(/Internet/, 'Ativo a conexão nos ajustes.'))
    case 'Slides':
      return mostrar(
        { slides: { asks: ['Tema', 'Data'], ready: ['Feira de artes', 'Sexta na escola'] } },
        toca(/Sexta na escola/, 'Seleciono a miniatura para ver o segundo slide.'),
      )
  }
  const p = c.panel
  switch (p?.tipo) {
    case 'tabela':
      return mostrar(
        {
          model: 'tabela',
          panel: {
            tipo: 'tabela',
            titulo: 'Livros emprestados',
            colunas: ['Dia', 'Livros'],
            linhas: [
              { nome: 'Seg', valores: [5] },
              { nome: 'Ter', valores: [12] },
              { nome: 'Qua', valores: [8] },
            ],
            coluna: 1,
            comandos: ['grafico', 'soma'],
          },
        },
        toca(/Gráfico/i, 'Transformo os números em barras para comparar os dias.'),
      )
    case 'canteiro':
      return p.modo === 'plantar'
        ? mostrar(
            {
              model: 'geometria',
              panel: { tipo: 'canteiro', modo: 'plantar', colunas: 4, linhas: 2 },
            },
            toca('Quadrado 2, vazio', 'Toco num quadrado e nasce uma flor!', 700),
            toca('Quadrado 3, vazio', 'Mais um toque, mais uma flor.'),
          )
        : mostrar(
            {
              model: 'geometria',
              panel: { tipo: 'canteiro', modo: 'medir', colunas: 7, linhas: 5 },
            },
            toca('3 de largura e 2 de altura', 'Escolho um canto e vejo as medidas do retângulo.'),
          )
    case 'clima':
      if (p.modo === 'figuras')
        return mostrar(
          {
            model: 'temperatura',
            fields: escolher('Sol', 'Chuva', 'Nuvem'),
            panel: {
              tipo: 'clima',
              modo: 'figuras',
              dias: [
                { nome: 'Sol', tempo: 'sol' },
                { nome: 'Chuva', tempo: 'chuva' },
                { nome: 'Nuvem', tempo: 'nuvem' },
              ],
            },
          },
          toca('Chuva', 'Toco na nuvem com gotinhas de chuva.'),
        )
      if (p.modo === 'semana')
        return mostrar(
          {
            model: 'temperatura',
            panel: {
              tipo: 'clima',
              modo: 'semana',
              dias: [
                { nome: 'Seg', tempo: 'sol' },
                { nome: 'Ter', tempo: 'vento' },
                { nome: 'Qua', tempo: 'nuvem' },
                { nome: 'Qui', tempo: 'sol' },
              ],
            },
          },
          toca('Ter', 'Toco na terça para marcar o dia de vento.'),
        )
      return mostrar(
        {
          model: 'temperatura',
          panel: {
            tipo: 'clima',
            modo: 'faixas',
            dias: [
              { nome: 'Seg', min: 13, max: 20 },
              { nome: 'Ter', min: 15, max: 26 },
              { nome: 'Qua', min: 12, max: 19 },
            ],
          },
        },
        toca('Ter', 'Seleciono um dia para ver a mínima e a máxima.'),
      )
    case 'votos':
      return mostrar(
        {
          model: 'votos',
          panel: {
            tipo: 'votos',
            modo: p.modo,
            opcoes: [
              { nome: 'Milho', art: 'milho' },
              { nome: 'Queijo', art: 'queijo' },
            ],
            ja: [2, 2],
            fila: [{ quem: 'Dedé', opcao: 1 }],
          },
        },
        toca(/Queijo/, 'Dedé escolheu queijo. Toco no queijo para registrar o voto.'),
      )
    case 'compra':
      return mostrar(
        {
          model: 'loja',
          fields: escolher('Bolo', 'Pipa'),
          panel: {
            tipo: 'compra',
            tem: 4,
            itens: [
              { nome: 'Bolo', art: 'bolo', preco: 3 },
              { nome: 'Pipa', art: 'pipa', preco: 6 },
            ],
          },
        },
        toca(/Bolo/, 'Tenho quatro moedas. Dá para comprar o bolo!'),
      )
    case 'lojas':
      return mostrar(
        {
          model: 'loja',
          fields: escolher('Loja A', 'Loja B'),
          panel: {
            tipo: 'lojas',
            lojas: [
              { nome: 'Loja A', itens: [{ nome: 'Bolo', art: 'bolo', preco: 4 }] },
              { nome: 'Loja B', itens: [{ nome: 'Bolo', art: 'bolo', preco: 3 }] },
            ],
          },
        },
        toca(/Loja B/, 'Comparo os totais e escolho o bolo mais barato.'),
      )
    case 'carrinhos':
      return mostrar(
        {
          model: 'loja',
          panel: {
            tipo: 'carrinhos',
            nome: 'Loja',
            lojas: [
              {
                linhas: [
                  { nome: 'Caderno', valor: 15 },
                  { nome: 'Entrega', valor: 4 },
                ],
              },
              {
                linhas: [
                  { nome: 'Caderno', valor: 18 },
                  { nome: 'Entrega', valor: 2 },
                ],
              },
            ],
          },
        },
        toca(/Loja A/, 'Abro o total para conferir o preço com a entrega.'),
      )
    case 'cofre':
      return mostrar(
        { model: 'banco', panel: { tipo: 'cofre', moedas: 4 } },
        toca('Moeda 2', 'Toco numa moeda. Ela vai para o cofrinho!'),
      )
    case 'faltam':
      return mostrar(
        {
          model: 'banco',
          panel: { tipo: 'faltam', art: 'pipa', nome: 'Pipa', preco: 4, tem: 2 },
          fields: escolher('1', '2', '3'),
        },
        toca('2', 'Conto os espaços vazios. Faltam duas moedas!'),
      )
    case 'semanas':
      return mostrar(
        { model: 'banco', panel: { tipo: 'semanas', inicio: 2, porSemana: 3, max: 5 } },
        toca('Mais uma semana', 'Avanço uma semana para ver quanto juntei.'),
      )
    case 'notas':
      return mostrar(
        {
          model: 'banco',
          panel: { tipo: 'notas', notas: [5, 2, 10], nome: 'Pipa', art: 'pipa', preco: 12 },
        },
        toca(/10/, 'Escolho uma nota e vejo quanto já paguei.'),
      )
    case 'periodos':
      return mostrar(
        {
          model: 'juros',
          panel: {
            tipo: 'periodos',
            nome: 'Meses',
            inicio: 50,
            max: 6,
            conta: { tipo: 'soma', valor: 10 },
            rotulo: 'Saldo',
          },
        },
        toca('Aumentar Meses', 'Avanço um mês para ver o saldo depois do depósito.'),
      )
    case 'momentos':
      return mostrar(
        {
          model: 'bolsa',
          panel: {
            tipo: 'momentos',
            itens: [
              { nome: 'Compra', valor: -50 },
              { nome: 'Venda', valor: 55 },
            ],
          },
        },
        toca(/Compra/, 'Abro a compra para conferir a saída de dinheiro.'),
      )
    case 'jornal':
      return mostrar(
        {
          model: 'jornal',
          panel: {
            tipo: 'jornal',
            edicoes: [
              { nome: 'Maio', manchete: 'Feira de livros', texto: 'Foram vendidos 42 livros.' },
              { nome: 'Junho', manchete: 'Novos leitores', texto: 'Foram vendidos 57 livros.' },
            ],
          },
        },
        toca(/^Junho/, 'Mudo a edição para consultar os dados de junho.'),
      )
    default:
      return null
  }
}
