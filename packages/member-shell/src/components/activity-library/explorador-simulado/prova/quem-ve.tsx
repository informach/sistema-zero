'use client'

import type { AssessmentShareLevel, AssessmentShareLink } from '@sistemazero/core/activity-learning'
import { AvisoDeFalha, Botao, Campo, Escolhas, Janela, Ladrilho } from '@sistemazero/ui/kids'
import { Pilha } from '@sistemazero/ui/kids/jogo'
import { ArrowLeft, Check, Copy, Link, Trash2, Users } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { ErroDoLink, type ResumoDoSimulado } from '../api-do-realizador'
import { semEstimativaNemCalculadora } from '../modelo-computacao'
import {
  enderecoDoResumo,
  LINKS_DEMAIS,
  NIVEIS_DO_RESUMO,
  type NivelDoResumo,
  SEM_DESFAZER_AGORA,
  SEM_LINK_AGORA,
  valeAte,
} from '../modelo-realizador'
import { NIVEIS_DO_ADULTO, nivelQueVale } from '../modelo-visionario'

/**
 * Quem vê o resultado da prova. O adulto vê os acertos, o tempo e os enganos; o processo (como a
 * pessoa conferiu, o que riscou, a consulta) só com a escolha dela. No Realizador não há adulto: a
 * própria pessoa gera um link, se quiser.
 */

/** A gaveta que o resultado abre. */
export function GavetaDeQuemVe({
  resumo = false,
  onFechar,
  children,
}: Readonly<{
  /** Realizador: "Quem vê o seu resumo". */
  resumo?: boolean
  onFechar: () => void
  children: ReactNode
}>) {
  return (
    <Janela
      largura="gaveta"
      titulo={resumo ? 'Quem vê o seu resumo' : 'O que o adulto vê'}
      figura={<Ladrilho icone={resumo ? Link : Users} cor="cinza" />}
      figuraEhZappy={false}
      onFechar={onFechar}
      acoes={(fechar) => (
        <Botao papel="outro" icone={ArrowLeft} cheio onClick={fechar}>
          Voltar ao resultado
        </Botao>
      )}
    >
      {children}
    </Janela>
  )
}

function Niveis<T extends string>({
  rotulo,
  niveis,
  nivel,
  onNivel,
  ocupado = false,
  aviso,
  rodape,
  children,
}: Readonly<{
  rotulo: string
  niveis: readonly (readonly [T, string, string])[]
  nivel: T
  onNivel: (nivel: T) => void
  ocupado?: boolean
  /** Não deu para guardar. */
  aviso?: string | null
  rodape: string
  children?: ReactNode
}>) {
  return (
    <Pilha aria-label={rotulo} data-nivel={nivel}>
      <Escolhas
        rotulo={rotulo}
        ladoALado
        opcoes={niveis.map(([id, texto, frase]) => ({ id, texto, frase }))}
        escolhidas={[nivel]}
        onEscolher={onNivel}
        desligada={ocupado}
      />
      {children}
      {aviso ? <AvisoDeFalha>{aviso}</AvisoDeFalha> : null}
      <p className="kz-apoio">{rodape}</p>
    </Pilha>
  )
}

const DEPOIS = 'Dá para mudar depois.'

/** Arquiteto: mostrar ou não o processo ao adulto. */
export function MostrarOProcesso({
  mostra,
  comRisco,
  aviso,
  onMostrar,
}: Readonly<{
  mostra: boolean
  /** Sem alternativa para riscar (a 2ª fase), a frase não fala em riscar. */
  comRisco: boolean
  aviso: string | null
  onMostrar: (mostra: boolean) => void
}>) {
  return (
    <Niveis
      rotulo="O que o adulto vê"
      niveis={[
        [
          'nao',
          'Só acertos, tempo e enganos',
          comRisco
            ? 'Como você conferiu e o que riscou ficam só com você.'
            : 'Como você conferiu fica só com você.',
        ],
        [
          'sim',
          'Mostrar o processo ao adulto',
          comRisco
            ? 'O adulto vê também como você conferiu e o que riscou.'
            : 'O adulto vê também como você conferiu.',
        ],
      ]}
      nivel={mostra ? 'sim' : 'nao'}
      onNivel={(nivel) => onMostrar(nivel === 'sim')}
      aviso={aviso}
      rodape={DEPOIS}
    />
  )
}

/** Visionário: os três níveis. Sem escolha, vale "Acertos e tempo". */
export function OQueOAdultoVe({
  nivel,
  computacao,
  aviso,
  onNivel,
}: Readonly<{
  nivel: AssessmentShareLevel | null
  /** A prova de Computação não tem estimativa. */
  computacao: boolean
  aviso: string | null
  onNivel: (nivel: AssessmentShareLevel) => void
}>) {
  return (
    <Niveis
      rotulo="O que o adulto vê"
      niveis={paraAProva(NIVEIS_DO_ADULTO, computacao)}
      nivel={nivelQueVale(nivel)}
      onNivel={onNivel}
      aviso={aviso}
      rodape={DEPOIS}
    />
  )
}

const paraAProva = <T extends string>(
  niveis: readonly (readonly [T, string, string])[],
  computacao: boolean,
) =>
  niveis.map(
    ([id, nome, frase]) =>
      [id, nome, computacao ? semEstimativaNemCalculadora(frase) : frase] as const,
  )

