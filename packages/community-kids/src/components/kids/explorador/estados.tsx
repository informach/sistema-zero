'use client'

import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import {
  type StudyProfile,
  studyDeviceViewSchema,
} from '@sistemazero/member-shell/lib/study-access'
import { House, Layers, RefreshCw, WifiOff } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { corDa, FaiscaBotao } from '../faisca/faisca-parts'
import { useFaixaDasEsperas } from '../faixa/estados-da-faixa-kids'
import { KidsMascot } from '../mascot'
import { PaginaDoRecado, TentarDeNovoDoExplorador } from './esqueleto'
import { JanelaDoExplorador } from './janela'
import { JanelaNoMeio } from './momentos'
import { ExploradorRecado, Ladrilho, OuvirRedondo, tom } from './pagina'

/**
 * Esperar e falhar no Explorador (7–8 anos, proposta de 24/12/2026): a página chegando com as formas
 * dela (`esqueleto.tsx`), a página que não abriu, o endereço que não existe, a versão nova, a falta
 * de internet e a troca de criança em outra janela.
 */

/** O começo de cada parte, com o nome que a criança conhece. */
const PARTES: readonly [caminho: string, nome: string][] = [
  ['/trilhas', 'O Aprender'],
  ['/cursos', 'Esta aula'],
  ['/criar', 'O Criar'],
  ['/estudio', 'O Estúdio'],
  ['/pinta', 'O Pinta'],
  ['/molda', 'O Molda'],
  ['/pensa', 'O Pensa'],
  ['/mural-dos-criadores', 'O Mural'],
  ['/clube-dos-criadores', 'O Clube'],
  ['/perfil', 'O Meu espaço'],
  ['/quarto', 'O seu quarto'],
  ['/ranking', 'A Liga'],
  ['/recados', 'A parte dos recados'],
  ['/como-fazer', 'O Me ajuda'],
  ['/bibliotecas', 'O mapa'],
]

export function nomeDaParte(caminho: string): string {
  if (caminho === '/' || caminho === '') return 'O Início'
  return (
    PARTES.find(([inicio]) => caminho === inicio || caminho.startsWith(`${inicio}/`))?.[1] ??
    'Esta página'
  )
}

/** Uma página do Explorador que deu erro ao desenhar. */
export function PaginaNaoAbriu({ tentarDeNovo }: { tentarDeNovo: () => void }) {
  const caminho = usePathname() ?? '/'
  return (
    <PaginaDoRecado>
      <div role="alert">
        <ExploradorRecado
          id="pagina-nao-abriu"
          nivel={1}
          pose="thinking"
          titulo={`${nomeDaParte(caminho)} não abriu agora.`}
          texto="Não foi você. O que você fez continua guardado."
        >
          <TentarDeNovoDoExplorador onClick={tentarDeNovo} />
          {caminho === '/' ? null : (
            <FaiscaBotao
              href="/"
              branco
              grande
              className="fx-botao--ex text-(--sz-ink)!"
              icone={<House className="size-7" strokeWidth={2.6} aria-hidden />}
            >
              Ir para o Início
            </FaiscaBotao>
          )}
        </ExploradorRecado>
      </div>
    </PaginaDoRecado>
  )
}

/** O endereço que não existe, com o menu ao lado. */
export function PaginaNaoExisteDoExplorador() {
  return (
    <PaginaDoRecado>
      <ExploradorRecado
        id="pagina-nao-existe"
        nivel={1}
        titulo="Esta página não existe."
        texto="O endereço mudou ou foi digitado errado."
      >
        <FaiscaBotao
          href="/"
          parte="inicio"
          grande
          className="fx-botao--ex"
          icone={<House className="size-7" strokeWidth={2.6} aria-hidden />}
        >
          Ir para o Início
        </FaiscaBotao>
        <FaiscaBotao
          href="/criar/acervo"
          branco
          grande
          className="fx-botao--ex text-(--sz-ink)!"
          icone={<Layers className="size-7" strokeWidth={2.6} aria-hidden />}
        >
          Ver minhas criações
        </FaiscaBotao>
      </ExploradorRecado>
    </PaginaDoRecado>
  )
}

/**
 * A página aberta é de uma publicação que já saiu do ar: um pedaço dela (ou uma ação do servidor)
 * não existe mais, e só atualizar resolve.
 */
export function ehPaginaAntiga(erro: Pick<Error, 'name' | 'message'>): boolean {
  return /ChunkLoadError|Loading (CSS )?chunk|Failed to load chunk|dynamically imported module|Importing a module script failed|Failed to find Server Action/i.test(
    `${erro.name} ${erro.message}`,
  )
}

