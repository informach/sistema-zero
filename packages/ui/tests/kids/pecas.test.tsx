import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { Gamepad2, Lightbulb, Puzzle } from 'lucide-react'
import type { ReactNode } from 'react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  Abas,
  AbasDaTela,
  Anel,
  AvisoCurto,
  AvisoDeFalha,
  BarraDoEditor,
  Bolinhas,
  Botao,
  BotaoComFigura,
  BotaoDePainel,
  Caixinha,
  Campo,
  Cartao,
  Cartaz,
  Conquista,
  Destaque,
  Dias,
  diaPorExtenso,
  Escolhas,
  Estrelas,
  FaixaDeResposta,
  Fechar,
  falaDosApoios,
  Guardado,
  Interruptor,
  ItemDoMenu,
  Janela,
  Linha,
  LugarDoPainel,
  LugaresDoPainel,
  MaisEMenos,
  Nota,
  Numero,
  Ouvir,
  PainelDaPlataforma,
  Parada,
  Partes,
  PassoAPasso,
  Passos,
  Porta,
  Progresso,
  proximosDias,
  Recolhivel,
  Selo,
  Semana,
  Tabela,
  tocarDia,
  VerMais,
  Voltar,
} from '../../src/kids'

const nada = () => {}
const css = async () =>
  (await Bun.file(join(import.meta.dir, '../../src/kids/pecas.css')).text()).replaceAll(
    '\r\n',
    '\n',
  )

describe('Tabela', () => {
  const linhas = [
    {
      id: 'a',
      nome: 'Dragão',
      resumo: 'Pinta, hoje',
      celulas: ['Pinta', <Selo key="s">Editável</Selo>],
      abrir: (classe: string, dentro: ReactNode) => (
        <a href="/pinta" className={classe}>
          {dentro}
        </a>
      ),
    },
  ]

  test('uma linha por criação, com o nome no começo e uma célula por coluna', () => {
    const tabela = html(
      <Tabela
        rotulo="Minhas criações"
        colunas={['Ferramenta', { nome: 'Situação', fica: true }]}
        linhas={linhas}
      />,
    )
    expect(tabela.match(/<th scope="col"/g)).toHaveLength(4)
    expect(tabela.match(/<td/g)).toHaveLength(3)
    // Na tela estreita só os selos continuam; o resto vira o resumo.
    expect(tabela.match(/data-fica="true"/g)).toHaveLength(1)
    expect(tabela).toContain('Pinta, hoje')
    expect(tabela).toContain('Abrir')
  })

  test('sem botão nenhum, não sobra coluna vazia', () => {
    const tabela = html(
      <Tabela
        rotulo="Selos"
        colunas={['Mudou']}
        grupos={[{ id: 'g', nome: 'Do jogo', linhas: [{ id: 'a', nome: 'A', celulas: ['hoje'] }] }]}
      />,
    )
    expect(tabela.match(/<th scope="col"/g)).toHaveLength(2)
    expect(tabela).toContain('colSpan="2"')
  })
})

describe('Botão', () => {
  test('o papel decide a cor e o desenho', () => {
    const seguir = html(<Botao papel="seguir">Começar</Botao>)
    expect(seguir).toContain('kz-botao--seguir')
    expect(seguir).toContain('type="button"')
    expect(seguir).toContain('lucide-play')
    expect(html(<Botao papel="terminar">Pronto!</Botao>)).toContain('lucide-check')
    expect(html(<Botao papel="outro">Agora não</Botao>)).not.toContain('<svg')
  })

  test('vira link sem virar outra peça', () => {
    const link = html(
      <Botao como="a" href="/aprender" papel="seguir" grande>
        Continuar
      </Botao>,
    )
    expect(link).toStartWith('<a href="/aprender"')
    expect(link).not.toContain('type=')
    expect(link).toContain('kz-botao--grande')
  })

  test('ocupado diz o que está fazendo e não repete a ação', () => {
    const guardando = html(
      <Botao papel="terminar" ocupado="Guardando">
        Guardar
      </Botao>,
    )
    expect(guardando).toContain('aria-busy="true"')
    expect(guardando).toContain('Guardando')
    expect(guardando).not.toContain('>Guardar<')
  })

  test('o de ajuda leva o quadradinho da cor e a palavra', () => {
    const dica = html(<BotaoComFigura acao="dica" />)
    expect(dica).toContain('kz-ladrilho')
    expect(dica).toContain('--kz-cor:var(--kz-amarelo)')
    expect(dica).toContain('Dica')
  })

  test('na linha apertada do celular, a palavra fica embaixo do desenho e o nome não muda', () => {
    const anterior = html(
      <Botao papel="outro" icone={Lightbulb} emPeNoCelular>
        Anterior
      </Botao>,
    )
    expect(anterior).toContain('kz-botao--em-pe-no-celular')
    expect(anterior).toContain('<span>Anterior</span>')
    const ajuda = html(
      <BotaoComFigura acao="ajuda" emPeNoCelular="Ajuda">
        Preciso de ajuda
      </BotaoComFigura>,
    )
    expect(ajuda).toContain('<span class="kz-botao__inteira">Preciso de ajuda</span>')
    expect(ajuda).toContain('<span aria-hidden="true" class="kz-botao__curta">Ajuda</span>')
  })
})

