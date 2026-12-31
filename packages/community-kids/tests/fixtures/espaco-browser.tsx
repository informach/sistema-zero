import { AGE_BAND_DEFINITIONS, isAgeBand } from '@sistemazero/core/age-bands'
import { AVATAR_CATALOG, drawAvatar } from '@sistemazero/core/avatar'
import {
  applyMoradaPlacement,
  createMoradaHouse,
  MORADA_CATALOG,
  moradaPlace,
  moradaPlaceOnSurface,
  moradaPrice,
} from '@sistemazero/core/morada'
import { desde, Grade, Porta, Selo } from '@sistemazero/member-shell/components/kids'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { Award, Medal, Palette } from 'lucide-react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AvatarConfiguratorClient } from '../../src/components/kids/avatar3d/configurator-client'
import { Adesivos, PrimeiroAdesivo } from '../../src/components/kids/espaco/adesivos'
import { MeusCertificados } from '../../src/components/kids/espaco/certificados'
import {
  AcabouDeGanhar,
  Conquistas,
  ConquistasNaFaisca,
  PrimeiraConquista,
} from '../../src/components/kids/espaco/conquistas'
import { DiarioCurto, MeuDiario } from '../../src/components/kids/espaco/diario'
import { DiasSeguidos, FogoNaFaisca } from '../../src/components/kids/espaco/dias'
import { DoMeuJeito, DoMeuJeitoNaFaisca } from '../../src/components/kids/espaco/do-meu-jeito'
import { MinhasFaixas } from '../../src/components/kids/espaco/faixas'
import { MeusBlocos } from '../../src/components/kids/espaco/ferramentas'
import { Percurso } from '../../src/components/kids/espaco/percurso'
import { PortaDoRanking, Portas } from '../../src/components/kids/espaco/portas'
import {
  QuemEuSou,
  QuemEuSouNaFaisca,
  SeloDaLiga,
} from '../../src/components/kids/espaco/quem-eu-sou'
import { type Placar, RankingELiga } from '../../src/components/kids/espaco/ranking'
import { KidsBand } from '../../src/components/kids/kids-band'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { ChamarAdulto } from '../../src/components/kids/moldura/chamar-adulto'
import { EstadosDaFaixaKids } from '../../src/components/kids/moldura/estados-da-faixa-kids'
import { voltarPara } from '../../src/components/kids/nav'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { RoomBuilder } from '../../src/components/kids/room/room-builder'
import { ToolArt } from '../../src/components/kids/tool-art'
import { CONQUISTAS } from '../../src/lib/conquistas'
import { chaveDoDiario, type EntradaDoDiario } from '../../src/lib/diario-de-testes'
import type { FaixaDoCaminho } from '../../src/lib/minhas-faixas'
import type { LeagueMeView, RankingLeaderboardView } from '../../src/lib/types'
import { blocosDoPerfil } from '../../src/server/meus-blocos'

