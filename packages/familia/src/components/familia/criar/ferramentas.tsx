import {
  ArrowRight,
  Box,
  Lightbulb,
  Lock,
  Monitor,
  MonitorPlay,
  Music,
  PenLine,
} from 'lucide-react'
import Link from 'next/link'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import {
  type CriarDados,
  ehDaAssinatura,
  etiquetaDaFerramenta,
  FERRAMENTA,
  FERRAMENTAS,
  type FerramentaDeCriar,
  MOTIVO_DO_CADEADO,
  ultimoDaFerramenta,
} from '@/lib/criar'
import { desenhos } from './desenhos'
import { ExemploFerramenta } from './exemplo-ferramenta'
import { Janela } from './janela'

const acoes = {
  pensa: ['Planejar', Lightbulb],
  pinta: ['Desenhar', PenLine],
  molda: ['Modelar em 3D', Box],
  estudio: ['Criar um jogo', MonitorPlay],
  sonora: ['Fazer música', Music],
  'meu-computador': ['Treinar digitação', Monitor],
} as const
export function IconeCriacao({ tipo }: { tipo: FerramentaDeCriar }) {
  const Icone = acoes[tipo][1]
  const f = FERRAMENTA[tipo]
  return (
    <span
      className="grid size-11 shrink-0 place-items-center rounded-xl"
      style={{ backgroundColor: f.tagFundo, color: f.tagTinta }}
    >
      <Icone size={22} aria-hidden />
    </span>
  )
}
export function Ferramentas({
  dados,
  now,
  grupo,
}: {
  dados: CriarDados
  now: Date
  grupo: 'todas' | 'livres' | 'assinatura'
}) {
  const livres = grupo === 'livres'
  return (
    <ul
      className={`grid grid-cols-2 gap-2.5 sm:gap-3 ${grupo === 'todas' ? '@[34rem]/criar:grid-cols-3 @[58rem]/criar:grid-cols-6' : grupo === 'assinatura' ? 'md:grid-cols-4' : ''}`}
    >
      {FERRAMENTAS.filter(
        (f) => grupo === 'todas' || ehDaAssinatura(f.key) === (grupo === 'assinatura'),
      ).map((f) => {
        const acesso = dados.acesso[f.key]
        const aberta = acesso.kind === 'aberta'
        const resposta = f.key === 'meu-computador' ? null : dados.resumos[f.key]
        const resumo = resposta?.state === 'ok' ? resposta.value : null
        const ultimo = resumo && ultimoDaFerramenta(resumo, now)
        const acao = acoes[f.key][0]
        const aviso =
          acesso.kind === 'fechada'
            ? MOTIVO_DO_CADEADO[acesso.motivo]
            : !aberta
              ? dados.somenteLeitura
                ? 'Somente leitura'
                : 'Acesso não confirmado.'
              : null
        return (
          <li key={f.key} className="flex min-w-0">
            <Janela
              imediata
              titulo={f.nome}
              rotulo={`${acao} · ${f.nome}`}
              ampla
              classe={`sz-card group flex w-full min-w-0 flex-col overflow-hidden text-left hover:border-(--link) motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 ${livres ? 'sm:flex-row sm:items-center' : ''}`}
              botao={
                <>
                  <span
                    style={{ backgroundColor: f.tagFundo }}
                    className={`grid w-full place-items-center ${livres ? 'sm:w-1/3 sm:self-stretch' : ''}`}
                  >
                    <img
                      alt=""
                      loading="lazy"
                      src={desenhos[f.key]}
                      className="h-[5rem] w-full object-contain p-1.5 sm:h-28"
                    />
                  </span>
                  <span className="flex w-full flex-1 flex-col justify-between gap-1 px-2.5 py-2 text-[0.9rem] leading-tight [overflow-wrap:anywhere] sm:p-3">
                    <span className="font-black">{acao}</span>
                    <span
                      className="flex items-center justify-between gap-1 text-[0.85rem] font-extrabold"
                      style={{ color: f.tagTinta }}
                    >
                      {f.nome}
                      {aberta ? (
                        <ArrowRight size={16} className="shrink-0" aria-hidden />
                      ) : (
                        <Lock size={16} className="shrink-0" aria-hidden />
                      )}
                    </span>
                    {aviso && grupo === 'todas' ? (
                      <span className="text-muted-foreground">{aviso}</span>
                    ) : null}
                  </span>
                </>
              }
            >
              <div className="flex flex-col items-start gap-4">
                <p>{f.descricao}</p>
                <ExemploFerramenta tipo={f.key} />
                {aviso ? <p>{aviso}</p> : null}
                {resposta && resposta.state !== 'ok' ? (
                  <NaoDeuParaLer>Não conseguimos consultar os projetos do {f.nome}.</NaoDeuParaLer>
                ) : null}
                {f.key === 'meu-computador' ? (
                  <p>Os arquivos ficam neste aparelho.</p>
                ) : resumo && (resumo.total || resumo.mais || resumo.soNoAparelho) ? (
                  <p>{etiquetaDaFerramenta(f.key, resumo)}</p>
                ) : null}
                {ultimo ? <p>{ultimo}</p> : null}
                {aberta ? (
                  <Link href={f.href} prefetch={false} className="sz-btn min-h-11">
                    Abrir o {f.nome}
                    <ArrowRight aria-hidden />
                  </Link>
                ) : acesso.kind === 'fechada' && grupo === 'todas' ? (
                  <Link href={f.href} prefetch={false} className="sz-btn-outline">
                    Ver detalhes
                  </Link>
                ) : null}
              </div>
            </Janela>
          </li>
        )
      })}
    </ul>
  )
}