describe('Barra das ferramentas', () => {
  test('a ordem é a mesma nas quatro: começo, meio, botões e o último', () => {
    const barra = html(
      <BarraDoEditor
        voltar={<Voltar href="/estudio" para="Meus jogos" />}
        nome="Zappy na praia"
        onMudarNome={() => {}}
        guardado={<Guardado estado="guardado" />}
        meio={<i>meio</i>}
        fim={<Botao papel="terminar">Pronto!</Botao>}
        curto
      >
        <BotaoDePainel icone={Lightbulb} aberto>
          Versões
        </BotaoDePainel>
      </BarraDoEditor>,
    )
    const ordem = ['Meus jogos', 'Zappy na praia', 'Guardado', 'meio', 'Versões', 'Pronto!']
    const lugares = ordem.map((texto) => barra.indexOf(texto))
    expect(lugares).toEqual([...lugares].sort((a, b) => a - b))
    expect(lugares[0]).toBeGreaterThan(0)
    expect(barra).toContain('title="Mudar o nome"')
    expect(barra).toContain('aria-expanded="true"')
    expect(barra).toContain('data-curto="true"')
  })

  test('sem quem guarde o nome, ele é só texto', () => {
    const barra = html(<BarraDoEditor nome="Guarda-estrelas" />)
    expect(barra).not.toContain('<button')
    expect(barra).toContain('Guarda-estrelas')
  })
})

describe('Voltar, Fechar e Ouvir', () => {
  test('têm nome falado mesmo sem palavra na tela', () => {
    const voltar = html(<Voltar href="/criar" para="Criar" />)
    expect(voltar).toContain('aria-label="Voltar para Criar"')
    expect(voltar).toContain('lucide-arrow-left')
    expect(html(<Fechar />)).toContain('aria-label="Fechar"')
    expect(html(<Ouvir />)).toContain('aria-label="Ouvir"')
    expect(html(<Ouvir estado="falando" rotulo="Ouvir a pergunta 2" />)).toContain(
      'aria-label="Parar"',
    )
  })
})

describe('Selo, guardado e estrelas', () => {
  test('o estado tem palavra, e a falha vira botão', () => {
    expect(html(<Selo tipo="feito">Feita</Selo>)).toContain('Feita')
    expect(html(<Guardado estado="aqui" />)).toContain('Guardado neste computador')
    const falhou = html(<Guardado estado="falhou" onTentar={nada} />)
    expect(falhou).toStartWith('<button')
    expect(falhou).toContain('Não guardou. Tentar de novo')
  })

  test('as estrelas são lidas em palavras', () => {
    const duas = html(<Estrelas acesas={2} />)
    expect(duas).toContain('aria-label="2 de 3 estrelas"')
    expect(duas.match(/data-cheia/g)).toHaveLength(2)
  })
})

