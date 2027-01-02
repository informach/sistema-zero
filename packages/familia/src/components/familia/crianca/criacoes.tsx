'use client'

import {
  PINTA_PAPER_SIZE_LABELS,
  PINTA_PAPER_SIZE_PIXELS,
  PINTA_PAPER_SIZES,
  type PintaPaperSize,
} from '@sistemazero/core/parent-controls'
import type {
  GuardianCreationDrop,
  GuardianCreationDrops,
  GuardianCreationSummary,
  GuardianCreations,
  GuardianCreationTool,
} from '@sistemazero/core/parent-controls/guardian-creations'
import {
  convertTeamMoldaArt,
  convertTeamPintaArt,
} from '@sistemazero/member-shell/lib/pensa-team-art'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Escolha } from '@sistemazero/ui/band-controls'
import { Box, Download, FileUp, Image as ImageIcon, Palette, X } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import {
  aceiteDaFerramenta,
  baixarDocumento,
  CRIACOES_FERRAMENTAS,
  CriacaoIndisponivelError,
  EXTENSAO_DO_ARQUIVO,
  fraseDoEnvio,
  mudouEm,
  nomeDoArquivo,
  salvarNoAparelho,
  tamanhoDoArquivo,
  tetoEmMb,
} from '@/lib/criacoes'
import type { CriacoesDaCrianca, CriancaPagina } from '@/lib/crianca-data'
import type { Read } from '@/lib/home-data'
import { useInterativo } from '@/lib/use-interativo'
import { JogosDoEstudio } from './jogos-do-estudio'
import { ListaCriacoes } from './lista-criacoes'
import { NaoDeuParaLer, Secao } from './partes'

const FERRAMENTAS: readonly GuardianCreationTool[] = ['pinta', 'molda']

/**
 * A aba Criações (decisão de 16/12/2026): o que a criança fez no Pinta, no Molda e, desde
 * 18/12/2026, no Estúdio (os jogos, os tirados e o nome novo), publicado ou não (a regra de não ler antes de publicar vale só para o Mural). O adulto baixa a imagem, o
 * modelo 3D ou o arquivo de cada criação, traz um arquivo para a criança (que entra na ferramenta
 * dela na próxima vez que ela abrir) e escolhe o tamanho da folha nova do Pinta. Baixar e trazer
 * ficam aqui, longe da tela da criança.
 */