/**
 * O Meu espaço nas sete faixas, sozinho: `?faixa=<faixa>&tela=<espaco|conquistas|…>&cena=<cheia|…>`.
 * As partes são as do app, na ordem das páginas; as pessoas, os números e o BFF são de mentira.
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'espaco'
const cena = params.get('cena') ?? 'cheia'
const pedida = params.get('faixa')
const faixa = isAgeBand(pedida) ? pedida : 'explorador'
const naFaisca = faixa === 'faisca'
const comPercurso = desde(faixa, 'construtor')
const vazia = cena === 'vazia'
const EU = '33333333-3333-4333-8333-333333333333'
const FOTO = '/ilustra/debinha-flat-rosto.webp'
const capa = (nome: string) => `/ilustra/explorador/${nome}.svg`

const certificado = (i: number, courseTitle: string, revokedAt: string | null = null) => ({
  id: `55555555-5555-4555-8555-55555555555${i}`,
  serial: `SZ-2026-048${i}`,
  studentName: 'Ana',
  courseTitle,
  courseRef: `curso-${i}`,
  completedAt: '2026-12-12T15:00:00.000Z',
  issuedAt: '2026-12-12T15:00:00.000Z',
  revokedAt,
})
const DOIS = [
  certificado(2, 'O sapo na lagoa', cena === 'conferindo' ? '2026-12-20T12:00:00.000Z' : null),
  certificado(3, 'Construindo soluções matemáticas'),
]

/** O quarto do BFF de mentira, só na memória. */
const casa = {
  house: createMoradaHouse(),
  revision: 0,
  owned: Object.keys(MORADA_CATALOG.pieces).filter((id) => id.startsWith('trophy/')),
}
if (cena === 'parede' || cena === 'em-cima') {
  const colocar = (peca: ReturnType<typeof moradaPlace>) => {
    if (!peca.valid) throw new Error(peca.reason)
    casa.house = applyMoradaPlacement(casa.house, peca)
    casa.owned.push(peca.instance.pieceId)
    return peca.instance.id
  }
  if (cena === 'parede') {
    colocar(moradaPlace(casa.house, 'moveis/quadros/quadro_montanhas_entardecer', [-2, -3]))
  } else {
    const mesa = colocar(
      moradaPlace(casa.house, 'moveis/mesas/mesa_centro_prateleira_madeira', [-2, 0]),
    )
    colocar(
      moradaPlaceOnSurface(
        casa.house,
        'moveis/objetos/radio_portatil',
        { parentId: mesa, slotId: 'slot_tampo' },
        [-2, 0],
      ),
    )
  }
}
let moedas = cena === 'sem-moedas' ? 5 : 250
if (cena === 'primeira') localStorage.removeItem('sz:quarto:guia')
else localStorage.setItem('sz:quarto:guia', '[1,2,3]')
function doQuarto(caminho: string, init?: RequestInit): Response | null {
  const corpo = typeof init?.body === 'string' ? JSON.parse(init.body) : null
  if (caminho === '/api/members/room')
    return Response.json({ balance: moedas, balanceUnlimited: false })
  if (caminho === '/api/members/house/buy') {
    moedas -= moradaPrice(corpo.pieceId).price
    casa.owned.push(corpo.pieceId)
    return Response.json({ alreadyOwned: false, balance: moedas })
  }
  if (caminho !== '/api/members/house') return null
  if (cena === 'falha') return Response.json({}, { status: 503 })
  if (!corpo) return Response.json(casa)
  if (cena === 'nao-guardou') return Response.json({}, { status: 503 })
  if (cena === 'duas-versoes' && casa.revision === 0) {
    casa.revision = 7
    return Response.json({ current: casa }, { status: 409 })
  }
  casa.house = corpo.house
  casa.revision += 1
  return Response.json(casa)
}

const fetchDaPagina = window.fetch.bind(window)
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : String(input), location.href)
  if (url.pathname.includes('certificates'))
    return cena === 'falha'
      ? Response.json({}, { status: 503 })
      : Response.json({
          certificates: vazia
            ? []
            : [certificado(1, 'O robô explorador'), ...(cena === 'um' ? [] : DOIS)],
          nextCursor: null,
          legacyState: cena === 'conferindo' ? 'classification_pending' : 'known',
        })
  if (url.pathname === '/api/study/profile' && (init?.method ?? 'GET') === 'GET')
    return Response.json({
      profileId: EU,
      detailsVersion: 1,
      authorizationVersion: 1,
      label: 'Ana',
      publicNickname: 'Ana',
      whatsapp: null,
      identityConfirmed: true,
    })
  // A requisição fica pendente enquanto a prova mede o estado intermediário.
  if (
    url.pathname === '/api/members/avatar' &&
    (cena === 'abrindo' || (cena === 'guardando' && (init?.method ?? 'GET') !== 'GET'))
  )
    return new Promise<Response>((_, rejeitar) => {
      init?.signal?.addEventListener('abort', () => rejeitar(init.signal?.reason), { once: true })
    })
  if (url.pathname === '/api/members/avatar' && (init?.method ?? 'GET') === 'GET') {
    if (cena === 'falha') return Response.json({}, { status: 503 })
    return Response.json({
      style: 'cute-v1',
      equipped: drawAvatar(AVATAR_CATALOG, 'lia', { filter: 'girl' }),
      filter: vazia ? null : 'girl',
      customized: !vazia,
      owned: [],
      photoUrl: FOTO,
      balance: cena === 'sem-moedas' ? 5 : 120,
    })
  }
  const quarto = tela === 'quarto' ? doQuarto(url.pathname, init) : null
  if (quarto) return quarto
  if (url.pathname === '/api/members/avatar' && cena === 'nao-guardou')
    return Response.json({}, { status: 503 })
  if (url.pathname === '/api/members/preferences') return Response.json({ palette: 'blue' })
  // Os modelos 3D quem responde é a prova (`pecas-3d.mjs`). O que a pessoa muda não vai a lugar nenhum.
  if (/^\/api\/(?!avatar3d|morada3d)/.test(url.pathname)) return Response.json({ ok: true })
  return fetchDaPagina(input, init)
}) as typeof window.fetch