describe('Escolhas e abas', () => {
  test('a escolhida é dita no estado do botão', () => {
    const escolhas = html(
      <Escolhas
        rotulo="Qual é a maior?"
        opcoes={[
          { id: 'a', letra: 'a', texto: 'Um' },
          { id: 'b', letra: 'b', texto: 'Dois', resposta: 'certa' },
        ]}
        escolhidas={['b']}
        onEscolher={nada}
      />,
    )
    expect(escolhas.match(/aria-pressed="true"/g)).toHaveLength(1)
    expect(escolhas).toContain('data-resposta="certa"')
  })

  test('mais e menos: no limite, o lado que não anda fica desligado', () => {
    const lado = (valor: number) =>
      [
        ...html(
          <MaisEMenos rotulo="Largura" valor={valor} min={8} max={64} passo={8} onMudar={nada} />,
        ).matchAll(/<button[^>]*>/g),
      ].map(([botao]) => botao.includes('disabled'))
    expect([lado(8), lado(20), lado(64)]).toEqual([
      [true, false],
      [false, false],
      [false, true],
    ])
  })

  test('a criação escolhida mostra também o desenho de certo', () => {
    const jogos = html(
      <Escolhas
        rotulo="Qual jogo você quer mostrar?"
        opcoes={['gato', 'sapo'].map((id) => ({ id, texto: id, foto: <i /> }))}
        escolhidas={['sapo']}
        onEscolher={nada}
      />,
    )
    expect(jogos).toContain('kz-escolhas--foto')
    expect(jogos.match(/lucide-check/g)).toHaveLength(1)
    expect(jogos.indexOf('lucide-check')).toBeGreaterThan(jogos.indexOf('sapo'))
  })

  test('os passos dizem onde a pessoa está e o que já foi feito', () => {
    const passos = html(<Passos nomes={['Escolher', 'Combinar', 'Pedir']} atual={1} />)
    expect(passos).toContain('aria-label="Passo 2 de 3"')
    expect(passos.match(/aria-current="step"/g)).toHaveLength(1)
    expect(passos).toContain('Escolher<span class="kz-so-leitor">, feito</span>')
  })

  test('o número de um passo é só desenho: quem conta é a lista', () => {
    expect(html(<Numero numero={2} />)).toContain('aria-hidden="true">2<')
    expect(html(<Numero numero={2} suave />)).toContain('kz-passos__bola--suave')
  })

  test('só a aba aberta entra no Tab', () => {
    const abas = html(
      <Abas
        rotulo="Como ver"
        abas={[
          { id: 'caminho', nome: 'Caminho' },
          { id: 'lista', nome: 'Lista' },
        ]}
        aberta="lista"
        onAbrir={nada}
      />,
    )
    expect(abas).toContain('role="tablist"')
    expect(abas.match(/tabindex="0"/gi)).toHaveLength(1)
  })
})

describe('As partes da ferramenta em tela menor', () => {
  test('cada aba tem desenho e palavra e aponta para o painel dela; o Ouvir fica fora da lista', () => {
    const abas = html(
      <AbasDaTela
        rotulo="Partes do Estúdio"
        abas={[
          { id: 'blocos', nome: 'Blocos', icone: Puzzle },
          { id: 'jogo', nome: 'Jogo', icone: Gamepad2 },
        ]}
        aberta="jogo"
        onAbrir={nada}
        ids={(id) => ({ aba: `aba-${id}`, painel: `painel-${id}` })}
        aoLado={<Ouvir redondo />}
      />,
    )
    expect(abas).toContain('aria-controls="painel-jogo"')
    expect(abas.match(/tabindex="0"/gi)).toHaveLength(1)
    const lista = /role="tablist".*?<\/div>/s.exec(abas)?.[0] ?? ''
    expect(lista.match(/<svg/g)).toHaveLength(2)
    expect(lista).not.toContain('Ouvir')
    // Sem painel para apontar, são botões que dizem qual está ligado.
    const botoes = html(
      <AbasDaTela
        rotulo="Partes da tela"
        abas={[
          { id: 'codigo', nome: 'Código' },
          { id: 'jogo', nome: 'Jogo' },
        ]}
        aberta="jogo"
        onAbrir={nada}
      />,
    )
    expect(botoes).toContain('<nav aria-label="Partes da tela"')
    expect(botoes).not.toContain('role="tab"')
    expect(botoes.match(/aria-pressed="true"/g)).toHaveLength(1)
  })
})