type LinkNaTela = Readonly<{
  id: string
  level: AssessmentShareLink['level']
  expiresAt: string
  /** Só o link gerado agora tem o token (o servidor não o devolve de novo). */
  token: string | null
}>

/**
 * Realizador: "Só você" (o padrão: nada é criado) ou um link para quem acompanha, com ou sem o
 * processo. O link gerado aparece com a validade; voltar a "Só você" desfaz os links vivos. Se a rede
 * cai, a escolha volta e o aviso aparece.
 */
export function QuemVeOSeuResumo({
  api,
  origem,
  onFala,
  computacao = false,
}: Readonly<{
  api: ResumoDoSimulado
  /** A origem do Kids para montar o link (padrão: a da página). */
  origem?: string
  onFala?: (fala: string) => void
  computacao?: boolean
}>) {
  const [links, setLinks] = useState<readonly LinkNaTela[]>([])
  const [nivel, setNivel] = useState<NivelDoResumo>('me')
  const [aviso, setAviso] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const mexeu = useRef(false)
  const montado = useRef(true)
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])
  // Os links vivos (sem o token): o mais novo diz o nível.
  useEffect(() => {
    let vivo = true
    api
      .links()
      .then((lidos) => {
        if (!vivo || mexeu.current) return
        const ordenados = [...lidos].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        setLinks(
          ordenados.map(({ id, level, expiresAt }) => ({ id, level, expiresAt, token: null })),
        )
        setNivel(ordenados[0]?.level ?? 'me')
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [api])
  const atual = links[0] ?? null
  const endereco = atual?.token
    ? enderecoDoResumo(origem ?? globalThis.location?.origin ?? '', atual.token)
    : null

  /** Um pedido por vez. `naFalha` devolve a tela ao que era. */
  async function pedir(fazer: () => Promise<void>, naFalha: (erro: unknown) => string) {
    mexeu.current = true
    setAviso(null)
    setOcupado(true)
    try {
      await fazer()
    } catch (erro) {
      if (montado.current) setAviso(naFalha(erro))
    } finally {
      if (montado.current) setOcupado(false)
    }
  }
  const desfazer = (quais: readonly LinkNaTela[], resto: readonly LinkNaTela[], fala: string) => {
    const antes = nivel
    return pedir(
      async () => {
        for (const link of quais) await api.desfazerLink(link.id)
        if (!montado.current) return
        setLinks(resto)
        setNivel(resto[0]?.level ?? 'me')
        setCopiado(false)
        onFala?.(fala)
      },
      () => {
        setNivel(antes)
        return SEM_DESFAZER_AGORA
      },
    )
  }
  const escolher = (novo: NivelDoResumo) => {
    if (ocupado || (novo === nivel && (novo === 'me' || atual?.token))) return
    const antes = nivel
    setCopiado(false)
    setNivel(novo)
    if (novo === 'me') {
      mexeu.current = true
      setAviso(null)
      if (links.length) void desfazer(links, [], 'Pronto. O resumo fica só com você.')
      return
    }
    void pedir(
      async () => {
        const { id, level, expiresAt, token } = await api.criarLink(novo)
        if (!montado.current) return
        setLinks((vivos) => [{ id, level, expiresAt, token }, ...vivos])
        onFala?.('Link gerado. Ele vale por 30 dias e dá para desfazer antes.')
      },
      (erro) => {
        setNivel(antes)
        return erro instanceof ErroDoLink && erro.motivo === 'limite'
          ? LINKS_DEMAIS
          : SEM_LINK_AGORA
      },
    )
  }
  const copiar = () =>
    void globalThis.navigator?.clipboard
      ?.writeText(endereco ?? '')
      .then(() => {
        if (!montado.current) return
        setCopiado(true)
        onFala?.('Link copiado.')
      })
      .catch(() => undefined)

  return (
    <Niveis
      rotulo="Quem vê o seu resumo"
      niveis={paraAProva(NIVEIS_DO_RESUMO, computacao)}
      nivel={nivel}
      onNivel={escolher}
      ocupado={ocupado}
      aviso={aviso}
      rodape="O link vale por 30 dias, e dá para desfazer antes."
    >
      {atual && nivel !== 'me' ? (
        <Pilha data-link="">
          {endereco ? (
            <Campo
              rotulo="O link do resumo"
              readOnly
              value={endereco}
              onFocus={(e) => e.currentTarget.select()}
            />
          ) : (
            <p>Um link para quem acompanha está ativo.</p>
          )}
          <p className="kz-apoio" data-validade="">
            {valeAte(atual.expiresAt)}
          </p>
          <span className="kz-acoes">
            {endereco ? (
              <Botao papel="outro" icone={copiado ? Check : Copy} onClick={copiar}>
                {copiado ? 'Copiado' : 'Copiar'}
              </Botao>
            ) : null}
            <Botao
              papel="outro"
              icone={Trash2}
              disabled={ocupado}
              onClick={() =>
                void desfazer(
                  [atual],
                  links.slice(1),
                  'Link desfeito. Quem tinha o link já não vê o resumo.',
                )
              }
            >
              Desfazer o link
            </Botao>
          </span>
        </Pilha>
      ) : null}
    </Niveis>
  )
}