const teste = (
  n: number,
  estado: EntradaDoDiario['estado'],
  hipotese: string,
  resultado: string,
): EntradaDoDiario => ({
  id: `teste-${n}`,
  quando: `2026-12-2${n}T15:00:00.000Z`,
  onde: 'O sapo na lagoa',
  href: `/cursos/sapo/aulas/a${n}`,
  caso: 'A folha fica mais longe',
  esperava: 'O sapo ainda alcança',
  hipotese,
  rotulo: 'suponho',
  mudanca: 'A distância da folha, de 3 para 6',
  resultado,
  estado,
})
localStorage.setItem(
  chaveDoDiario(EU) ?? '',
  JSON.stringify(
    vazia
      ? []
      : [
          teste(1, 'confirmada', 'O sapo cai na água', 'Ele caiu nas três vezes'),
          teste(2, 'ainda-nao', 'O pulo alcança com mais força', 'Passou por cima da folha'),
          teste(3, 'aberta', 'Duas folhas deixam mais fácil', ''),
        ],
  ),
)

const medalhas = Object.keys(CONQUISTAS).map((slug, i) => ({
  slug,
  unlockedAt: !vazia && i < 6 ? `2026-12-${String(20 - i).padStart(2, '0')}T12:00:00.000Z` : null,
})) as never
const FAIXAS: FaixaDoCaminho[] = [
  { faixa: 'faisca', nome: 'Faísca', estado: 'passou', frase: '2 trilhas completas' },
  { faixa: 'explorador', nome: 'Explorador', estado: 'agora', frase: 'Você está aqui' },
  { faixa: 'construtor', nome: 'Construtor', estado: 'proxima', frase: 'A próxima faixa' },
]
const CENA = [
  'sz_frame_cv_comecar',
  'sz_frame_cv_tocar',
  'sz_cv_andar',
  'sz_cv_pular',
  'sz_cv_ir_ate',
  'sz_cv_cara',
  'sz_cv_tamanho',
  'sz_cv_som',
  'sz_cv_nota',
]
const TREINO = ['sz_jt_scene', 'sz_jt_title', 'sz_jt_win_sound', 'sz_jt_draw']
const JOGO = [
  'jump_on_ground',
  'jump_terrain',
  'on_key',
  'on_jump',
  'draw_score',
  'draw_pixel_score',
  'load_vector_campaign_level',
  'world_follow_camera',
].map((x) => `sz_g2d_${x}`)
const MUNDO = [
  'setup',
  'terrain',
  'path',
  'water',
  'car',
  'horn',
  'car_lights',
  'car_paint',
  'daynight',
].map((x) => `sz_w3d_${x}`)
const MULTI = [
  'when_started',
  'when_player_joined',
  'when_player_left',
  'player_count',
  'set_team',
  'current_player',
  'pass_turn',
  'follow_player',
].map((x) => `multiplayer_${x}`)
const EXEMPLOS = {
  faisca: [CENA, TREINO],
  explorador: [CENA, TREINO, JOGO],
  construtor: [JOGO, TREINO],
  inventor: [JOGO, MULTI],
  arquiteto: [MUNDO, JOGO, TREINO],
  visionario: [MULTI, TREINO],
  realizador: [MUNDO, MULTI, JOGO],
}
const GRUPOS = blocosDoPerfil(vazia ? [] : EXEMPLOS[faixa].flat())
const FOGO = {
  atual: 5,
  recorde: 9,
  semana: [true, true, true, false, true, false, false],
  protetores: 1,
  deFerias: cena === 'ferias',
  feriasAte: cena === 'ferias' ? '2027-01-10' : null,
}

