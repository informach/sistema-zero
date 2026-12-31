import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { TemaDoMesView } from '../../src/components/familia/comunidade/tema-do-mes/tema-do-mes-view'
import { CriarView } from '../../src/components/familia/criar/criar-view'
import type {
  AcessoDaFerramenta,
  CriarDados,
  FerramentaComCriacoes,
  FerramentaDeCriar,
  ItemCriado,
  ResumoDaFerramenta,
} from '../../src/lib/criar'
import { hrefCriacao } from '../../src/lib/criar'
import { FALHOU, lido, type Read } from '../../src/lib/home-data'
import type { TemaDoMesRead } from '../../src/lib/tema-do-mes'
import { acervo } from './ideias'

/**
 * Criar e o Tema do mês da Mesa da família (lote 5) com os componentes reais e a moldura, como o
 * `server/criar.ts` entrega (já lidos). `?variacao=` escolhe: em Criar, `vazio` (nada criado, sem
 * criança), `falha` (todas as leituras falharam) e `fechado` (as ferramentas fechadas pelo plano);
 * no Tema do mês, `vazio` (já participou, prateleira vazia), `falha` (o tema não veio) e `fechado`
 * (sem a assinatura; o Hub nega o Mural e a prateleira some). Os nomes e números são só exemplo, os das pranchas.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = window.location.pathname
const variacao = new URLSearchParams(window.location.search).get('variacao')
const user = {
  id: MARIANA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

// Mesma referência de criar-pagina.test.tsx. Entre 0h e 3h UTC, São Paulo ainda está
// no dia anterior e usar o relógio da máquina deslocava o exemplo de "ontem".
const AGORA = new Date('2026-12-15T18:00:00.000Z')
/** `dias` atrás, às `hora`:`minuto` de São Paulo. */
const atras = (dias: number, hora = 14, minuto = 20) => {
  const at = new Date(AGORA.getTime() - dias * 86_400_000)
  at.setUTCHours(hora + 3, minuto, 0, 0)
  return at.toISOString()
}
const item = (
  ferramenta: FerramentaComCriacoes,
  n: number,
  nome: string,
  mudouEm: string,
): ItemCriado => ({
  ferramenta,
  id: `${ferramenta}-${n}`,
  nome,
  mudouEm,
  href:
    ferramenta === 'pensa'
      ? `/pensa?plano=pensa-${n}`
      : hrefCriacao(ferramenta, `${ferramenta}-${n}`),
})
const resumo = (itens: ItemCriado[], extra: Partial<ResumoDaFerramenta> = {}) =>
  lido({ total: itens.length, mais: false, itens, ...extra })

const ABERTAS: Record<FerramentaDeCriar, AcessoDaFerramenta> = {
  pensa: { kind: 'aberta' },
  pinta: { kind: 'aberta' },
  molda: { kind: 'aberta' },
  estudio: { kind: 'aberta' },
  sonora: { kind: 'aberta' },
  'meu-computador': { kind: 'aberta' },
}

const familia =
  variacao === 'familia' || !variacao || variacao === 'fechado' || variacao === 'falha'
