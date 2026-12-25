import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { KidsLockedClube } from '../src/components/kids/kids-locked-clube'
import { KidsLockedMolda } from '../src/components/kids/kids-locked-molda'
import { KidsLockedMural } from '../src/components/kids/kids-locked-mural'
import { KidsLockedPensa } from '../src/components/kids/kids-locked-pensa'
import { KidsLockedPinta } from '../src/components/kids/kids-locked-pinta'
import {
  KidsLockedProduct,
  LOCKED_PRODUCT_ASK,
  LOCKED_PRODUCTS,
  type LockedProductId,
  lockedProductText,
} from '../src/components/kids/kids-locked-product'
import { KidsLockedStudio } from '../src/components/kids/kids-locked-studio'
import { toolInBand, toolOpensAtBand } from '../src/lib/tool-opens-at'
import { linhasVisiveis, listarFontes, varrerCopy } from './helpers/copy-scan'
import { kidsTools, kidsToolsInBand, staffTools } from './learner-tools-fixtures'

/**
 * A tela do produto bloqueado prometia "fica tudo liberado" com a assinatura (20/10/2026). Era
 * falso: na Comunidade as ferramentas chegam com a faixa etária, e só o Clube e o Mural abrem
 * direto com a assinatura. Este guarda reprova a promessa em qualquer texto de tela do app e
 * trava a copy aprovada das seis telas, o botão e o UTM do link de continuidade.
 */
afterEach(cleanup)

const PROMESSA = /tudo liberado/i

describe('nenhuma tela promete "tudo liberado"', () => {
  test('o src/ não tem a frase fora de comentário', () => {
    // Anti-vácuo: guarda que não lê nada aprova tudo.
    expect(listarFontes().length).toBeGreaterThan(100)
    expect(varrerCopy((texto) => PROMESSA.test(texto))).toEqual([])
  })

  test('o detector pega a frase e ignora comentário', () => {
    const achar = (fonte: string) => linhasVisiveis(fonte).filter((l) => PROMESSA.test(l.texto))
    expect(achar('<p>Assim que você entrar, fica tudo liberado pra você</p>')).toHaveLength(1)
    expect(achar("const t = 'Tudo liberado'")).toHaveLength(1)
    expect(achar('// a tela antiga dizia "tudo liberado"')).toEqual([])
  })
})

describe('a faixa vem da política das faixas, nunca digitada', () => {
  test('cada ferramenta chega na faixa que a política padrão diz', () => {
    const faisca = kidsToolsInBand('faisca')
    expect(toolOpensAtBand('estudio-completo', faisca)).toBeNull()
    expect(toolInBand('estudio-completo', faisca)).toBe(true)
    // O quadro manual do Pensa está disponível desde a entrada; IA tem autorização própria.
    expect(toolOpensAtBand('pensa', faisca)).toBeNull()
    expect(toolOpensAtBand('pensa', kidsToolsInBand('explorador'))).toBeNull()
  })

  test('sem as ferramentas, sem faixa conhecida ou na equipe, nenhuma faixa é citada', () => {
    expect(toolOpensAtBand('pensa', null)).toBeNull()
    expect(toolOpensAtBand('pensa', kidsToolsInBand(null))).toBeNull()
    expect(toolOpensAtBand('pensa', staffTools)).toBeNull()
    expect(toolInBand('pensa', null)).toBe(false)
  })
})

describe('quem já tem a ferramenta e a assinatura acabou', () => {
  test('a ferramenta já faz parte das ferramentas dela', () => {
    expect(toolInBand('pinta', kidsTools(['studio', 'pinta']))).toBe(true)
    // A ausência do Zappy não fecha o quadro manual.
    expect(toolInBand('pensa', kidsTools(['pensa']))).toBe(true)
  })

  test('a frase diz que a ferramenta volta a abrir com a assinatura', () => {
    expect(lockedProductText('pinta', null, true)).toBe(
      'O Pinta já faz parte das suas ferramentas. Com a assinatura, ele volta a abrir para você. Chame o seu responsável para ver com você como entrar na Comunidade.',
    )
    render(<KidsLockedPinta earned />)
    expect(
      screen.getByText(
        'O Pinta já faz parte das suas ferramentas. Com a assinatura, ele volta a abrir para você. Chame o seu responsável para ver com você como entrar na Comunidade.',
      ),
    ).toBeTruthy()
  })
})