describe('Campo, janela, avisos e parada', () => {
  test('o erro do campo fica ligado à caixa', () => {
    const campo = html(<Campo rotulo="Nome" erro="Escreva um nome com até 40 letras." />)
    const nota = /aria-describedby="([^"]+)"/.exec(campo)?.[1]
    expect(nota).toBeTruthy()
    expect(campo).toContain(`id="${nota}"`)
    expect(campo).toContain('aria-invalid="true"')
    expect(html(<Campo rotulo="Recado" linhas={4} />)).toContain('rows="4"')
  })

  test('a janela tem nome, Fechar e só as larguras da régua', () => {
    const janela = html(
      <Janela titulo="Guardar o jogo?" onFechar={nada} acoes={<i>ações</i>} largura="larga" />,
    )
    const id = /aria-labelledby="([^"]+)"/.exec(janela)?.[1]
    expect(janela).toStartWith('<dialog')
    expect(janela).toContain(`id="${id}"`)
    expect(janela).toContain('kz-janela--larga')
    expect(janela).toContain('aria-label="Fechar"')
  })

  test('a resposta que ainda não deu certo não é vermelha nem diz "errado"', () => {
    const quase = html(<FaixaDeResposta certa={false}>Conte de novo.</FaixaDeResposta>)
    expect(quase).toContain('Quase!')
    expect(quase).toContain('role="status"')
  })

  test('a ação que não deu certo é anunciada na hora e não é vermelha', () => {
    const falha = html(<AvisoDeFalha>Não deu para enviar agora.</AvisoDeFalha>)
    expect(falha).toContain('role="alert"')
    expect(falha).toContain('kz-falha')
    expect(falha).not.toContain('kz-vermelho')
  })

  test('o aviso curto tem no máximo uma ação', () => {
    const aviso = html(
      <AvisoCurto acao={{ nome: 'Trazer de volta', onClick: nada }}>Jogo apagado</AvisoCurto>,
    )
    expect(aviso.match(/<button/g)).toHaveLength(1)
  })

  test('a parada é lida inteira, e sem estrelas quando elas não vieram', () => {
    const parada = (estrelas: number | null) =>
      html(
        <Parada nome="Onde guardar?" numero={3} icone={Lightbulb} cor="roxo" estrelas={estrelas} />,
      )
    expect(parada(2)).toContain('aria-label="Parada 3, Onde guardar?, 2 de 3 estrelas"')
    expect(parada(null)).toContain('aria-label="Parada 3, Onde guardar?"')
    expect(parada(null)).not.toContain('kz-estrelas')
  })

  test('o cartão aceita ser link, lista ou seção', () => {
    expect(html(<Cartao como="section">x</Cartao>)).toStartWith('<section class="kz-carta')
    expect(html(<Cartao cor="laranja">x</Cartao>)).toContain('kz-carta--cor')
  })
})

describe('Lista e liga e desliga', () => {
  test('a linha só ganha a seta quando leva a um lugar', () => {
    const conta = html(<Linha icone={Lightbulb} cor="amarelo" nome="Dica" frase="Uma por vez." />)
    expect(conta).toStartWith('<li><div class="kz-carta kz-item"')
    expect(conta).not.toContain('chevron-right')
    const leva = html(<Linha como="button" nome="Dica" onClick={nada} />)
    expect(leva).toContain('type="button"')
    expect(leva).toContain('chevron-right')
  })

  test('a linha inteira liga e desliga, e diz como está', () => {
    const ligado = html(<Interruptor nome="Menos movimento" ligado onMudar={nada} />)
    expect(ligado).toContain('role="switch"')
    expect(ligado).toContain('aria-checked="true"')
    expect(ligado.match(/<button/g)).toHaveLength(1)
  })
})

describe('A caixinha de marcar', () => {
  test('a frase inteira marca, e a explicação faz parte do nome', () => {
    const marcada = html(
      <Caixinha checked ajuda="Só quem você convidar." onChange={nada}>
        Quero que a turma jogue
      </Caixinha>,
    )
    expect(marcada).toContain('type="checkbox"')
    expect(marcada).toMatch(
      /^<label[^>]*>.*Quero que a turma jogue.*Só quem você convidar.*<\/label>$/s,
    )
  })
})