export function CriacoesAba({ pagina }: { pagina: CriancaPagina }) {
  const { crianca, permissoes } = pagina
  const criacoes: CriacoesDaCrianca = pagina.criacoes ?? {
    pinta: { state: 'falhou' },
    molda: { state: 'falhou' },
    estudio: { state: 'falhou' },
    envios: null,
    folha: null,
  }
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-5">
        <section className="sz-cartao-parte sz-parte-criar flex flex-col gap-2 p-5">
          <h2 className="sz-h3">Como essa ideia começou?</h2>
          <p className="text-[0.95rem]">
            Convide {crianca.name} a escolher uma criação e mostrar uma parte que mudou durante os
            testes. O que ficou diferente da primeira tentativa?
          </p>
          <Link
            prefetch={false}
            href="/criar?ideia=juntos"
            className="sz-link inline-flex self-start min-h-11 items-center text-[0.9rem]"
          >
            Ver uma proposta para criar juntos
          </Link>
        </section>
        {FERRAMENTAS.map((tool) => {
          const lista = criacoes[tool]
          const galeria = tool === 'pinta' ? criacoes.pintaGaleria : criacoes.moldaGaleria
          if (galeria?.state !== 'ok')
            return (
              <ListaDaFerramenta key={tool} profileId={crianca.id} tool={tool} leitura={lista} />
            )
          // Nem toda versão da ferramenta entrega a mesma lista. Um arquivo sem par
          // continua disponível para baixar. Os tirados só aparecem na recuperação.
          const arquivos = new Map(
            lista.state === 'ok' ? lista.value.items.map((item) => [item.id, item] as const) : [],
          )
          const conhecidos = new Set(
            [...galeria.value.items, ...galeria.value.removed].map((item) => item.id),
          )
          const extras = Array.from(arquivos.values()).filter((item) => !conhecidos.has(item.id))
          return (
            <JogosDoEstudio
              key={tool}
              profileId={crianca.id}
              nome={crianca.name}
              decide={permissoes.decide}
              leitura={galeria}
              ferramenta={tool}
              aviso={
                lista.state === 'falhou'
                  ? 'Não foi possível conferir os arquivos para baixar.'
                  : undefined
              }
              botoesDeArquivo={(id) => {
                const item = arquivos.get(id)
                return item ? (
                  <CartaoDaCriacao profileId={crianca.id} tool={tool} item={item} soBotoes />
                ) : null
              }}
              extras={extras.map((item) => (
                <CartaoDaCriacao key={item.id} profileId={crianca.id} tool={tool} item={item} />
              ))}
            />
          )
        })}
        <JogosDoEstudio
          profileId={crianca.id}
          nome={crianca.name}
          decide={permissoes.decide}
          leitura={criacoes.estudio}
        />
        {/* As ideias do Pensa (19/12/2026): baixar, o nome novo e as tiradas. */}
        {criacoes.pensaGaleria ? (
          <JogosDoEstudio
            profileId={crianca.id}
            nome={crianca.name}
            decide={permissoes.decide}
            leitura={criacoes.pensaGaleria}
            ferramenta="pensa"
          />
        ) : null}
        {criacoes.sonoraGaleria ? (
          <JogosDoEstudio
            profileId={crianca.id}
            nome={crianca.name}
            decide={permissoes.decide}
            leitura={criacoes.sonoraGaleria}
            ferramenta="sonora"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        {criacoes.envios ? (
          <TrazerArquivo profileId={crianca.id} nome={crianca.name} inicial={criacoes.envios} />
        ) : null}
        {criacoes.folha ? (
          <TamanhoDaFolha profileId={crianca.id} nome={crianca.name} leitura={criacoes.folha} />
        ) : null}
        {criacoes.pensaGaleria ? <ComoOPensaAjuda nome={crianca.name} /> : null}
        {permissoes.decide ? null : (
          <p className="sz-flat text-[0.9rem]">
            Trazer um arquivo para {crianca.name} e escolher o tamanho da folha ficam com quem
            decide pela criança.
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * "Como o Pensa ajuda a criança" (19/12/2026): saiu da tela da criança (era do "⋯" da galeria da
 * Faísca) e vem para o adulto, junto das ideias.
 */
function ComoOPensaAjuda({ nome }: { nome: string }) {
  return (
    <Secao
      id="criacoes-pensa-ajuda"
      titulo="Como o Pensa ajuda a criança"
      apoio={`No Pensa, ${nome} conta uma ideia de jogo em cinco partes: quem, onde, o que acontece primeiro, depois e no final.`}
    >
      <p className="text-[0.95rem]">
        Contar a história antes de montar ajuda a pensar em ordem: começo, meio e fim. As figuras e
        as ações são as mesmas do Estúdio, então a ideia vira o começo de um jogo quando {nome}{' '}
        quiser. Não há certo nem errado: vale mudar uma parte e contar de novo.
      </p>
    </Secao>
  )
}

function ListaDaFerramenta({
  profileId,
  tool,
  leitura,
}: {
  profileId: string
  tool: GuardianCreationTool
  leitura: Read<GuardianCreations>
}) {
  const textos = CRIACOES_FERRAMENTAS[tool]
  const id = `criacoes-${tool}`
  return (
    <Secao id={id} titulo={textos.titulo} apoio={textos.apoio}>
      {leitura.state === 'falhou' ? (
        <NaoDeuParaLer>As criações continuam guardadas na conta.</NaoDeuParaLer>
      ) : leitura.value.items.length === 0 ? (
        <p className="text-[0.9rem] text-muted-foreground">{textos.vazio}</p>
      ) : (
        <ListaCriacoes key={profileId} className="grid gap-3 sm:grid-cols-2" titulo={textos.titulo}>
          {leitura.value.items.map((item) => (
            <CartaoDaCriacao key={item.id} profileId={profileId} tool={tool} item={item} />
          ))}
        </ListaCriacoes>
      )}
    </Secao>
  )
}

type Baixando = 'imagem' | 'modelo' | 'arquivo' | null

function CartaoDaCriacao({
  soBotoes = false,
  profileId,
  tool,
  item,
}: {
  profileId: string
  tool: GuardianCreationTool
  item: GuardianCreationSummary
  soBotoes?: boolean
}) {
  const pronto = useInterativo()
  const [baixando, setBaixando] = useState<Baixando>(null)
  const [erro, setErro] = useState('')

  async function baixar(tipo: Exclude<Baixando, null>) {
    if (baixando) return
    setBaixando(tipo)
    setErro('')
    try {
      const documento = await baixarDocumento(sessionFetch, profileId, tool, item.id)
      if (tipo === 'arquivo') {
        salvarNoAparelho(
          new Blob([documento.texto], { type: 'application/json' }),
          nomeDoArquivo(documento.nome, EXTENSAO_DO_ARQUIVO[tool]),
        )
        return
      }
      if (tool === 'pinta') {
        const convertido = await convertTeamPintaArt(documento.texto)
        if (!convertido.ok) throw new CriacaoIndisponivelError(convertido.error)
        salvarNoAparelho(convertido.asset.dataUrl, nomeDoArquivo(documento.nome, '.png'))
        return
      }
      const convertido = await convertTeamMoldaArt(documento.texto, {
        // O armazenamento temporário da conversão, separado do perfil (nunca é uuid puro).
        viewerId: `responsavel-${profileId}`,
        taskId: item.id,
        revision: documento.revisao,
      })
      if (!convertido.ok)
        throw new CriacaoIndisponivelError(
          'Esta criação ainda não vira modelo 3D por aqui. Use "Baixar arquivo".',
        )
      const extensao = convertido.asset.originalFileName?.match(/\.[a-z0-9]+$/i)?.[0] ?? '.glb'
      salvarNoAparelho(convertido.asset.dataUrl, nomeDoArquivo(documento.nome, extensao))
    } catch (cause) {
      setErro(
        cause instanceof CriacaoIndisponivelError
          ? cause.message
          : 'Não deu para baixar agora. Tente de novo.',
      )
    } finally {
      setBaixando(null)
    }
  }

  const botoes = (
    <>
      <div className="flex flex-wrap gap-2">
        {tool === 'pinta' ? (
          <button
            type="button"
            className="sz-btn sz-btn-sm min-h-11 gap-2 px-4 text-[0.85rem]"
            disabled={!pronto || baixando !== null}
            aria-busy={baixando === 'imagem' || undefined}
            onClick={() => void baixar('imagem')}
          >
            <ImageIcon aria-hidden className="size-4" />
            {baixando === 'imagem' ? 'Preparando…' : 'Baixar imagem'}
          </button>
        ) : (
          <button
            type="button"
            className="sz-btn sz-btn-sm min-h-11 gap-2 px-4 text-[0.85rem]"
            disabled={!pronto || baixando !== null}
            aria-busy={baixando === 'modelo' || undefined}
            onClick={() => void baixar('modelo')}
          >
            <Box aria-hidden className="size-4" />
            {baixando === 'modelo' ? 'Preparando…' : 'Baixar modelo 3D'}
          </button>
        )}
        <button
          type="button"
          className="sz-btn-outline sz-btn-sm min-h-11 gap-2 px-4 text-[0.85rem]"
          disabled={!pronto || baixando !== null}
          aria-busy={baixando === 'arquivo' || undefined}
          onClick={() => void baixar('arquivo')}
        >
          <Download aria-hidden className="size-4" />
          {baixando === 'arquivo' ? 'Baixando…' : 'Baixar arquivo'}
        </button>
      </div>
      {erro ? (
        <p role="alert" className="font-bold text-(--erro) text-[0.85rem]">
          {erro}
        </p>
      ) : null}
    </>
  )
  if (soBotoes) return botoes
  const Icone = tool === 'pinta' ? Palette : Box
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-[14px] border border-border p-3">
      <div className="flex min-w-0 items-center gap-3">
        {item.thumb ? (
          // A miniatura é um data URL guardado com a criação (imagem, nunca um endereço de fora).
          <img
            src={item.thumb}
            alt=""
            className="size-16 shrink-0 rounded-[10px] border border-border bg-white object-contain"
          />
        ) : (
          <span
            aria-hidden
            className="flex size-16 shrink-0 items-center justify-center rounded-[10px] bg-(--parte-suave) text-(--parte)"
          >
            <Icone className="size-7" />
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <b className="[overflow-wrap:anywhere]">{item.name}</b>
          <span className="text-[0.85rem] text-muted-foreground">{mudouEm(item.updatedAt)}</span>
        </div>
      </div>
      {botoes}
    </li>
  )
}

function TrazerArquivo({
  profileId,
  nome,
  inicial,
}: {
  profileId: string
  nome: string
  inicial: NonNullable<CriacoesDaCrianca['envios']>
}) {
  const [envios, setEnvios] = useState(inicial)
  return (
    <Secao
      id="criacoes-trazer"
      titulo="Trazer arquivo para a criança"
      apoio={`O arquivo espera por ${nome} e entra na ferramenta na próxima vez que ${nome} abrir. Ele fica como uma criação nova; nada do que já existe muda.`}
    >
      {FERRAMENTAS.map((tool) => (
        <EnvioDaFerramenta
          key={tool}
          profileId={profileId}
          tool={tool}
          leitura={envios[tool]}
          onMudar={(drops) =>
            setEnvios((atual) => {
              const proximo = { ...atual }
              const lida = atual[tool]
              if (lida.state === 'ok') {
                const diferenca = drops.length - lida.value.drops.length
                proximo[tool] = { state: 'ok', value: { ...lida.value, drops } }
                // O espaço que sobra é das duas ferramentas juntas.
                for (const outra of FERRAMENTAS) {
                  const leitura = proximo[outra]
                  if (leitura.state === 'ok')
                    proximo[outra] = {
                      state: 'ok',
                      value: {
                        ...leitura.value,
                        remaining: Math.max(0, leitura.value.remaining - diferenca),
                      },
                    }
                }
              }
              return proximo
            })
          }
        />
      ))}
    </Secao>
  )
}

function EnvioDaFerramenta({
  profileId,
  tool,
  leitura,
  onMudar,
}: {
  profileId: string
  tool: GuardianCreationTool
  leitura: Read<GuardianCreationDrops>
  onMudar: (drops: GuardianCreationDrop[]) => void
}) {
  const campo = useRef<HTMLInputElement>(null)
  const pronto = useInterativo()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const nomeDaFerramenta = tool === 'pinta' ? 'Pinta' : 'Molda'
  const base = `/api/familia/children/${encodeURIComponent(profileId)}/creations/${tool}/drops`

  if (leitura.state === 'falhou')
    return (
      <div className="flex flex-col gap-2 border-border border-t pt-3">
        <b>{nomeDaFerramenta}</b>
        <NaoDeuParaLer>Os arquivos que já esperam continuam guardados.</NaoDeuParaLer>
      </div>
    )
  const { drops, remaining } = leitura.value

  async function mandar(arquivo: File) {
    setEnviando(true)
    setErro('')
    setAviso('')
    try {
      const response = await sessionFetch(base, {
        method: 'POST',
        headers: {
          'content-type': 'application/octet-stream',
          'x-sz-file-name': encodeURIComponent(arquivo.name),
        },
        body: arquivo,
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        setErro(fraseDoEnvio(response.status, body))
        return
      }
      onMudar([...drops, body as GuardianCreationDrop])
      setAviso(`${arquivo.name} está esperando.`)
    } catch {
      setErro('Não deu para mandar o arquivo agora. Tente de novo.')
    } finally {
      setEnviando(false)
      if (campo.current) campo.current.value = ''
    }
  }

  async function cancelar(drop: GuardianCreationDrop) {
    setErro('')
    setAviso('')
    try {
      const response = await sessionFetch(`${base}/${encodeURIComponent(drop.id)}`, {
        method: 'DELETE',
      })
      if (!response.ok && response.status !== 404) {
        setErro(fraseDoEnvio(response.status, await response.json().catch(() => null)))
        return
      }
      onMudar(drops.filter((item) => item.id !== drop.id))
      setAviso(`${drop.fileName} não vai mais para a criança.`)
    } catch {
      setErro('Não deu para cancelar agora. Tente de novo.')
    }
  }

  const campoId = `criacoes-arquivo-${tool}`
  return (
    <div className="flex flex-col gap-2.5 border-border border-t pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>{nomeDaFerramenta}</b>
        <label
          htmlFor={campoId}
          className="sz-btn-outline sz-btn-sm inline-flex min-h-11 cursor-pointer items-center gap-2 px-4 text-[0.85rem] has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-60"
        >
          <FileUp aria-hidden className="size-4" />
          {enviando ? 'Mandando…' : `Escolher arquivo do ${nomeDaFerramenta}`}
          <input
            ref={campo}
            id={campoId}
            type="file"
            className="sr-only"
            accept={aceiteDaFerramenta(tool)}
            disabled={!pronto || enviando || remaining < 1}
            onChange={(event) => {
              const arquivo = event.currentTarget.files?.[0]
              if (arquivo) void mandar(arquivo)
            }}
          />
        </label>
      </div>
      <span className="text-[0.85rem] text-muted-foreground">
        {tool === 'pinta'
          ? `Um arquivo .pinta.json, .json ou .zip do Pinta, até ${tetoEmMb(tool)} MB.`
          : `Um arquivo .molda.json, .json ou .zip do Molda, até ${tetoEmMb(tool)} MB.`}
        {remaining < 1 ? ' Já há arquivos demais esperando: cancele algum para mandar outro.' : ''}
      </span>
      {drops.length > 0 ? (
        <ul className="flex flex-col gap-2" aria-label={`Esperando no ${nomeDaFerramenta}`}>
          {drops.map((drop) => (
            <li
              key={drop.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-(--chao) px-3 py-2"
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <b>{drop.fileName}</b>
                <span className="text-[0.85rem] text-muted-foreground">
                  {' '}
                  · {tamanhoDoArquivo(drop.sizeBytes)} · esperando
                </span>
              </span>
              <button
                type="button"
                className="sz-btn-quiet sz-btn-sm min-h-11 gap-1.5 px-3 text-[0.85rem]"
                disabled={!pronto}
                onClick={() => void cancelar(drop)}
              >
                <X aria-hidden className="size-4" />
                Cancelar
                <span className="sr-only"> o envio de {drop.fileName}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p role="status" className="text-[0.85rem]">
        {aviso}
      </p>
      {erro ? (
        <p role="alert" className="font-bold text-(--erro) text-[0.85rem]">
          {erro}{' '}
          {erro.startsWith('Por segurança') ? (
            <a
              className="font-bold text-(--link) underline-offset-4 hover:underline"
              href={`/minha-familia/confirmar?next=${encodeURIComponent(childHref(profileId, 'criacoes'))}`}
            >
              Confirmar
            </a>
          ) : null}
        </p>
      ) : null}
    </div>
  )
}

function TamanhoDaFolha({
  profileId,
  nome,
  leitura,
}: {
  profileId: string
  nome: string
  leitura: Read<PintaPaperSize>
}) {
  const pronto = useInterativo()
  const [valor, setValor] = useState<PintaPaperSize | null>(
    leitura.state === 'ok' ? leitura.value : null,
  )
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  async function mudar(novo: PintaPaperSize) {
    if (salvando || novo === valor) return
    const antes = valor
    setValor(novo)
    setSalvando(true)
    setErro('')
    setAviso('')
    try {
      const response = await sessionFetch(
        `/api/familia/children/${encodeURIComponent(profileId)}/controls`,
        {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ pintaPaperSize: novo }),
        },
      )
      if (!response.ok) throw new Error('não salvou')
      setAviso('Tamanho salvo. Vale para a próxima folha nova.')
    } catch {
      setValor(antes)
      setErro('Não deu para salvar agora. O tamanho de antes continua valendo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Secao
      id="criacoes-folha"
      titulo="Tamanho da folha nova"
      apoio={`O tamanho da folha quando ${nome} começa um desenho novo no Pinta. Os desenhos que já existem não mudam.`}
    >
      {leitura.state === 'falhou' ? (
        <NaoDeuParaLer>O tamanho de antes continua valendo.</NaoDeuParaLer>
      ) : (
        <>
          <Escolha
            rotulo="Tamanho da folha nova"
            rotuloOculto
            opcoes={PINTA_PAPER_SIZES.map((size) => ({
              valor: size,
              rotulo: PINTA_PAPER_SIZE_LABELS[size],
              frase: `${PINTA_PAPER_SIZE_PIXELS[size].width} × ${PINTA_PAPER_SIZE_PIXELS[size].height}`,
            }))}
            valor={valor}
            onMudar={(novo) => void mudar(novo)}
            desligado={!pronto || salvando}
          />
          <p role="status" className="text-[0.85rem]">
            {aviso}
          </p>
          {erro ? (
            <p role="alert" className="font-bold text-(--erro) text-[0.85rem]">
              {erro}
            </p>
          ) : null}
        </>
      )}
    </Secao>
  )
}
