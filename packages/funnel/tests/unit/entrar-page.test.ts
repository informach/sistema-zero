import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ENTRAR_TEXTOS, entrarLinks } from '../../src/content/entrar'
import { isRateLimitedGetPath } from '../../src/lib/rate-limit-paths'

// `/entrar` pela proposta Família de 03/12/2026: o Família (adultos) e o Kids (criança). O cartão
// da instituição saiu com o produto de instituições.

const SRC = join(import.meta.dir, '..', '..', 'src')
const ler = (caminho: string) => readFileSync(join(SRC, caminho), 'utf8')

/** Todas as frases da página, para as guardas de cópia. */
function frases(valor: unknown): string[] {
  if (typeof valor === 'string') return [valor]
  if (valor && typeof valor === 'object') return Object.values(valor).flatMap(frases)
  return []
}

describe('os textos de /entrar', () => {
  test('o alto, o título e o texto', () => {
    expect(ENTRAR_TEXTOS.ajudaLink).toBe('Preciso de ajuda para entrar')
    expect(ENTRAR_TEXTOS.titulo).toBe('Onde você quer entrar?')
    expect(ENTRAR_TEXTOS.tituloDaPagina).toBe('Entrar | Sistema Zero')
    expect(ENTRAR_TEXTOS.texto).toContain('a criança nunca usa o login de um adulto')
  })

  test('dois cartões, como na proposta: Família para os adultos e Kids para a criança', () => {
    expect(ENTRAR_TEXTOS.familia.titulo).toBe('Sistema Zero Família')
    expect(ENTRAR_TEXTOS.familia.texto).toContain(
      'e-mail e a sua senha ou com o código enviado ao seu e-mail',
    )
    expect(ENTRAR_TEXTOS.familia.botao).toBe('Entrar no Família')
    expect(ENTRAR_TEXTOS.kids.titulo).toBe('Sistema Zero Kids')
    expect(ENTRAR_TEXTOS.kids.texto).toContain('aparelho que o responsável autorizou')
    expect(ENTRAR_TEXTOS.kids.botao).toBe('Entrar no Kids')
    expect(Object.keys(ENTRAR_TEXTOS)).not.toContain('trabalho')
  })

  test('nada de instituição, de escola nem de promessa do que ainda não existe', () => {
    const texto = frases(ENTRAR_TEXTOS).join(' ').toLowerCase()
    for (const palavra of ['institui', 'escola', 'professor', 'turma', 'clínica', 'trabalho'])
      expect(texto.includes(palavra)).toBe(false)
  })

  test('as guardas de cópia: sem travessão, sem "IA", sem "em breve" e sem preço', () => {
    for (const frase of frases(ENTRAR_TEXTOS)) {
      expect(frase.includes('—')).toBe(false)
      expect(/\bIA\b/.test(frase)).toBe(false)
      expect(/em breve|em preparação/i.test(frase)).toBe(false)
      expect(/R\$|oferta|pagamento/i.test(frase)).toBe(false)
    }
  })
})

describe('os links de /entrar', () => {
  test('pelas URLs do ambiente, sem barra dupla', () => {
    const links = entrarLinks({
      familiaUrl: 'https://familia.example//',
      kidsUrl: 'https://kids.example//',
    })
    expect(links).toEqual({
      familia: 'https://familia.example/login',
      kids: 'https://kids.example/login/aluno',
      ajuda: 'https://kids.example/ajuda/entrar',
    })
    for (const link of Object.values(links))
      expect(link.replace('https://', '')).not.toContain('//')
  })

  test('sem a barra final, o mesmo resultado', () => {
    expect(
      entrarLinks({ familiaUrl: 'http://localhost:3007', kidsUrl: 'http://localhost:3008' }),
    ).toEqual({
      familia: 'http://localhost:3007/login',
      kids: 'http://localhost:3008/login/aluno',
      ajuda: 'http://localhost:3008/ajuda/entrar',
    })
  })
})

describe('a página e o rodapé', () => {
  const pagina = ler('pages/entrar.astro')

  test('fora do cache e dos buscadores, no tema Kids, com o rodapé de sempre', () => {
    expect(pagina).toContain('export const prerender = false')
    expect(pagina).toContain("Astro.response.headers.set('cache-control', 'no-store')")
    expect(pagina).toContain("Astro.response.headers.set('x-robots-tag', 'noindex')")
    expect(pagina).toContain('htmlClass="theme-kids"')
    expect(pagina).toContain('noindex')
    expect(pagina).toContain('<Footer audience="kids" />')
    expect(pagina).toContain('/img/logo-sistema-zero.svg')
  })

  test('os links saem de entrarLinks com as URLs que o funil já tem', () => {
    expect(pagina).toContain(
      'entrarLinks({ familiaUrl: env.COMMUNITY_URL, kidsUrl: env.KIDS_COMMUNITY_URL })',
    )
  })

  test('"Preciso de ajuda para entrar" leva à seção #ajuda, com o link da ajuda', () => {
    expect(pagina).toContain('href="#ajuda"')
    expect(pagina).toContain('id="ajuda"')
    expect(pagina).toContain('href={links.ajuda}')
  })

  test('a página não chama a borda: fora do teto de GET por IP', () => {
    expect(isRateLimitedGetPath('/entrar')).toBe(false)
    expect(pagina.includes('gateway')).toBe(false)
  })

  test('o rodapé do site ganhou "Entrar" (/entrar), antes da Política de Privacidade', () => {
    const rodape = ler('components/Footer.astro')
    const entrar = rodape.indexOf('href="/entrar"')
    const privacidade = rodape.indexOf('href="/privacidade"')
    expect(entrar > 0).toBe(true)
    expect(entrar < privacidade).toBe(true)
    expect(rodape).toContain('{ENTRAR_TEXTOS.rodapeDoSite}')
  })
})
