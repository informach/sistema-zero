'use client'

import { useChamarAdulto } from '@sistemazero/ui/kids'
import { ArrowLeft, Blocks } from 'lucide-react'
import type { ReactNode } from 'react'
import { type FerramentaDoEstado, NaoAbriuDaFaixa } from '../estados/estados-da-faixa'
import { Botao, Recado } from '../kids'

/**
 * Quando a ferramenta, a missão ou o jogo não abre: um recado no lugar da tela, com o que houve, o
 * que continua guardado e o próximo passo. Uma frase que veio do servidor pode falar da equipe ou do
 * plano da criança, então o Ouvir só lê o que está escrito aqui.
 */
function NoLugar({
  titulo,
  frase,
  ouvir,
  acoes,
  falha = false,
}: {
  titulo: string
  frase?: ReactNode
  ouvir: readonly string[]
  acoes: ReactNode
  falha?: boolean
}) {
  return (
    <div className="kz-no-lugar">
      <Recado daPagina falha={falha} titulo={titulo} ouvir={ouvir} acoes={acoes}>
        {frase}
      </Recado>
    </div>
  )
}

/** O plano da criança no Pensa. */
export const enderecoDoPlano = (planoId?: string | null) =>
  planoId ? `/pensa?plano=${encodeURIComponent(planoId)}` : '/pensa'

function VoltarParaOPlano({ href, onClick }: { href?: string; onClick?: () => void }) {
  const palavras = 'Voltar para o plano'
  return href ? (
    <Botao como="a" papel="outro" grande icone={ArrowLeft} href={href}>
      {palavras}
    </Botao>
  ) : (
    <Botao papel="outro" grande icone={ArrowLeft} onClick={onClick}>
      {palavras}
    </Botao>
  )
}

const FORA_DO_KIDS: Readonly<Record<FerramentaDoEstado, readonly [string, string]>> = {
  estudio: ['O Estúdio não abriu agora', 'Seus jogos continuam guardados.'],
  pinta: ['O Pinta não abriu agora', 'Seus desenhos continuam guardados.'],
  molda: ['O Molda não abriu agora', 'Seus modelos continuam guardados.'],
  cenarios: ['Os cenários não abriram agora', 'Eles continuam guardados.'],
  pensa: ['O Pensa não abriu agora', 'Suas ideias continuam guardadas.'],
  sonora: ['O Sonora não abriu agora', 'Suas músicas continuam guardadas.'],
  jogo: ['O jogo não abriu agora', 'O que você fez continua guardado.'],
}

/** A ferramenta não carregou. No Kids, a segunda saída é a da faixa. */
export function FerramentaNaoAbriu({
  ferramenta,
  titulo,
  detalhe,
  tentarDeNovo,
}: {
  ferramenta: FerramentaDoEstado
  titulo?: string
  detalhe?: string
  tentarDeNovo: () => void
}) {
  const [nome, guardado] = FORA_DO_KIDS[ferramenta]
  const frase = detalhe ?? `Pode ser a internet. ${guardado}`
  return (
    <NaoAbriuDaFaixa
      ferramenta={ferramenta}
      titulo={titulo}
      detalhe={detalhe}
      tentarDeNovo={tentarDeNovo}
      padrao={
        <NoLugar
          falha
          titulo={titulo ?? nome}
          frase={frase}
          ouvir={[titulo ?? nome, frase]}
          acoes={
            <Botao papel="denovo" grande onClick={tentarDeNovo}>
              Tentar de novo
            </Botao>
          }
        />
      }
    />
  )
}