describe('O destaque da página', () => {
  test('o título dá nome ao bloco e o texto vem antes da arte', () => {
    const bloco = html(
      <Destaque
        id="retomar"
        cor="azul"
        sobre="Você parou bem aqui!"
        titulo="Guarda-estrelas"
        arte="/a.webp"
      />,
    )
    expect(bloco).toContain('<section aria-labelledby="retomar"')
    expect(bloco).toContain('<h2 id="retomar"')
    expect(bloco.indexOf('Guarda-estrelas')).toBeLessThan(bloco.indexOf('<img'))
    expect(html(<Destaque id="x" titulo="Sem capa" />)).not.toContain('data-com-arte')
  })

  test('as partes dizem o estado de cada uma, e não só a cor', () => {
    const partes = html(
      <Partes
        partes={[
          { titulo: 'Conheça', estado: 'feito' },
          { titulo: 'Monte', estado: 'agora' },
          { titulo: 'Teste', estado: 'depois' },
        ]}
      />,
    )
    expect(partes.match(/aria-current="step"/g)).toHaveLength(1)
    expect(partes).toContain('Agora: Monte')
    expect(partes).toContain('>, feita<')
    expect(html(<Partes partes={[]} />)).toBe('')
  })

  test('a nota com nome é uma região; sem nome, é só texto', () => {
    expect(
      html(
        <Nota icone={Lightbulb} cor="roxo" aria-label="Sua hipótese">
          A
        </Nota>,
      ),
    ).toStartWith('<section aria-label="Sua hipótese"')
    expect(
      html(
        <Nota icone={Lightbulb} cor="roxo">
          A
        </Nota>,
      ),
    ).toStartWith('<div')
  })
})

describe('Quanto já foi feito', () => {
  test('a barra diz o que mede e não passa do fim', () => {
    const barra = html(<Progresso feito={9} total={4} rotulo="Partes da aula" conta="4 de 4" />)
    expect(barra).toContain('aria-label="Partes da aula"')
    expect(barra).toContain('aria-valuenow="4"')
    expect(barra).toContain('width:100%')
    expect(html(<Progresso feito={0} total={0} rotulo="Nada" />)).toContain('width:0%')
  })

  test('as bolinhas, o anel e a semana têm o texto do que mostram', () => {
    const bolinhas = html(<Bolinhas feitas={1} total={3} rotulo="1 de 3 etapas" />)
    expect(bolinhas).toContain('aria-label="1 de 3 etapas"')
    expect([...bolinhas.matchAll(/data-estado="(\w+)"/g)].map((m) => m[1])).toEqual([
      'feito',
      'agora',
      'depois',
    ])
    expect(html(<Anel feito={30} total={50} rotulo="30 de 50 XP" />)).toContain('role="img"')
    const semana = html(<Semana feitos={[true, false]} hoje={1} />)
    expect(semana).toContain('aria-label="segunda: feito"')
    expect(semana).toContain('aria-label="domingo: ainda não"')
  })
})

describe('Cartaz e o que abre no lugar', () => {
  test('o cartão que abre inteiro tem um link só, e o Ouvir fica fora dele', () => {
    const cartaz = html(
      <Cartaz
        como="a"
        href="/cursos/x"
        foto={null}
        nome="Patrulha"
        lado={<Ouvir onClick={nada} />}
      />,
    )
    expect(cartaz.match(/<a /g)).toHaveLength(1)
    expect(cartaz.indexOf('</a>')).toBeLessThan(cartaz.indexOf('<button'))
    expect(html(<Cartaz foto={null} nome="Patrulha" acao="Continuar" />)).not.toContain('</a>')
  })

  test('abre e fecha sem script', () => {
    const fechado = html(<Recolhivel titulo="Como aprender">Passos</Recolhivel>)
    expect(fechado).toStartWith('<details class="kz-recolhivel"><summary>')
    expect(
      html(
        <Recolhivel aberto titulo="A" icone={Lightbulb}>
          B
        </Recolhivel>,
      ),
    ).toContain('<details open=""')
  })
})

describe('Menu', () => {
  test('a página de agora é dita, e não só pintada', () => {
    const item = html(
      <ItemDoMenu href="/criar" icone={Lightbulb} cor="roxo" atual>
        Criar
      </ItemDoMenu>,
    )
    expect(item).toStartWith('<a href="/criar"')
    expect(item).toContain('aria-current="page"')
  })
})

describe('Apoios', () => {
  test('a voz lê as mesmas quatro opções que a janela mostra', () => {
    expect(falaDosApoios('faisca')).toEqual([
      'Apoios.',
      'Botão para ouvir: O Zappy lê para você.',
      'Botões maiores: Os botões ficam maiores.',
      'Menos movimento: As coisas param de mexer.',
      'Palavras junto aos desenhos: O nome aparece embaixo das figuras.',
    ])
    expect(falaDosApoios('explorador')[0]).toBe('Para ficar mais fácil.')
    expect(falaDosApoios('arquiteto')[1]).toContain('Aumenta botões')
  })
})

