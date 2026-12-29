import {
  Box,
  Lightbulb,
  Lock,
  type LucideIcon,
  Monitor,
  MonitorPlay,
  Music,
  PenLine,
} from 'lucide-react'
import Link from 'next/link'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { cn } from '@/lib/cn'
import {
  type AcessoDaFerramenta,
  COM_CRIACOES,
  ehDaAssinatura,
  etiquetaDaFerramenta,
  FERRAMENTAS,
  type FerramentaDeCriar,
  MOTIVO_DO_CADEADO,
  type ResumosDeCriar,
  ultimoDaFerramenta,
} from '@/lib/criar'
import { ExemploFerramenta } from './exemplo-ferramenta'

const ICONE: Record<FerramentaDeCriar, LucideIcon> = {
  pensa: Lightbulb,
  pinta: PenLine,
  molda: Box,
  estudio: MonitorPlay,
  sonora: Music,
  'meu-computador': Monitor,
}

/**
 * As seis ferramentas (prancha Criar, `.tool`): o ladrilho na cor da ferramenta, a contagem do
 * que a pessoa já criou nela, o último item e "Abrir o …". Fechada, o cadeado com o motivo (a
 * página da ferramenta explica com calma); a leitura que falhou diz "Não deu para ler agora". O que
 * fica só no aparelho diz isso na etiqueta.
 */
export function Ferramentas({
  acesso,
  resumos,
  now,
  somenteLeitura = false,
  porPlano = false,
  falhaGeral = false,
}: {
  somenteLeitura?: boolean
  porPlano?: boolean
  falhaGeral?: boolean
  acesso: Record<FerramentaDeCriar, AcessoDaFerramenta>
  resumos: ResumosDeCriar
  now: Date
}) {
  return (
    <ul className="m-0 grid list-none gap-4 sm:grid-cols-2 xl:grid-cols-3 p-0">
      {FERRAMENTAS.map((ferramenta) => {
        const Icone = ICONE[ferramenta.key]
        const estado = acesso[ferramenta.key]
        const comConta = COM_CRIACOES.find(({ key }) => key === ferramenta.key)
        const resumo = comConta ? resumos[comConta.key] : null
        const ultimo = resumo?.state === 'ok' ? ultimoDaFerramenta(resumo.value, now) : null
        const etiqueta =
          !comConta || !resumo
            ? 'Arquivos neste aparelho'
            : resumo.state === 'ok' &&
                (resumo.value.total || resumo.value.mais || resumo.value.soNoAparelho)
              ? etiquetaDaFerramenta(comConta.key, resumo.value)
              : null
        const id = `ferramenta-${ferramenta.key}`
        return (
          <li key={ferramenta.key} className="flex min-w-0">
            <article
              aria-labelledby={id}
              className="sz-card flex min-w-0 flex-1 flex-col gap-3 p-5 max-md:p-4"
            >
              <ExemploFerramenta tipo={ferramenta.key} />
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-[14px] text-white',
                    estado.kind === 'fechada' && 'saturate-[0.35]',
                  )}
                  style={{ backgroundColor: ferramenta.cor }}
                >
                  <Icone className="size-6" />
                </span>

                <h3 id={id} className="sz-h3">
                  {ferramenta.nome}
                </h3>
              </div>
              <p className="m-0 text-[0.9rem] text-muted-foreground">{ferramenta.descricao}</p>
              {/* O pé no fundo do cartão: a etiqueta e o botão alinhados nos quatro cartões (o que varia
                  de um cartão para outro, o cadeado e o último item, fica acima da etiqueta). */}
              {(!falhaGeral || estado.kind === 'aberta') && (
                <div className="mt-auto flex flex-col items-start gap-3 pt-1">
                  {estado.kind === 'fechada' ? (
                    <p className="m-0 flex items-start gap-1.5 font-bold text-(--aviso-texto) text-[0.85rem]">
                      <Lock aria-hidden className="mt-0.5 size-[0.95rem] shrink-0" />
                      {porPlano && ehDaAssinatura(ferramenta.key)
                        ? 'Com a assinatura'
                        : MOTIVO_DO_CADEADO[estado.motivo]}
                    </p>
                  ) : estado.kind === 'consultando' ? (
                    <p className="m-0 text-[0.85rem] text-muted-foreground">
                      {somenteLeitura ? 'Somente leitura' : 'Acesso não confirmado.'}
                    </p>
                  ) : null}
                  {resumo && resumo.state !== 'ok' && !falhaGeral ? (
                    <NaoDeuParaLer className="self-stretch">
                      O que você criou no {ferramenta.nome} continua guardado.
                    </NaoDeuParaLer>
                  ) : null}
                  {ultimo ? (
                    <p className="m-0 font-bold text-[0.85rem] text-muted-foreground [overflow-wrap:anywhere]">
                      {ultimo}
                    </p>
                  ) : null}
                  {etiqueta ? (
                    <span
                      className="sz-tag max-w-full [overflow-wrap:anywhere]"
                      style={{ backgroundColor: ferramenta.tagFundo, color: ferramenta.tagTinta }}
                    >
                      {etiqueta}
                    </span>
                  ) : null}
                  {estado.kind === 'aberta' ? (
                    <Link
                      href={ferramenta.href}
                      prefetch={false}
                      className="sz-btn-outline min-h-11 px-4 text-[0.85rem]"
                    >
                      Abrir o {ferramenta.nome}
                    </Link>
                  ) : estado.kind === 'fechada' && !porPlano ? (
                    <Link
                      href={ferramenta.href}
                      prefetch={false}
                      className="sz-btn-quiet min-h-11 text-[0.85rem]"
                    >
                      Ver detalhes<span className="sr-only"> do {ferramenta.nome}</span>
                    </Link>
                  ) : null}
                </div>
              )}
            </article>
          </li>
        )
      })}
    </ul>
  )
}