const planos = {
  vivi: '/cursos/como-ajudar-seu-filho-autista-nas-frustracoes',
  helena: '/cursos/transformando-o-vilao-em-aliado',
}
function criar(): CriarDados {
  if (
    variacao &&
    ['avulso', 'helena', 'rotina', 'familia', 'vivi', 'salvo', 'casa', 'blocos', 'chave'].includes(
      variacao,
    )
  ) {
    const bloqueio = { kind: 'fechada', motivo: 'plan' } as const
    const avulso = variacao === 'avulso' || variacao === 'helena'
    return {
      acesso: avulso
        ? { ...ABERTAS, pensa: bloqueio, pinta: bloqueio, molda: bloqueio, estudio: bloqueio }
        : variacao === 'blocos'
          ? { ...ABERTAS, estudio: { kind: 'fechada', motivo: 'no-blocks' } }
          : ABERTAS,
      ideia:
        variacao === 'vivi'
          ? 'vivi'
          : variacao === 'rotina'
            ? 'rotina'
            : variacao === 'casa'
              ? 'casa'
              : variacao === 'blocos' || variacao === 'chave'
                ? 'helena'
                : null,
      cursos:
        variacao === 'avulso'
          ? { vivi: planos.vivi }
          : variacao === 'helena'
            ? { helena: planos.helena }
            : planos,
      resumos: {
        pensa: resumo([]),
        pinta: resumo(
          variacao === 'salvo' ? [item('pinta', 1, 'Nossa manhã em três cenas', atras(0))] : [],
        ),
        molda: resumo([]),
        estudio: resumo([]),
        sonora: resumo([], avulso ? { soNoAparelho: true } : {}),
      },
      trilha: null,
      experimentos: familia ? lido([]) : null,
      mural: avulso ? null : lido([]),
      acessoFalhou: false,
      muralDoCurso: false,
    }
  }

  if (variacao === 'falha')
    return {
      acesso: {
        pensa: { kind: 'consultando' },
        pinta: { kind: 'consultando' },
        molda: { kind: 'consultando' },
        estudio: { kind: 'consultando' },
        sonora: { kind: 'aberta' },
        'meu-computador': { kind: 'aberta' },
      },
      resumos: {
        pensa: FALHOU,
        pinta: FALHOU,
        molda: FALHOU,
        estudio: FALHOU,
        sonora: FALHOU,
      },
      trilha: null,
      experimentos: FALHOU,
      mural: FALHOU,
      acessoFalhou: true,
      muralDoCurso: false,
    }
  if (variacao === 'vazio')
    return {
      acesso: ABERTAS,
      resumos: {
        pensa: resumo([]),
        pinta: resumo([]),
        molda: resumo([]),
        estudio: resumo([], { publicados: 0 }),
        sonora: resumo([]),
      },
      trilha: null,
      experimentos: null,
      mural: lido([]),
      acessoFalhou: false,
      muralDoCurso: false,
    }
  const fechado = variacao === 'fechado'
  const pinta: Read<ResumoDaFerramenta> = lido({
    total: 24,
    proxima: { cursor: 'dois', epoch: null },
    mais: true,
    itens: [
      item('pinta', 1, 'Coruja da floresta', atras(4, 10, 12)),
      item('pinta', 2, 'Árvore do quintal', atras(9)),
      ...Array.from({ length: 22 }, (_, n) =>
        item('pinta', n + 3, `Esboço ${n + 1}`, atras(20 + n)),
      ),
    ],
  })
  return {
    viewerId: MARIANA,
    acesso: fechado
      ? {
          ...ABERTAS,
          pensa: { kind: 'fechada', motivo: 'plan' },
          pinta: { kind: 'fechada', motivo: 'plan' },
          molda: { kind: 'fechada', motivo: 'plan' },
          estudio: { kind: 'fechada', motivo: 'no-blocks' },
        }
      : ABERTAS,
    resumos: {
      pensa: resumo([
        item('pensa', 1, 'Jogo da hora de dormir', atras(1, 21, 5)),
        item('pensa', 2, 'Caça ao tesouro', atras(12)),
        item('pensa', 3, 'Quiz das capitais', atras(30)),
      ]),
      pinta,
      molda: fechado ? FALHOU : resumo([item('molda', 1, 'Farol', atras(14))]),
      estudio: resumo(
        [
          item('estudio', 1, 'Noite de estrelas', atras(0)),
          item('estudio', 2, 'Labirinto do quintal', atras(16)),
        ],
        { publicados: 1 },
      ),
      sonora: resumo([
        item('sonora', 1, 'Festa na lua', atras(1, 9, 40)),
        item('sonora', 2, 'Banda da praia', atras(6)),
      ]),
    },
    trilha: fechado ? null : { href: '/aprender/trilhas/criacao-de-jogos' },
    experimentos: lido([
      {
        demoId: 'demo-1',
        titulo: 'Sequência de passos',
        biblioteca: 'Biblioteca de lógica',
        criadoEm: atras(2),
        href: `/aprender/bibliotecas/experimentar?crianca=${THEO}&revisao=r1`,
      },
      {
        demoId: 'demo-2',
        titulo: 'Contar até três',
        biblioteca: null,
        criadoEm: atras(8),
        href: `/aprender/bibliotecas/experimentar?crianca=${SOFIA}&revisao=r2`,
      },
    ]),
    mural: lido([
      {
        id: 'a1',
        titulo: 'Noite de estrelas',
        capa: null,
        autor: 'adulto',
        nome: 'Mariana',
        faixa: null,
        href: '/jogar/a1',
      },
      {
        id: 'c1',
        titulo: 'Noite no farol',
        capa: null,
        autor: 'crianca',
        nome: 'Sofia',
        faixa: 'construtor',
        href: 'https://kids.exemplo/jogar/c1',
      },
      {
        id: 'c2',
        titulo: 'A chave colorida',
        capa: null,
        autor: 'crianca',
        nome: 'Theo',
        faixa: 'explorador',
        href: 'https://kids.exemplo/jogar/c2',
      },
      {
        id: 'a2',
        titulo: 'Labirinto do quintal',
        capa: null,
        autor: 'adulto',
        nome: 'Rafael',
        faixa: null,
        href: '/jogar/a2',
      },
    ]),
    acessoFalhou: false,
    muralDoCurso: fechado,
  }
}

function tema(): TemaDoMesRead {
  if (variacao === 'falha') return { kind: 'falhou' }
  const vazio = variacao === 'vazio'
  const fechado = variacao === 'fechado'
  const ano = AGORA.getFullYear()
  const mes = String(AGORA.getMonth() + 1).padStart(2, '0')
  return {
    kind: 'ok',
    dados: {
      chave: `m:${ano}-${mes}`,
      titulo: 'Luz no escuro',
      descricao: 'Um jogo em que alguém precisa achar o caminho com pouca luz.',
      participou: vazio,
      fechado,
      prateleira: fechado
        ? { state: 'fechado' }
        : vazio
          ? { state: 'ok', value: { jogos: [], total: 0 } }
          : {
              state: 'ok',
              value: {
                total: 9,
                jogos: [
                  {
                    id: 't1',
                    titulo: 'Luz no escuro',
                    capa: null,
                    autor: 'Rafa Inventa',
                    jogadas: 22,
                    href: '/jogar/t1',
                  },
                  {
                    id: 't2',
                    titulo: 'Vagalumes no quintal',
                    capa: null,
                    autor: 'Céu de Abril',
                    jogadas: 17,
                    href: '/jogar/t2',
                  },
                  {
                    id: 't3',
                    titulo: 'A lanterna perdida',
                    capa: null,
                    autor: 'Mar Calmo',
                    jogadas: 9,
                    href: '/jogar/t3',
                  },
                ],
              },
            },
      trilha: { href: '/aprender/trilhas/criacao-de-jogos' },
    },
  }
}

function Tela() {
  if (pathname === '/comunidade/tema-do-mes')
    return <TemaDoMesView tema={tema()} viewerId={MARIANA} />
  return <CriarView dados={{ ...criar(), acervo }} agora={AGORA.toISOString()} />
}

function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca={familia}
            criancas={
              familia
                ? [
                    { id: THEO, name: 'Theo', band: 'explorador' },
                    { id: SOFIA, name: 'Sofia', band: 'construtor' },
                  ]
                : []
            }
            nickname="Lua Criadora"
          >
            <Tela />
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