describe('pecas.css', () => {
  test('toda medida de faixa vem da régua, e a cor de função vem do token', async () => {
    const texto = await css()
    const { CORES } = await import('../../src/kids/regua')
    const soltas = Object.values(CORES)
      .flat()
      .filter((cor) => cor !== '#000000' && texto.toLowerCase().includes(cor))
    expect(soltas).toEqual([])
    expect(texto).not.toMatch(/(?:min-height|font-size):\s*\d{2,}px/)
  })

  test('toda variável usada existe na régua', async () => {
    const { reguaCss } = await import('../../src/kids/regua-css')
    const regua = reguaCss()
    const usadas = new Set(
      [...(await css()).matchAll(/var\((--(?:fx|kz)-[\w-]+)/g)].map((m) => m[1]),
    )
    // As medidas da legenda são locais ao progresso. O Ouvir e os passos herdam as
    // mesmas três propriedades, inclusive ao mudar o tamanho da letra no celular.
    const progresso = (await css()).match(/\.kz-falta\s*\{([^}]+)\}/)?.[1]
    const medidasDoPasso = ['--kz-letra-passo', '--kz-linha-passo', '--kz-vao-passo']
    for (const nome of medidasDoPasso) expect(progresso).toContain(`${nome}:`)
    const daPeca = [
      ...medidasDoPasso,
      '--kz-cor',
      '--kz-degrau',
      '--kz-tinta',
      '--kz-lado',
      '--kz-vezes',
      '--kz-estrela-lado',
      '--kz-letra-da-parada',
      '--kz-barra',
      '--kz-vez',
      '--kz-colunas',
      '--kz-no-tablet',
      '--kz-chao',
      '--kz-painel',
      '--kz-rosto',
      '--kz-trilho',
      '--kz-papel',
      '--kz-marcado',
      '--kz-coluna',
      '--kz-cena',
      '--kz-entre',
      '--kz-traco',
      '--kz-telinha',
      '--kz-raio-bloco',
      '--kz-escala',
    ]
    const faltam = [...usadas].filter(
      (nome) => nome && !daPeca.includes(nome) && !regua.includes(`${nome}:`),
    )
    expect(faltam).toEqual([])
  })
})

describe('as variações do Início', () => {
  test('Ver mais ao lado do título é botão; no cartão é link com a seta no fim', () => {
    const solto = html(<VerMais href="/criar">Ver todas</VerMais>)
    expect(solto).toContain('kz-botao')
    expect(solto.indexOf('<svg')).toBeLessThan(solto.indexOf('Ver todas'))
    const noCartao = html(
      <VerMais href="/ranking" noCartao>
        Ver a liga
      </VerMais>,
    )
    expect(noCartao).not.toContain('kz-botao')
    expect(noCartao.indexOf('<svg')).toBeGreaterThan(noCartao.indexOf('Ver a liga'))
  })

  test('a porta com a mão continua sendo um link só, com o nome do lugar', () => {
    const porta = html(
      <Porta href="/trilhas" nome="Aprender" icone={Lightbulb} cor="verde" arte={<i />} comMao />,
    )
    expect(porta).toContain('kz-porta--mao')
    expect(porta.match(/<a /g)).toHaveLength(1)
    expect(porta).toContain('Aprender')
  })

  test('sem arte, a porta com a mão mostra o desenho do lugar em cima', () => {
    const porta = html(<Porta href="/criar" nome="Criar" icone={Lightbulb} cor="roxo" comMao />)
    expect(porta).toContain('kz-porta__arte')
    expect(porta).toContain('lucide-lightbulb')
    expect(porta).toContain('lucide-pointer')
  })

  test('a porta cheia tem a cor nas sete faixas e guarda o desenho do assunto ao lado da mão', () => {
    const porta = (comMao: boolean) =>
      html(
        <Porta
          href="/como-fazer/colecao/estudio"
          nome="Estúdio"
          icone={Lightbulb}
          cor="azul"
          cheia
          comMao={comMao}
        />,
      )
    expect(porta(false)).toContain('kz-porta--cheia')
    expect(porta(false).match(/lucide-lightbulb/g)).toHaveLength(1)
    expect(porta(true)).toContain('kz-porta__arte')
    expect(porta(true)).toContain('lucide-pointer')
  })

  test('o passo a passo mostra o botão, o número e a frase de cada passo, em ordem', () => {
    const lista = html(
      <PassoAPasso
        passos={[
          { icone: Lightbulb, cor: 'amarelo', texto: 'Toque em Dica.' },
          { icone: Lightbulb, cor: 'azul', texto: 'Leia a frase.' },
        ]}
      />,
    )
    expect(lista.startsWith('<ol')).toBe(true)
    expect(lista.match(/<li/g)).toHaveLength(2)
    expect(lista.indexOf('Toque em Dica.')).toBeLessThan(lista.indexOf('Leia a frase.'))
    expect(lista).not.toContain('data-lado-a-lado')
    expect(
      html(<PassoAPasso passos={[{ icone: Lightbulb, cor: 'azul', texto: 'Leia.' }]} ladoALado />),
    ).toContain('data-lado-a-lado')
  })

  test('sem lugar marcado pela ferramenta, o painel da plataforma fica preso no lado da tela', () => {
    const tela = html(
      <LugaresDoPainel>
        <LugarDoPainel />
        <PainelDaPlataforma aoCeder={() => {}}>Me ajuda</PainelDaPlataforma>
      </LugaresDoPainel>,
    )
    expect(tela).toContain('kz-lugar-do-painel--preso')
    expect(html(<PainelDaPlataforma aoCeder={() => {}}>Me ajuda</PainelDaPlataforma>)).toContain(
      '--preso',
    )
  })
})