export function VersaoNovaDoExplorador() {
  const atualizar = () => window.location.reload()
  return (
    <JanelaNoMeio
      arte={<KidsMascot expression="happy" className="size-36 md:size-44" />}
      titulo="Chegou uma versão nova!"
      texto="Seu trabalho está guardado. Aperte para atualizar."
      ouvir={['Chegou uma versão nova!', 'Seu trabalho está guardado. Aperte para atualizar.']}
      acao={() => (
        <button
          type="button"
          onClick={atualizar}
          className="fx-botao fx-botao--ex fx-botao--g"
          style={corDa('inicio')}
        >
          <RefreshCw className="size-7" strokeWidth={2.75} aria-hidden />
          Atualizar
        </button>
      )}
      // Sem a versão nova, a página de trás não funciona: fechar também atualiza.
      onClose={atualizar}
    />
  )
}

function assinarRede(avisar: () => void): () => void {
  window.addEventListener('online', avisar)
  window.addEventListener('offline', avisar)
  return () => {
    window.removeEventListener('online', avisar)
    window.removeEventListener('offline', avisar)
  }
}

/** A faixa amarela no alto da página enquanto o aparelho está sem internet. */
export function SemInternetDoExplorador() {
  const explorador = useFaixaDasEsperas() === 'explorador'
  const semInternet = useSyncExternalStore(
    assinarRede,
    () => navigator.onLine === false,
    () => false,
  )
  if (!explorador || !semInternet) return null
  return (
    <div
      role="status"
      className="mx-4 mt-4 flex flex-none flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl bg-[#fff3c4] px-5 py-3.5 text-[#5b3a00] md:mx-8 md:mt-6"
    >
      <Ladrilho icone={WifiOff} cor="ajuda" className="size-13" />
      <p className="sz-display m-0 min-w-0 flex-1 text-2xl">Sem internet agora.</p>
      <p className="m-0 font-extrabold text-lg max-md:order-last max-md:w-full">
        Pode continuar o que já está aberto.
      </p>
      <OuvirRedondo textos={['Sem internet agora.', 'Pode continuar o que já está aberto.']} />
    </div>
  )
}

const CORES_DAS_CRIANCAS = ['inicio', 'molda', 'criar', 'espaco'] as const

/**
 * Outra criança entrou em outra janela: esta página para (guardaria no nome de quem não está mais
 * aqui) e pergunta quem vai usar. Escolher volta à entrada, com o nome escolhido na frente: o número
 * secreto continua valendo.
 */
export function PerfilMudouDoExplorador() {
  const [criancas, setCriancas] = useState<readonly StudyProfile[]>([])
  useEffect(() => {
    let vivo = true
    fetch('/api/study/device', { cache: 'no-store', signal: AbortSignal.timeout(10_000) })
      .then((resposta) => (resposta.ok ? resposta.json() : null))
      .then((corpo) => {
        const lido = studyDeviceViewSchema.safeParse(corpo)
        if (vivo && lido.success) setCriancas(lido.data.profiles.filter((p) => p.available))
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [])
  const texto = 'Quem vai usar agora? O que cada um fez continua guardado.'
  return (
    <JanelaDoExplorador
      titulo="Outra pessoa entrou aqui."
      texto={texto}
      arte={<KidsMascot expression="speaking" className="size-24 md:size-28" />}
      // Fechar também volta para a escolha: não há como continuar nesta página.
      onClose={() => window.location.assign('/perfis')}
      acoes={
        criancas.length > 1 ? null : (
          <button
            type="button"
            onClick={() => window.location.assign('/perfis')}
            className="fx-botao fx-botao--ex flex-1"
            style={corDa('inicio')}
          >
            Escolher quem vai usar
          </button>
        )
      }
    >
      {criancas.length > 1 ? (
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0">
          {criancas.map((crianca, indice) => (
            <li key={crianca.id}>
              <a
                href={`/login/aluno?perfil=${encodeURIComponent(crianca.id)}`}
                style={tom(CORES_DAS_CRIANCAS[indice % 4] ?? 'inicio')}
                className="flex h-full flex-col items-center gap-3.5 rounded-[1.75rem] bg-(--fx-cor) px-4 py-5 text-center text-white shadow-[0_7px_0_var(--fx-degrau)] focus-visible:outline-4 focus-visible:outline-(--sz-action) focus-visible:outline-offset-4"
              >
                <span className="rounded-full bg-white p-1">
                  <UserAvatar
                    avatarUrl={crianca.photoUrl ?? null}
                    firstName={crianca.name}
                    size="xl"
                    className="size-24 border-0 text-4xl md:size-30"
                  />
                </span>
                <span className="sz-display w-full text-2xl leading-tight break-words md:text-[1.75rem]">
                  {crianca.name}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </JanelaDoExplorador>
  )
}
