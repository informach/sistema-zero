import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Balao,
  Botao,
  Cartao,
  desde,
  Ladrilho,
  Recado,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { type ParaFazerView, paraFazerCount } from '@sistemazero/member-shell/lib/para-fazer'
import { RotateCcw, Route, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { daEscola, type OrigemDoPedido, type Pedido, pedidoDe, pedidosFeitos } from '@/lib/pedidos'
import { arteDaFamilia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'
import { AjudaDoPedido } from './ajuda-do-pedido'
import { ORIGEM, RecadosDoPedido, SeloDoEstado } from './selos'

function Linha({
  pedido,
  faixa,
  primeiro,
}: {
  pedido: Pedido
  faixa: AgeBand
  /** O botão amarelo é um só: o do primeiro que abre. */
  primeiro: boolean
}) {
  const crianca = !desde(faixa, 'construtor')
  return (
    <Cartao
      como="li"
      solto
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*0.7)] p-[calc(var(--fx-vao)*0.5)]"
    >
      <Ladrilho {...ORIGEM[pedido.origem]} className="[--kz-lado:calc(var(--fx-ladrilho)*2)]" />
      <div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start gap-1.5">
        <h3 className="kz-nome">{pedido.titulo}</h3>
        {pedido.detalhe ? <p className="kz-apoio">{pedido.detalhe}</p> : null}
        <div className="flex flex-wrap gap-1.5">
          <SeloDoEstado pedido={pedido} />
          <RecadosDoPedido quantos={pedido.recados} />
        </div>
      </div>
      {crianca ? (
        <ZappyOuvirButton
          textos={[`${pedido.titulo}.`, pedido.quando ?? '', pedido.estadoDito]}
          rotulo={`Ouvir: ${pedido.titulo}`}
          compacto
        />
      ) : null}
      {pedido.href ? (
        <Botao
          papel={primeiro ? 'seguir' : 'outro'}
          icone={pedido.acao === 'Rever' ? RotateCcw : undefined}
          como={Link}
          href={pedido.href}
          prefetch={false}
          aria-label={`${pedido.acao}: ${pedido.titulo}`}
          className={crianca ? 'max-sm:flex-auto' : 'max-sm:w-full'}
        >
          {pedido.acao}
        </Botao>
      ) : faixa === 'faisca' ? (
        <AjudaDoPedido titulo={pedido.titulo} />
      ) : null}
    </Cartao>
  )
}

/**
 * "Para fazer" (a `/atividades`): o que a escola pediu, o que a família sugeriu, o que ficou pela
 * metade e, no Explorador, o que acabou de fazer. Parte sem pedido some; a que não veio diz isso no
 * lugar dela, e o resto continua.
 */