describe('Dias seguidos', () => {
  const semana = [true, true, false, false, false, false, false]

  test('na página dos dias, todo dia tem o foguinho, e só o feito fica aceso', () => {
    const fogo = html(<Semana feitos={semana} hoje={1} fogo />)
    expect(fogo.match(/lucide-flame/g)).toHaveLength(7)
    expect(fogo.match(/data-feito/g)).toHaveLength(2)
    expect(html(<Semana feitos={semana} hoje={1} />)).not.toContain('lucide-flame')
  })

  test('o período é tocado no primeiro e no último dia, em qualquer ordem', () => {
    const vazio = { inicio: null, fim: null }
    const comeco = tocarDia(vazio, '2027-01-05')
    expect(comeco).toEqual({ inicio: '2027-01-05', fim: null })
    expect(tocarDia(comeco, '2027-01-01')).toEqual({ inicio: '2027-01-01', fim: '2027-01-05' })
    const inteiro = tocarDia(comeco, '2027-01-08')
    expect(inteiro).toEqual({ inicio: '2027-01-05', fim: '2027-01-08' })
    expect(tocarDia(inteiro, '2027-01-02')).toEqual({ inicio: '2027-01-02', fim: null })
  })

  test('as duas semanas começam hoje, passam pela virada do ano e dizem cada dia por extenso', () => {
    const hoje = new Date(2026, 11, 28)
    expect(proximosDias(hoje, 14).at(-1)).toBe('2027-01-10')
    expect(diaPorExtenso('2027-01-02')).toBe('sábado, 2 de janeiro')
    const dias = html(
      <Dias
        rotulo="Dias da viagem"
        hoje={hoje}
        periodo={{ inicio: '2027-01-01', fim: '2027-01-05' }}
        onMudar={nada}
      />,
    )
    expect(dias.match(/<button/g)).toHaveLength(14)
    expect(dias.match(/aria-pressed="true"/g)).toHaveLength(5)
    expect(dias).toContain('aria-label="segunda-feira, 28 de dezembro"')
  })
})

test('a conquista que falta fica sem cor, diz como ganhar e mostra a conta', () => {
  const falta = html(
    <Conquista icone={Lightbulb} cor="rosa" nome="Semana em chamas" frase="7 dias" falta>
      <Progresso feito={5} total={7} rotulo="Semana em chamas" conta="5 de 7" />
    </Conquista>,
  )
  expect(falta).toContain('Para ganhar: ')
  expect(falta).toContain('5 de 7')
  expect(falta).not.toContain('--kz-rosa')
  const ganha = html(<Conquista icone={Lightbulb} cor="rosa" nome="Na mosca!" frase="Acertou" />)
  expect(ganha).toContain('--kz-rosa')
  expect(ganha).not.toContain('Para ganhar')
})