describe('a copy aprovada das seis telas', () => {
  const TELAS: { id: LockedProductId; render: () => ReturnType<typeof render> }[] = [
    { id: 'estudio', render: () => render(<KidsLockedStudio />) },
    { id: 'pinta', render: () => render(<KidsLockedPinta />) },
    { id: 'pensa', render: () => render(<KidsLockedPensa opensAt="construtor" />) },
    { id: 'molda', render: () => render(<KidsLockedMolda opensAt="construtor" />) },
    { id: 'clube', render: () => render(<KidsLockedClube />) },
    { id: 'mural', render: () => render(<KidsLockedMural />) },
  ]

  test.each(TELAS)('$id: pílula, título, pedido ao responsável e link com UTM', ({
    id,
    render: montar,
  }) => {
    const { container } = montar()
    const nome = LOCKED_PRODUCTS[id].name
    expect(screen.getByText('Parte da Comunidade')).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: `O ${nome} faz parte da Comunidade dos Criadores` }),
    ).toBeTruthy()
    expect(container.textContent).toContain(
      'Chame o seu responsável para ver com você como entrar na Comunidade.',
    )
    const link = screen.getByRole('link', { name: 'Ver com o meu responsável' })
    expect(link.getAttribute('href')).toBe(
      `https://sistemazero.com.br/kids/comunidade-dos-criadores/oferta/continuar?utm_source=plataforma&utm_medium=app&utm_content=ferramenta-${LOCKED_PRODUCTS[id].slug}&lugar=crianca-produto-fechado`,
    )
    expect(link.getAttribute('href')).toContain('utm_content=ferramenta-')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(container.textContent).not.toMatch(PROMESSA)
  })

  test('até o Inventor a página da assinatura só abre depois de "Um adulto está aqui"', () => {
    const raiz = document.documentElement
    try {
      for (const faixa of ['faisca', 'explorador', 'construtor', 'inventor']) {
        raiz.dataset.band = faixa
        render(<KidsLockedClube />)
        expect([faixa, screen.queryAllByRole('link', { name: /responsável/ }).length]).toEqual([
          faixa,
          0,
        ])
        fireEvent.click(screen.getByRole('button', { name: 'Ver com o meu responsável' }))
        const link = screen.getByRole('link', { name: 'Um adulto está aqui' })
        expect(link.getAttribute('href')).toContain('utm_content=ferramenta-clube')
        expect(link.getAttribute('target')).toBe('_blank')
        cleanup()
      }
      raiz.dataset.band = 'realizador'
      render(<KidsLockedClube />)
      expect(
        screen.getByRole('link', { name: 'Conhecer a Comunidade' }).getAttribute('href'),
      ).toContain('utm_content=ferramenta-clube')
    } finally {
      delete raiz.dataset.band
    }
  })

  test('as ferramentas citam a faixa pelo nome', () => {
    expect(lockedProductText('pensa', 'construtor')).toBe(
      'Na Comunidade, cada faixa traz ferramentas novas. O Pensa chega na faixa Construtor. Chame o seu responsável para ver com você como entrar na Comunidade.',
    )
    // Sem faixa à frente que traga a ferramenta, a frase da faixa sai inteira.
    expect(lockedProductText('pensa', null)).toBe(
      'Na Comunidade, cada faixa traz ferramentas novas. Chame o seu responsável para ver com você como entrar na Comunidade.',
    )
  })

  test('o Clube e o Mural abrem com a assinatura', () => {
    expect(lockedProductText('mural')).toBe(
      'Com a assinatura, o Mural abre para você publicar e comentar. Chame o seu responsável para ver com você como entrar na Comunidade.',
    )
    expect(lockedProductText('clube')).toBe(
      'Com a assinatura, o Clube abre para você conversar com a turma e mostrar as suas criações. Chame o seu responsável para ver com você como entrar na Comunidade.',
    )
  })

  test('as frases novas seguem a Light Copy', () => {
    const frases = [
      'Parte da Comunidade',
      'Ver com o meu responsável',
      LOCKED_PRODUCT_ASK,
      ...(Object.keys(LOCKED_PRODUCTS) as LockedProductId[]).flatMap((id) => [
        `O ${LOCKED_PRODUCTS[id].name} faz parte da Comunidade dos Criadores`,
        lockedProductText(id, 'construtor'),
        lockedProductText(id, null),
        lockedProductText(id, null, true),
      ]),
    ]
    for (const frase of frases) {
      expect({ frase, ruim: /[!?—–]|\p{Extended_Pictographic}/u.test(frase) }).toEqual({
        frase,
        ruim: false,
      })
    }
  })

  test('o componente aceita o produto sem faixa', () => {
    render(<KidsLockedProduct product="estudio" title="Estúdio Completo" intro="x" preview={[]} />)
    expect(
      screen.getByText(
        'Na Comunidade, cada faixa traz ferramentas novas. Chame o seu responsável para ver com você como entrar na Comunidade.',
      ),
    ).toBeTruthy()
  })
})

describe('o Pensa bloqueado mostra o que o Pensa faz de verdade', () => {
  test('a prévia são os três passos, sem a promessa antiga de desenhar telas', () => {
    const { container } = render(<KidsLockedPensa opensAt="construtor" />)
    const itens = [...container.querySelectorAll('li')].map((item) => item.textContent)
    expect(itens).toEqual([
      '1Registre ideias com palavras, desenhos e imagens',
      '2Ligue e organize as ideias no seu quadro',
      '3Retome o quadro e experimente outras possibilidades',
    ])
    expect(container.textContent).not.toMatch(/telas e o fluxo/)
  })
  test('quem já tem o Pensa nas ferramentas lê que nada se perde, sem prometer jogos que talvez não existam', () => {
    render(<KidsLockedPensa earned />)
    expect(screen.getByText(/Suas ideias guardadas continuam aqui/)).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/Os seus jogos e os planos estão guardados/)
  })
})
