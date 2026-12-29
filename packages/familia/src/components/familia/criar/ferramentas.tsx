import { Box, Lightbulb, Lock, type LucideIcon, MonitorPlay, PenLine } from 'lucide-react'
import Link from 'next/link'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { cn } from '@/lib/cn'
import {
  type AcessoDaFerramenta,
  etiquetaDaFerramenta,
  FERRAMENTAS,
  type FerramentaDeCriar,
  MOTIVO_DO_CADEADO,
  type ResumoDaFerramenta,
  ultimoDaFerramenta,
} from '@/lib/criar'
import type { Read } from '@/lib/home-data'

const ICONE: Record<FerramentaDeCriar, LucideIcon> = {
  pensa: Lightbulb,
  pinta: PenLine,
  molda: Box,
  estudio: MonitorPlay,
}

/**
 * As quatro ferramentas (prancha Criar, `.tool`): o ladrilho na cor da ferramenta, a contagem do
 * que a pessoa já criou nela, o último item e "Abrir o …". Fechada, o cadeado com o motivo (a
 * página da ferramenta explica com calma); a leitura que falhou diz "Não deu para ler agora".
 */
export function Ferramentas({
  acesso,
  resumos,
  now,
}: {
  acesso: Record<FerramentaDeCriar, AcessoDaFerramenta>
  resumos: Record<FerramentaDeCriar, Read<ResumoDaFerramenta>>
  now: Date
}) {
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(14rem,100%),1fr))] gap-4 p-0">
      {FERRAMENTAS.map((ferramenta) => {
        const Icone = ICONE[ferramenta.key]
        const estado = acesso[ferramenta.key]
        const resumo = resumos[ferramenta.key]
        const ultimo = resumo.state === 'ok' ? ultimoDaFerramenta(resumo.value, now) : null
        const id = `ferramenta-${ferramenta.key}`
        return (
          <li key={ferramenta.key} className="flex min-w-0">
            <article
              aria-labelledby={id}
              className="sz-card flex min-w-0 flex-1 flex-col gap-3 p-5 max-md:p-4"
            >
              <span
                aria-hidden
                className={cn(
                  'grid size-12 shrink-0 place-items-center rounded-[14px] text-white',
                  estado.kind === 'fechada' && 'saturate-[0.35]',
                )}
                style={{ backgroundColor: ferramenta.cor }}
              >
                <Icone className="size-6" />
              </span>
              <div className="flex flex-col gap-1">
                <h3 id={id} className="sz-h3">
                  {ferramenta.nome}
                </h3>
                <p className="m-0 text-[0.85rem] text-muted-foreground">{ferramenta.descricao}</p>
              </div>
              {/* O pé no fundo do cartão: a etiqueta e o botão alinhados nos quatro cartões (o que varia
                  de um cartão para outro, o cadeado e o último item, fica acima da etiqueta). */}
              <div className="mt-auto flex flex-col items-start gap-3 pt-1">
                {estado.kind === 'fechada' ? (
                  <p className="m-0 flex items-start gap-1.5 font-bold text-(--aviso-texto) text-[0.85rem]">
                    <Lock aria-hidden className="mt-0.5 size-[0.95rem] shrink-0" />
                    {MOTIVO_DO_CADEADO[estado.motivo]}
                  </p>
                ) : estado.kind === 'consultando' ? (
                  <p className="m-0 text-[0.85rem] text-muted-foreground">Acesso em consulta.</p>
                ) : null}
                {resumo.state !== 'ok' ? (
                  <NaoDeuParaLer className="self-stretch">
                    O que você criou no {ferramenta.nome} continua guardado.
                  </NaoDeuParaLer>
                ) : (
                  <>
                    {ultimo ? (
                      <p className="m-0 font-bold text-[0.85rem] text-muted-foreground [overflow-wrap:anywhere]">
                        {ultimo}
                      </p>
                    ) : null}
                    <span
                      className="sz-tag max-w-full [overflow-wrap:anywhere]"
                      style={{ backgroundColor: ferramenta.tagFundo, color: ferramenta.tagTinta }}
                    >
                      {etiquetaDaFerramenta(ferramenta.key, resumo.value)}
                    </span>
                  </>
                )}
                <Link
                  href={ferramenta.href}
                  prefetch={false}
                  className="sz-btn-outline min-h-11 px-4 text-[0.85rem]"
                >
                  Abrir o {ferramenta.nome}
                </Link>
              </div>
            </article>
          </li>
        )
      })}
    </ul>
  )
}
