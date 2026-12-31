'use client'

import {
  SPONSORED_GUEST_ANIMALS,
  SPONSORED_GUEST_COLORS,
  SPONSORED_GUESTS_MAX,
  type SponsoredGuestAnimal,
  type SponsoredGuestCodeIssued,
  SponsoredGuestCodeIssuedSchema,
  type SponsoredGuestColor,
  SponsoredGuestListSchema,
  type SponsoredGuestView,
  SponsoredGuestViewSchema,
  sponsoredGuestNickname,
} from '@sistemazero/core/family-identity/sponsored-play'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BotaoDeAbertura } from '@/components/familia/botao-de-abertura'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { kidsGuestEntryUrl, useKidsOrigin } from '@/components/familia/parents/kids-origin'
import { cn } from '@/lib/cn'
import {
  ateQuando,
  fraseDaRecusa,
  MULTIPLAYER_RESPONSAVEL_ROTAS,
  quandoFoiCriado,
  rotuloDaCor,
  sortearNumero,
  textoDosConvidados,
} from '@/lib/multiplayer-responsavel'

type Leitura =
  | { state: 'lendo' }
  | { state: 'ok'; convidados: readonly SponsoredGuestView[] }
  | { state: 'falhou' }
  | { state: 'fechado' }

const ROTAS = MULTIPLAYER_RESPONSAVEL_ROTAS

/** O código acabou de ser gerado (só aparece uma vez: o Auth guarda só o hash). */
type CodigoGerado = SponsoredGuestCodeIssued & { nickname: string }

/**
 * "Convidados para jogar" em Minha família (pranchas "Família: Minha família" e "Família: criar
 * convidado"): os convidados gratuitos do responsável (5.4), com "Código de entrada" (24 horas,
 * uso único), "Apagar" e a janela "Criar convidado", que monta o apelido com bicho + cor + número
 * das listas do Core. Só monta com o Multiplayer aberto para as famílias; com a borda fechada para
 * esta conta (404), nada aparece.
 */