/** A missão do Pensa não abriu. O motivo costuma mandar voltar ao plano: a saída está aqui. */
export function MissaoNaoAbriu({
  motivo,
  planoId,
  relendo = false,
  tentarDeNovo,
}: {
  motivo: string | null
  planoId?: string | null
  /** Tentar de novo no meio da releitura derrubaria a abertura que ela começou. */
  relendo?: boolean
  tentarDeNovo: () => void
}) {
  const titulo = 'A missão não abriu agora'
  return (
    <NoLugar
      falha
      titulo={titulo}
      frase={motivo ?? 'Seu plano continua guardado.'}
      ouvir={[titulo]}
      acoes={
        <>
          <Botao papel="denovo" grande disabled={relendo} onClick={tentarDeNovo}>
            Tentar de novo
          </Botao>
          <VoltarParaOPlano href={enderecoDoPlano(planoId)} />
        </>
      }
    />
  )
}

/**
 * A missão não é desta criança: é de quem cuida de outra parte do jogo, outra pessoa já começou ou a
 * conta não tem a ferramenta. O motivo vem do servidor, já na voz da criança.
 */
export function MissaoDeOutraPessoa({
  ocupada = false,
  motivo,
  aoVoltar,
}: {
  motivo: string | null
  ocupada?: boolean
  aoVoltar: () => void
}) {
  const frase = ocupada
    ? 'Outra pessoa da equipe já está fazendo. No plano você vê o que é seu.'
    : 'No plano você vê o que é seu.'
  return (
    <NoLugar
      titulo={motivo?.trim() || 'Essa missão é de outra pessoa da equipe.'}
      frase={frase}
      ouvir={[frase]}
      acoes={<VoltarParaOPlano onClick={aoVoltar} />}
    />
  )
}

/** O jogo do plano foi feito em outro aparelho: dá para buscar na conta. */
export function JogoEmOutroAparelho({
  faisca = false,
  aoBuscar,
  aoVoltar,
}: {
  faisca?: boolean
  aoBuscar: () => void
  aoVoltar: () => void
}) {
  const chamarAdulto = useChamarAdulto()
  const titulo = faisca ? 'Este jogo não está aqui' : 'Este jogo não está neste aparelho'
  const frase = faisca
    ? 'Ele está guardado. Vamos buscar?'
    : 'Seu plano continua guardado. Vamos buscar o jogo na sua conta?'
  return (
    <NoLugar
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase]}
      acoes={
        <>
          <Botao papel="denovo" grande onClick={aoBuscar}>
            Buscar o jogo
          </Botao>
          {faisca && chamarAdulto ? chamarAdulto({}) : <VoltarParaOPlano onClick={aoVoltar} />}
        </>
      }
    />
  )
}

/** Um jogo não abriu. A saída é o plano, quando ele veio de lá, ou os jogos da pessoa. */
export function JogoNaoAbriu({
  motivo,
  planoId,
}: {
  motivo: string | null
  planoId: string | null
}) {
  const titulo = 'Este jogo não abriu agora'
  const frase = 'Ele pode estar em outro aparelho ou esperando a internet.'
  return (
    <NoLugar
      falha
      titulo={titulo}
      frase={motivo ?? frase}
      ouvir={motivo ? [titulo] : [titulo, frase]}
      acoes={
        <>
          <Botao papel="denovo" grande onClick={() => window.location.reload()}>
            Tentar de novo
          </Botao>
          {planoId ? (
            <VoltarParaOPlano href={enderecoDoPlano(planoId)} />
          ) : (
            <Botao como="a" papel="outro" grande icone={Blocks} href="/estudio">
              Ver meus jogos
            </Botao>
          )}
        </>
      }
    />
  )
}

/** A conta ou o aparelho não abre o modo Pro. */
export function SemModoPro({ aoVoltar }: { aoVoltar: () => void }) {
  const titulo = 'O modo Pro não abre aqui'
  const frase = 'Ele não está disponível nesta conta ou neste aparelho.'
  return (
    <NoLugar
      falha
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase]}
      acoes={
        <Botao papel="seguir" grande icone={Blocks} onClick={aoVoltar}>
          Ver meus jogos
        </Botao>
      }
    />
  )
}
