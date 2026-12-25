import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { Lightbulb } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  Abas,
  AvisoCurto,
  AvisoDeFalha,
  Botao,
  BotaoComFigura,
  Campo,
  Cartao,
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
  Ouvir,
  Parada,
  Passos,
  Selo,
  Voltar,
} from '../../src/kids'

const nada = () => {}
const css = async () =>
  (await Bun.file(join(import.meta.dir, '../../src/kids/pecas.css')).text()).replaceAll(
    '\r\n',
    '\n',
  )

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
      'Botões maiores: Os botões ficam maiores.',
      'Menos movimento: As coisas param de mexer.',
      'Palavras junto aos ícones: O nome aparece embaixo das figuras.',
      'Botão para ouvir: O Zappy lê para você.',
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
    const daPeca = [
      '--kz-cor',
      '--kz-degrau',
      '--kz-tinta',
      '--kz-lado',
      '--kz-vezes',
      '--kz-estrela-lado',
      '--kz-barra',
      '--kz-vez',
      '--kz-colunas',
      '--kz-no-tablet',
    ]
    const faltam = [...usadas].filter(
      (nome) => nome && !daPeca.includes(nome) && !regua.includes(`${nome}:`),
    )
    expect(faltam).toEqual([])
  })
})