export function ConvidadosParaJogar({
  criancas,
  sortear = Math.random,
}: {
  /** Os nomes das crianças da conta (a frase de cima muda com eles). */
  criancas: readonly string[]
  /** O sorteio do número (as provas passam um fixo). */
  sortear?: () => number
}) {
  const [leitura, setLeitura] = useState<Leitura>({ state: 'lendo' })
  const [relendo, setRelendo] = useState(false)
  const [criando, setCriando] = useState(false)
  const [apagar, setApagar] = useState<SponsoredGuestView | null>(null)
  const [codigo, setCodigo] = useState<CodigoGerado | null>(null)
  const [gerando, setGerando] = useState<string | null>(null)
  const [erro, setErro] = useState('')

  async function ler(signal?: AbortSignal): Promise<Leitura> {
    try {
      const response = await sessionFetch(ROTAS.convidados, { cache: 'no-store', signal })
      if (response.status === 404) return { state: 'fechado' }
      if (!response.ok) return { state: 'falhou' }
      const parsed = SponsoredGuestListSchema.safeParse(await response.json())
      return parsed.success ? { state: 'ok', convidados: parsed.data.guests } : { state: 'falhou' }
    } catch {
      return { state: 'falhou' }
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: lê uma vez ao abrir.
  useEffect(() => {
    const controller = new AbortController()
    void ler(controller.signal).then((lida) => {
      if (!controller.signal.aborted) setLeitura(lida)
    })
    return () => controller.abort()
  }, [])

  async function lerDeNovo() {
    setRelendo(true)
    const lida = await ler()
    // Uma releitura que falha depois de gravar não apaga a lista que já estava na tela.
    setLeitura((atual) => (lida.state === 'falhou' && atual.state === 'ok' ? atual : lida))
    setRelendo(false)
  }

  async function gerarCodigo(convidado: { id: string; nickname: string }) {
    if (gerando) return
    setGerando(convidado.id)
    setErro('')
    try {
      const response = await sessionFetch(ROTAS.codigoDoConvidado(convidado.id), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
      const parsed = response.ok
        ? SponsoredGuestCodeIssuedSchema.safeParse(await response.json().catch(() => null))
        : null
      if (!parsed?.success) {
        setErro(await fraseDaRecusa(response, 'Não deu para gerar o código agora. Tente de novo.'))
        return
      }
      setCodigo({ ...parsed.data, nickname: convidado.nickname })
      void lerDeNovo()
    } catch {
      setErro('Não deu para gerar o código agora. Tente de novo.')
    } finally {
      setGerando(null)
    }
  }

  if (leitura.state === 'lendo' || leitura.state === 'fechado') return null
  const convidados = leitura.state === 'ok' ? leitura.convidados : []
  const cheio = leitura.state === 'ok' && convidados.length >= SPONSORED_GUESTS_MAX
  return (
    <section
      aria-labelledby="convidados-para-jogar"
      className="sz-card sz-parte-criar flex min-w-0 flex-col gap-4 p-6 max-md:p-4"
    >
      <div className="flex flex-wrap items-start gap-3">
        <span className="sz-ico">
          <Gamepad2 aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 basis-[20rem] flex-col gap-1">
          <h2 id="convidados-para-jogar" className="sz-h2">
            Convidados para jogar
          </h2>
          <p className="text-[0.95rem] text-muted-foreground">{textoDosConvidados(criancas)}</p>
        </div>
        <BotaoDeAbertura
          aviso="Abrindo o cadastro de convidado…"
          className="sz-btn min-h-11 gap-2"
          disabled={leitura.state !== 'ok' || cheio}
          onAbrir={() => {
            setErro('')
            setCriando(true)
          }}
        >
          <Plus className="size-5" aria-hidden />
          Criar convidado
        </BotaoDeAbertura>
      </div>
      {cheio ? (
        <p className="text-[0.9rem]">Você já tem três convidados. Apague um para criar outro.</p>
      ) : null}
      {leitura.state === 'falhou' ? (
        <NaoDeuParaLer parte="os convidados" onRetry={() => void lerDeNovo()} retrying={relendo} />
      ) : convidados.length ? (
        <ul className="flex list-none flex-col gap-2.5 p-0">
          {convidados.map((convidado) => (
            <li
              key={convidado.id}
              className="sz-flat flex flex-wrap items-center gap-3.5 px-4 py-3.5"
              data-sz-convidado={convidado.id}
            >
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-full bg-(--parte-suave) font-black text-(--parte)"
              >
                {convidado.nickname.slice(0, 1)}
              </span>
              <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
                <strong className="text-[1rem]">{convidado.nickname}</strong>
                <span className="text-[0.85rem] text-muted-foreground">
                  {quandoFoiCriado(convidado.createdAt)}
                  {convidado.code
                    ? ` O código de entrada vale ${ateQuando(convidado.code.expiresAt)}.`
                    : ''}
                </span>
              </div>
              <button
                type="button"
                className="sz-btn-quiet min-h-11"
                disabled={gerando !== null}
                aria-label={`Código de entrada de ${convidado.nickname}`}
                onClick={() => void gerarCodigo(convidado)}
              >
                {gerando === convidado.id ? 'Gerando…' : 'Código de entrada'}
              </button>
              <button
                type="button"
                className="sz-btn-danger min-h-11"
                aria-label={`Apagar ${convidado.nickname}`}
                onClick={() => setApagar(convidado)}
              >
                Apagar
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sz-flat text-[0.9rem]">Nenhum convidado criado ainda.</p>
      )}
      {codigo && !criando ? (
        <CodigoDeEntrada codigo={codigo} onFechar={() => setCodigo(null)} />
      ) : null}
      {erro ? (
        <p role="alert" className="font-bold text-(--erro) text-[0.9rem]">
          {erro}
        </p>
      ) : null}
      <p className="text-[0.85rem] text-muted-foreground">
        Apagar um convidado tira ele da sala em que estiver e apaga o apelido e as partidas dele.
      </p>
      <CriarConvidado
        open={criando}
        existentes={convidados.map((item) => item.nickname)}
        sortear={sortear}
        onCriado={gerarCodigo}
        codigo={codigo}
        onClose={() => {
          setCriando(false)
          setCodigo(null)
        }}
      />
      <ApagarConvidado
        convidado={apagar}
        onClose={() => setApagar(null)}
        onApagado={(id) => {
          setApagar(null)
          setCodigo((atual) => (atual?.guestId === id ? null : atual))
          setLeitura((atual) =>
            atual.state === 'ok'
              ? { state: 'ok', convidados: atual.convidados.filter((item) => item.id !== id) }
              : atual,
          )
        }}
      />
    </section>
  )
}

/** O código que acabou de sair: só aparece agora, uma vez. */
function CodigoDeEntrada({ codigo, onFechar }: { codigo: CodigoGerado; onFechar?: () => void }) {
  // MP-46: o link abre a entrada do convidado no Kids já preenchida (sem a origem, só o código).
  const link = kidsGuestEntryUrl(useKidsOrigin(), codigo.code)
  const [copiado, setCopiado] = useState(false)
  return (
    <div
      role="status"
      className="sz-flat flex flex-col gap-2 border-(--parte) border-l-4 px-4 py-3"
    >
      <span className="sz-kicker">Código de entrada de {codigo.nickname}</span>
      <code className="select-all break-all font-mono text-[1rem]">{codigo.code}</code>
      <p className="text-[0.85rem] text-muted-foreground">
        Use no aparelho do convidado. Vale {ateQuando(codigo.expiresAt)} e só uma vez. Gerar outro
        cancela este. Ele não aparece de novo depois que você fechar.
      </p>
      {link ? (
        <button
          type="button"
          className="sz-btn-quiet min-h-11 self-start"
          onClick={() => {
            void navigator.clipboard?.writeText(link).then(() => setCopiado(true))
          }}
        >
          {copiado ? 'Copiado' : 'Copiar o link de entrada'}
        </button>
      ) : null}
      {onFechar ? (
        <button type="button" className="sz-btn-quiet min-h-11 self-start" onClick={onFechar}>
          Fechar o código
        </button>
      ) : null}
    </div>
  )
}

/** A janela "Criar convidado": o apelido sai das listas fechadas do Core, nunca de texto livre. */
function CriarConvidado({
  open,
  existentes,
  sortear,
  onCriado,
  codigo,
  onClose,
}: {
  open: boolean
  existentes: readonly string[]
  sortear: () => number
  onCriado: (convidado: { id: string; nickname: string }) => Promise<void>
  codigo: CodigoGerado | null
  onClose: () => void
}) {
  const [animal, setAnimal] = useState<SponsoredGuestAnimal | null>(null)
  const [cor, setCor] = useState<SponsoredGuestColor | null>(null)
  const [numero, setNumero] = useState<number | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [criado, setCriado] = useState<string | null>(null)

  // Cada vez que abre, começa do zero.
  useEffect(() => {
    if (!open) return
    setAnimal(null)
    setCor(null)
    setNumero(null)
    setErro('')
    setCriado(null)
  }, [open])

  // O número é sorteado quando bicho e cor estão escolhidos, sem repetir um apelido da conta.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sorteia de novo só quando as palavras mudam.
  useEffect(() => {
    if (!animal || !cor) return
    setNumero((atual) =>
      atual !== null &&
      !existentes.includes(sponsoredGuestNickname({ animal, color: cor, number: atual }))
        ? atual
        : sortearNumero(animal, cor, existentes, sortear),
    )
  }, [animal, cor])

  const apelido =
    animal && cor && numero !== null
      ? sponsoredGuestNickname({ animal, color: cor, number: numero })
      : null

  async function criar() {
    if (!animal || !cor || numero === null || enviando) return
    setEnviando(true)
    setErro('')
    try {
      const response = await sessionFetch(MULTIPLAYER_RESPONSAVEL_ROTAS.convidados, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nickname: { animal, color: cor, number: numero } }),
      })
      if (!response.ok) {
        setErro(
          await fraseDaRecusa(response, 'Não deu para criar o convidado agora. Tente de novo.'),
        )
        return
      }
      const body = (await response.json().catch(() => null)) as unknown
      const parsed = SponsoredGuestViewSchema.safeParse(
        body && typeof body === 'object' && 'guest' in body
          ? (body as { guest: unknown }).guest
          : body,
      )
      const nickname = parsed.success ? parsed.data.nickname : (apelido ?? '')
      setCriado(nickname)
      if (parsed.success) await onCriado({ id: parsed.data.id, nickname })
    } catch {
      setErro('Não deu para criar o convidado agora. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  const footer = criado ? (
    <button type="button" className="sz-btn min-h-11" onClick={onClose}>
      Pronto
    </button>
  ) : (
    <>
      <button type="button" className="sz-btn-outline min-h-11" onClick={onClose}>
        Cancelar
      </button>
      <button
        type="button"
        className="sz-btn min-h-11"
        disabled={!apelido || enviando}
        onClick={() => void criar()}
      >
        {enviando ? 'Criando…' : apelido ? `Criar ${apelido}` : 'Criar convidado'}
      </button>
    </>
  )

  return (
    <MesaDialogo open={open} onClose={onClose} title="Criar convidado" wide footer={footer}>
      {criado ? (
        <div className="flex flex-col gap-3">
          <p role="status" className="sz-linha-ok px-4 py-3 font-bold">
            {criado} foi criado.
          </p>
          {codigo ? (
            <CodigoDeEntrada codigo={codigo} />
          ) : (
            <p className="text-[0.9rem]">
              O código de entrada não saiu agora. Gere em "Código de entrada", na lista de
              convidados.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <p className="text-[0.95rem] text-muted-foreground">
            O apelido é montado com as palavras abaixo, para ninguém usar nome, escola ou endereço.
            É assim que as outras crianças vão ver o convidado.
          </p>
          <Escolhas
            rotulo="Bicho"
            opcoes={SPONSORED_GUEST_ANIMALS.map((item) => ({ id: item.id, label: item.label }))}
            escolhida={animal}
            onEscolher={(id) => setAnimal(id as SponsoredGuestAnimal)}
          />
          <Escolhas
            rotulo="Cor"
            opcoes={SPONSORED_GUEST_COLORS.map((item) => ({
              id: item.id,
              label: rotuloDaCor(item.id, animal),
            }))}
            escolhida={cor}
            onEscolher={(id) => setCor(id as SponsoredGuestColor)}
          />
          <div className="sz-flat flex flex-wrap items-center justify-between gap-3 px-4 py-4">
            <div className="flex flex-col gap-0.5">
              <span className="sz-kicker">O apelido vai ficar</span>
              <strong className="text-[1.3rem]" aria-live="polite">
                {apelido ?? 'Escolha um bicho e uma cor'}
              </strong>
            </div>
            <button
              type="button"
              className="sz-btn-quiet min-h-11"
              disabled={!animal || !cor}
              onClick={() => {
                if (!animal || !cor) return
                const outros = apelido ? [...existentes, apelido] : existentes
                setNumero(sortearNumero(animal, cor, outros, sortear))
              }}
            >
              Outro número
            </button>
          </div>
          <p className="text-[0.85rem] text-muted-foreground">
            Você é responsável por quem joga como este convidado. Depois de criar, você recebe um
            código de entrada que vale por 24 horas, para usar no aparelho do convidado.
          </p>
          {erro ? (
            <p role="alert" className="font-bold text-(--erro) text-[0.9rem]">
              {erro}
            </p>
          ) : null}
        </div>
      )}
    </MesaDialogo>
  )
}

function Escolhas({
  rotulo,
  opcoes,
  escolhida,
  onEscolher,
}: {
  rotulo: string
  opcoes: readonly { id: string; label: string }[]
  escolhida: string | null
  onEscolher: (id: string) => void
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <span className="sz-kicker">{rotulo}</span>
      <div role="group" aria-label={rotulo} className="flex flex-wrap gap-2">
        {opcoes.map((opcao) => (
          <button
            key={opcao.id}
            type="button"
            aria-pressed={escolhida === opcao.id}
            className={cn(
              'sz-btn-outline min-h-11',
              escolhida === opcao.id && 'border-(--link) bg-(--parte-aprender-suave)',
            )}
            onClick={() => onEscolher(opcao.id)}
          >
            {opcao.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** "Apagar" pede a confirmação antes: o código e a sessão do convidado param na hora. */
function ApagarConvidado({
  convidado,
  onClose,
  onApagado,
}: {
  convidado: SponsoredGuestView | null
  onClose: () => void
  onApagado: (id: string) => void
}) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  useEffect(() => {
    if (convidado) setErro('')
  }, [convidado])

  async function apagar() {
    if (!convidado || enviando) return
    setEnviando(true)
    setErro('')
    try {
      const response = await sessionFetch(MULTIPLAYER_RESPONSAVEL_ROTAS.convidado(convidado.id), {
        method: 'DELETE',
      })
      if (!response.ok && response.status !== 404) {
        setErro(await fraseDaRecusa(response, 'Não deu para apagar agora. Tente de novo.'))
        return
      }
      onApagado(convidado.id)
    } catch {
      setErro('Não deu para apagar agora. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <MesaDialogo
      open={convidado !== null}
      onClose={onClose}
      title={convidado ? `Apagar ${convidado.nickname}?` : ''}
      footer={
        <>
          <button type="button" className="sz-btn-outline min-h-11" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className="sz-btn-danger min-h-11"
            disabled={enviando}
            onClick={() => void apagar()}
          >
            {enviando ? 'Apagando…' : 'Apagar'}
          </button>
        </>
      }
    >
      <p>
        Apagar um convidado tira ele da sala em que estiver e apaga o apelido e as partidas dele. O
        código de entrada para de valer na hora.
      </p>
      {erro ? (
        <p role="alert" className="mt-3 font-bold text-(--erro) text-[0.9rem]">
          {erro}
        </p>
      ) : null}
    </MesaDialogo>
  )
}