const pessoa = (position: number, xp: number, firstName: string | null, isMe = false) => ({
  position,
  xp,
  weeklyXp: xp,
  isMe,
  firstName,
  photoUrl: position % 3 === 0 ? null : position % 2 ? FOTO : '/ilustra/dede-flat-rosto.webp',
})
const GRUPO = ['Bia', 'Theo', 'Nina', 'Ana', 'Lara', 'Davi', 'Rafa', 'Gael', 'Malu', 'Caio', 'Iara']
const LIGA: LeagueMeView = {
  band: faixa,
  tier: 'prata',
  weekKey: 'w:2026-12-21',
  promotionCount: 2,
  relegationCount: 2,
  myPosition: 4,
  entries: GRUPO.map((nome, i) => pessoa(i + 1, 520 - i * 40, nome, nome === 'Ana')),
}
const MES: RankingLeaderboardView = {
  band: faixa,
  monthKey: 'm:2026-12',
  items: ['Theo', 'Bia', 'Nina', 'Iara', 'Davi', 'Caio'].map((nome, i) =>
    pessoa(i + 1, 980 - i * 60, nome),
  ),
  total: 42,
  limit: 20,
  nextCursor: null,
  me: pessoa(18, 440, 'Ana', true),
}
function placar<T>(dados: T): Placar<T> {
  if (cena === 'desligado' || cena === 'fora' || cena === 'conferir')
    return { situacao: cena, dados: null }
  return { situacao: 'ok', dados: cena === 'falha' ? null : dados }
}

const Pagina = ({ children }: { children: ReactNode }) => (
  <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
    {children}
  </KidsBand>
)
const alto = (titulo: string, frase?: string, lado?: ReactNode) => (
  <AltoDaPagina titulo={titulo} frase={frase} fala={[titulo]} voltar={voltarPara('/perfil')}>
    {lado}
  </AltoDaPagina>
)
const eu = {
  profileId: EU,
  nome: 'Ana',
  foto: FOTO,
  nomeDaFaixa: AGE_BAND_DEFINITIONS[faixa].defaultName,
  voz: false,
}
const cursoDoAdesivo = (n: number, title: string, done: boolean) =>
  ({
    id: `c${n}`,
    kind: 'course',
    slug: `curso-${n}`,
    title,
    done,
    coverImageUrl: capa('c-estrelas'),
    lessons: { done: done ? 4 : 1, total: 4 },
  }) as never