export function ParaFazer({
  faixa,
  view,
  cursos,
}: {
  faixa: AgeBand
  view: ParaFazerView
  cursos: ReadonlyMap<string, string>
}) {
  const crianca = !desde(faixa, 'construtor')
  const adulto = faixa === 'realizador'
  const visiveis = adulto ? { ...view, family: null } : view
  const grupos: { origem: OrigemDoPedido; titulo: string; pedidos: Pedido[] }[] = [
    {
      origem: 'escola',
      titulo: daEscola(faixa),
      pedidos: (visiveis.school ?? []).map((item) =>
        pedidoDe({ kind: 'escola', item }, faixa, cursos),
      ),
    },
    {
      origem: 'familia',
      titulo: crianca ? 'Da sua família' : 'Da família',
      pedidos: (visiveis.family ?? []).map((item) =>
        pedidoDe({ kind: 'familia', item }, faixa, cursos),
      ),
    },
    {
      origem: 'comecou',
      titulo: crianca ? 'Você começou' : 'Continuar',
      pedidos: (visiveis.continuing ?? []).map((item) =>
        pedidoDe({ kind: 'continuar', item }, faixa, cursos),
      ),
    },
    {
      origem: 'feito',
      titulo: 'Você já fez',
      pedidos: faixa === 'explorador' ? pedidosFeitos(visiveis) : [],
    },
  ]
  const quantos = paraFazerCount(visiveis)
  const primeiro = grupos
    .flatMap((grupo) => (grupo.origem === 'feito' ? [] : grupo.pedidos))
    .find((pedido) => pedido.href)
  const faisca = faixa === 'faisca'
  const conselho = faisca
    ? 'Estes aqui estão esperando por você!'
    : crianca
      ? 'Você escolhe por qual começar. Um de cada vez!'
      : 'Comece pelo que tem data. O resto espera por você.'
  const tituloVazio = faisca ? 'Você já fez tudo!' : 'Nada para fazer agora'
  const vazio = faisca
    ? 'Quer escolher uma brincadeira?'
    : adulto
      ? 'Quando a turma tiver uma atividade, ela aparece aqui. Enquanto isso, siga uma trilha.'
      : 'Quando a escola ou a família pedirem algo, aparece aqui. Enquanto isso, escolha uma trilha.'
  return (
    <>
      {!view.partial && quantos > 1 ? (
        <Balao pose="happy" ouvir={desde(faixa, 'arquiteto') ? null : [conselho]}>
          {conselho}
        </Balao>
      ) : null}
      {view.partial ? (
        <NaoAbriu
          daPagina={quantos === 0}
          className={quantos === 0 ? 'kz-para-fazer-vazio' : undefined}
          frase={faisca ? '' : 'O que você já fez continua guardado.'}
          titulo={
            faisca && quantos === 0
              ? 'Os pedidos não vieram agora'
              : view.school === null
                ? adulto
                  ? 'As atividades da turma não vieram agora'
                  : 'Os pedidos da escola não vieram agora'
                : 'Uma parte dos pedidos não veio agora'
          }
        />
      ) : quantos === 0 ? (
        <Recado
          className="kz-para-fazer-vazio"
          titulo={tituloVazio}
          pose="happy"
          figura={
            desde(faixa, 'arquiteto') ? undefined : (
              <img src={arteDaFamilia('brincar', faixa)} alt="" />
            )
          }
          ouvir={[tituloVazio, vazio]}
          acoes={
            <>
              <Botao
                papel="seguir"
                grande
                icone={Route}
                como={Link}
                href="/trilhas"
                prefetch={false}
              >
                {faisca ? 'Ver minha trilha' : 'Ver as trilhas'}
              </Botao>
              {faixa === 'explorador' ? (
                <Botao
                  papel="outro"
                  grande
                  icone={Sparkles}
                  como={Link}
                  href="/criar"
                  prefetch={false}
                >
                  Criar do meu jeito
                </Botao>
              ) : null}
            </>
          }
        >
          {vazio}
        </Recado>
      ) : null}
      {grupos.map(({ origem, titulo, pedidos }) =>
        pedidos.length ? (
          <section
            key={origem}
            aria-labelledby={`para-fazer-${origem}`}
            className="flex flex-col gap-[calc(var(--fx-vao)*0.6)]"
          >
            <TituloDaParte
              id={`para-fazer-${origem}`}
              ouvir={
                crianca ? [`${titulo}.`, ...pedidos.map((pedido) => `${pedido.titulo}.`)] : null
              }
            >
              <span className="kz-linha">
                <Ladrilho {...ORIGEM[origem]} />
                {titulo}
              </span>
            </TituloDaParte>
            <ul className="m-0 flex list-none flex-col gap-[calc(var(--fx-vao)*0.5)] p-0">
              {pedidos.map((pedido) => (
                <Linha
                  key={pedido.chave}
                  pedido={pedido}
                  faixa={faixa}
                  primeiro={pedido === primeiro}
                />
              ))}
            </ul>
          </section>
        ) : null,
      )}
      {!crianca && visiveis.school?.length ? (
        <Cartao como="aside">
          <h2 className="kz-nome">Cada coisa no seu lugar</h2>
          <p className="kz-apoio">
            {adulto
              ? 'O que é da turma volta para a turma. O que você cria por conta própria é só seu.'
              : 'O que é da escola volta para a escola. O que você cria por conta própria em casa é só seu e da sua família.'}
          </p>
        </Cartao>
      ) : null}
    </>
  )
}