const TELAS: Record<string, () => ReactNode> = {
  espaco: () =>
    naFaisca ? (
      <Pagina>
        <h1 className="sr-only">Meu espaço</h1>
        <QuemEuSouNaFaisca {...eu} moedas="120" estrelas={vazia ? 0 : 2} />
        {vazia ? <PrimeiroAdesivo /> : null}
        <Adesivos
          cursos={[
            cursoDoAdesivo(1, 'Oi, Gato!', !vazia),
            cursoDoAdesivo(2, 'Toca que eu pulo', !vazia),
            cursoDoAdesivo(3, 'O sapo na lagoa', false),
          ]}
        />
        <ConquistasNaFaisca medalhas={medalhas} comDias />
        <MinhasFaixas faixas={FAIXAS} />
        <Grade colunas={2}>
          <li>
            <Porta
              como="a"
              href="#"
              nome="Minhas criações"
              icone={Palette}
              arte={
                <span className="kz-ladrilho">
                  <ToolArt tool="pinta" />
                </span>
              }
              cor="roxo"
              comMao
            />
          </li>
          <li>
            <Porta como="a" href="#" nome="Meus certificados" icone={Award} cor="azul" comMao />
          </li>
        </Grade>
        <MeusBlocos faixa={faixa} grupos={GRUPOS} abreOEstudio />
        <FogoNaFaisca fogo={FOGO} somenteLeitura={false} />
        <DoMeuJeitoNaFaisca viewerId={EU} paleta="blue" />
      </Pagina>
    ) : (
      <Pagina>
        <AltoDaPagina
          titulo="Meu espaço"
          frase="Seu personagem, suas criações e o que você já ganhou."
          fala={['Meu espaço']}
        />
        <QuemEuSou
          {...eu}
          faixa={faixa}
          comecando={vazia}
          seloDaLiga={<SeloDaLiga nome="Liga Prata" />}
        />
        {vazia ? <PrimeiraConquista acao="Vamos!" /> : null}
        {comPercurso && !vazia ? (
          <Percurso
            dias={{ atual: 5, recorde: 9 }}
            xp={1240}
            moedas="120"
            trilhas={['Jogos que pulam', 'Matemática']}
          />
        ) : null}
        <Portas
          hrefDasCriacoes="/criar#acervo"
          criacoes="24 criações"
          conquistas={{ ganhas: vazia ? 0 : 6, total: 37 }}
          certificados="2 cursos"
          portaDoRanking={<PortaDoRanking frase="4º na liga, 18º no mês" />}
          recorde={9}
        />
        <AcabouDeGanhar medalhas={medalhas} comDias />
        {desde(faixa, 'inventor') ? <DiarioCurto viewerId={EU} /> : null}
      </Pagina>
    ),
  conquistas: () => (
    <Pagina>
      {alto(
        'Minhas conquistas',
        'O que você já ganhou e o que falta.',
        <Selo tipo="premio" icone={Medal} className="whitespace-nowrap">
          {vazia ? 0 : 6} de 37
        </Selo>,
      )}
      <Conquistas
        medalhas={medalhas}
        comDias
        dias={5}
        trilhas={[{ id: 't1', nome: 'Jogos que pulam' }]}
        faltaPouco={vazia ? null : 'Falta pouco para a próxima: mais 2 dias seguidos!'}
      />
      <MinhasFaixas faixas={FAIXAS} />
      <MeusBlocos faixa={faixa} grupos={GRUPOS} abreOEstudio />
    </Pagina>
  ),
  dias: () => (
    <Pagina>
      {alto(
        'Dias seguidos',
        'Uma parte de aula, uma atividade ou uma criação já acende o fogo do dia.',
      )}
      <DiasSeguidos fogo={FOGO} somenteLeitura={false} />
    </Pagina>
  ),
  jeito: () => (
    <Pagina>
      {alto('Do meu jeito', 'As mudanças valem na hora, em todos os lugares.')}
      <DoMeuJeito viewerId={EU} paleta="blue" />
    </Pagina>
  ),
  diario: () => (
    <Pagina>
      <MeuDiario viewerId={EU} />
    </Pagina>
  ),
  certificados: () => (
    <Pagina>
      {alto('Meus certificados', 'Um para cada curso que você terminou.')}
      <MeusCertificados
        capas={{
          'O robô explorador': capa('c-estrelas'),
          'O sapo na lagoa': capa('c-gatopraia'),
        }}
        proximo={{
          titulo: 'Guarda-estrelas',
          capa: capa('c-estrelas'),
          faltam: 4,
          href: '#',
          comecado: true,
        }}
      />
    </Pagina>
  ),
  personagem: () => (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
      <AvatarConfiguratorClient returnTo="/perfil" />
    </div>
  ),
  quarto: () => <RoomBuilder />,
  ranking: () => (
    <RankingELiga
      liga={placar(vazia ? { ...LIGA, entries: [], myPosition: 0 } : LIGA)}
      mes={placar(MES)}
      podePublicar
    />
  ),
}
const montar = TELAS[tela]
if (!montar) throw Error(`Tela desconhecida: ${tela}`)

const router = {
  bfcacheId: 'espaco-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const raiz = document.getElementById('root')
if (!raiz) throw Error('Falta a raiz da prova do Meu espaço.')
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = faixa

createRoot(raiz).render(
  <PecasDoKids chamarAdulto={({ cheio }) => <ChamarAdulto cheio={cheio} />}>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band={faixa} viewerId={EU} readOnly={false}>
        {/* O lugar do menu lateral no computador; no personagem e no quarto ele nasce recolhido. */}
        <main
          data-sz-pagina
          data-tela={tela}
          className={`min-h-dvh bg-background ${tela === 'quarto' || tela === 'personagem' ? '' : 'lg:pl-(--fx-menu)'}`}
        >
          <EstadosDaFaixaKids>{montar()}</EstadosDaFaixaKids>
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
