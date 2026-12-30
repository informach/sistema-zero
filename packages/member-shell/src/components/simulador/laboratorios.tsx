import {
  contagemDosVotos,
  marcados,
  type PainelDe,
  painelDe,
} from '@sistemazero/core/activity-games/simulador'
import {
  BarrasDoPc,
  Comando,
  FaixasDoPc,
  LugarVazio,
  MalhaDoPc,
  PecaDoPc,
  SaidaDoPc,
  TabelaDoPc,
  TermometroDoPc,
  ValorDoPc,
} from '@sistemazero/ui/kids/computador'
import {
  Check,
  LayoutGrid,
  ListPlus,
  Percent,
  Plus,
  RotateCw,
  Square,
  Thermometer,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { rostoDaFamilia } from '../activity-library/rostos-da-familia'
import { Desenho, desde, Ladrilho } from '../kids'
import { escrito, Janela, reais, type Tela } from './comum'
import { Figura, Figuras } from './figura'
import { NumerosDeResposta, perguntaDeDentro } from './perguntas'

/** O laboratório de Matemática: o canteiro, o tempo ou os votos. */
export function Laboratorio(tela: Tela) {
  const p = painelDe(tela.c)
  if (p?.tipo === 'canteiro')
    return p.modo === 'plantar' ? <Plantar tela={tela} p={p} /> : <Medir tela={tela} p={p} />
  if (p?.tipo === 'clima') return <Clima tela={tela} p={p} />
  if (p?.tipo === 'votos') return <Votos tela={tela} p={p} />
  return (
    <Janela tela={tela}>
      <LugarVazio cheio>Nada para medir nesta missão.</LugarVazio>
    </Janela>
  )
}

/* ══ canteiro ══ */
function Plantar({ tela, p }: { tela: Tela; p: PainelDe<'canteiro'> }) {
  const flores = marcados(tela.s.values, 'flores')
  return (
    <Janela tela={tela}>
      <div className="kz-programa__centro">
        <div
          className="kz-canteiro-do-pc"
          style={{ '--kz-colunas': p.colunas } as React.CSSProperties}
        >
          {Array.from({ length: p.colunas * p.linhas }, (_, i) => {
            const flor = flores.includes(String(i))
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o quadrado do canteiro.
                key={i}
                type="button"
                aria-pressed={flor}
                aria-label={`Quadrado ${i + 1}, ${flor ? 'com flor' : 'vazio'}`}
                onClick={() => tela.act('planta', i)}
              >
                {flor ? <Figura nome="flor" /> : null}
              </button>
            )
          })}
        </div>
        <NumerosDeResposta tela={tela} em="coluna" />
      </div>
    </Janela>
  )
}

function Medir({ tela, p }: { tela: Tela; p: PainelDe<'canteiro'> }) {
  const { s, faixa, act } = tela
  const [volta, repetir] = useState(0)
  const largura = Number(s.values.lado ?? 1)
  const altura = Number(s.values.altura ?? 1)
  const jardim = faixa === 'explorador' && p.modo === 'medir'
  const banco = jardim && tela.c.id === 'lab-1-1-0-1' && largura === 5 && altura === 4
  const formiga = jardim && tela.c.id === 'lab-1-2-0-0' && largura === 7 && altura === 2
  const depois = desde(faixa, 'inventor')
  const m = p.unidade ? ` ${p.unidade}` : ''
  const m2 = p.unidade ? ` ${p.unidade}²` : ''
  const testes = marcados(s.values, 'testes').map(
    (t) => t.split('x').map(Number) as [number, number],
  )
  return (
    <Janela tela={tela}>
      <div className="kz-bancada-do-pc">
        <MalhaDoPc
          key={volta}
          ilustracao={banco ? 'banco' : formiga ? 'volta' : undefined}
          rotulo={`Malha com ${largura} de largura e ${altura} de altura`}
          colunas={p.colunas}
          linhas={p.linhas}
          largura={largura}
          altura={altura}
          onMarcar={(coluna, linha) => act('canteiro', linha * 10 + coluna)}
        />
        <div>
          <ValorDoPc
            rotulo="Largura"
            valor={largura}
            min={1}
            max={p.colunas}
            unidade={p.unidade}
            onMudar={(n) => act('lado', n)}
          />
          <ValorDoPc
            rotulo="Altura"
            valor={altura}
            min={1}
            max={p.linhas}
            unidade={p.unidade}
            onMudar={(n) => act('altura', n)}
          />
          {banco && (
            <p className="kz-pista-do-pc" role="status">
              O banco ocupa dois quadradinhos. Conte só os que ficaram livres.
            </p>
          )}
          {formiga && (
            <>
              <p className="kz-pista-do-pc" role="status">
                Siga a borda. Cada lado de um quadradinho vale um passo.
              </p>
              <Comando icone={RotateCw} onClick={() => repetir((v) => v + 1)}>
                Repetir a volta
              </Comando>
            </>
          )}
          {desde(faixa, 'construtor') ? (
            <div className="kz-saidas-do-pc">
              <SaidaDoPc
                nome={depois ? 'Perímetro' : 'Volta'}
                valor={`${2 * (largura + altura)}${m}`}
                cor="laranja"
                icone={<Desenho icone={Square} />}
              />
              <SaidaDoPc
                nome={depois ? 'Área' : 'Parte de dentro'}
                valor={`${largura * altura}${m2}`}
                cor="verde"
                icone={<Desenho icone={LayoutGrid} />}
              />
            </div>
          ) : null}
          {p.testes ? (
            <>
              <Comando icone={ListPlus} onClick={() => act('teste', '', 'Guardado na lista.')}>
                Guardar este teste
              </Comando>
              {testes.length ? (
                <TabelaDoPc
                  rotulo="Já testei"
                  colunas={['Já testei', 'Perímetro', 'Área']}
                  linhas={testes.map(([a, b]) => ({
                    id: `${a}x${b}`,
                    celulas: [`${a} por ${b}`, `${2 * (a + b)}${m}`, `${a * b}${m2}`],
                    destaque: a * b === largura * altura && a + b === largura + altura,
                  }))}
                />
              ) : null}
            </>
          ) : null}
          {p.materiais ? (
            <TabelaDoPc
              rotulo="Materiais"
              colunas={['Material', 'Preço']}
              linhas={p.materiais.map((x) => ({
                id: x.nome,
                celulas: [
                  x.nome,
                  `${reais(x.preco)} cada ${x.medida === 'dentro' ? `${p.unidade ?? 'm'}²` : p.unidade === 'cm' ? 'cm' : 'metro'}`,
                ],
              }))}
            />
          ) : null}
        </div>
      </div>
    </Janela>
  )
}

/* ══ clima ══ */
const TEMPO = { sol: 'Sol', chuva: 'Chuva', nuvem: 'Nuvem', vento: 'Vento', neve: 'Neve' } as const

function Clima({ tela, p }: { tela: Tela; p: PainelDe<'clima'> }) {
  const { s, faixa, act } = tela
  const graus = (n: number) => `${escrito(n)}°`
  if (p.modo === 'figuras') {
    const { peca } = perguntaDeDentro(tela)
    return (
      <Janela tela={tela} titulo="Tempo">
        <div className="kz-programa__centro">
          {p.dias.map((d, i) => (
            <PecaDoPc
              key={d.nome}
              className="kz-dia-do-pc"
              {...peca(i)}
              figura={
                <>
                  <Figura nome={d.tempo ?? 'sol'} rotulo={d.nome} />
                  {d.max === undefined ? null : (
                    <TermometroDoPc valor={d.max} min={0} max={42} rotulo={graus(d.max)} />
                  )}
                </>
              }
            />
          ))}
        </div>
      </Janela>
    )
  }
  if (p.modo === 'semana') {
    const marcas = marcados(s.values, 'marcas')
    const festa = faixa === 'explorador' && tela.c.id === 'lab-1-0-1-2'
    const passeio = faixa === 'explorador' && tela.c.id === 'lab-1-2-1-1'
    const legenda: Record<string, string> = festa
      ? { Ter: 'Hoje', Qua: 'Dia 1', Sáb: 'Festa' }
      : passeio
        ? { Qui: 'Dia 1' }
        : {}
    return (
      <Janela tela={tela}>
        <div className="kz-semana-do-pc">
          {(festa || passeio) && (
            <p className="kz-pista-do-pc">
              {festa
                ? 'Hoje é terça. Conte a partir de amanhã, até o dia da festa.'
                : 'A quinta já faz parte do passeio. Comece a contar nela.'}
            </p>
          )}
          {p.dias.map((d, i) => (
            <PecaDoPc
              key={d.nome}
              figura={<Figura nome={d.tempo ?? 'sol'} rotulo={TEMPO[d.tempo ?? 'sol']} />}
              nome={
                legenda[d.nome] ? (
                  <span>
                    {d.nome}
                    <b className="kz-marco-do-dia">{legenda[d.nome]}</b>
                  </span>
                ) : (
                  d.nome
                )
              }
              escolhida={marcas.includes(String(i))}
              onClick={() => act('marca', i)}
            />
          ))}
        </div>
      </Janela>
    )
  }
  const dias = p.dias.map((d) => ({ nome: d.nome, min: d.min ?? 0, max: d.max ?? 0 }))
  const qual = s.values.linha === undefined ? undefined : Number(s.values.linha)
  const dia = qual === undefined ? undefined : dias[qual]
  return (
    <Janela tela={tela}>
      <div className="kz-bancada-do-pc">
        <div>
          <div className="kz-linha" role="group" aria-label="O que abrir">
            {dias.map((d, i) => (
              <Comando
                key={d.nome}
                icone={s.values[`linha:${i}`] ? Check : Thermometer}
                ligado={i === qual}
                onClick={() => act('linha', i)}
              >
                {d.nome}
              </Comando>
            ))}
          </div>
          {dia ? (
            <div className="kz-saidas-do-pc" aria-live="polite">
              <SaidaDoPc nome="Mais baixa" valor={graus(dia.min)} />
              <SaidaDoPc nome="Mais alta" valor={graus(dia.max)} cor="laranja" />
              {desde(faixa, 'construtor') ? (
                <SaidaDoPc nome="Variação" valor={graus(dia.max - dia.min)} cor="verde" />
              ) : null}
              {p.media ? (
                <SaidaDoPc nome="Média" valor={graus((dia.min + dia.max) / 2)} cor="roxo" />
              ) : null}
            </div>
          ) : (
            <LugarVazio>Toque em um nome para ver as medidas.</LugarVazio>
          )}
        </div>
        <FaixasDoPc
          titulo={desde(faixa, 'inventor') ? 'Da mínima à máxima' : 'Da mais baixa à mais alta'}
          dias={dias}
          escolhido={qual}
        />
      </div>
    </Janela>
  )
}

/* ══ votos ══ */
function Votos({ tela, p }: { tela: Tela; p: PainelDe<'votos'> }) {
  const { s, faixa, act } = tela
  const registrados = Number(s.values.total || 0)
  const votos = contagemDosVotos(p, registrados)
  const total = votos.reduce((t, n) => t + n, 0)
  const vez = p.fila[registrados]
  const quer = vez && p.opcoes[vez.opcao]
  const rosto = rostoDaFamilia(vez?.quem ?? '')
  if (p.modo === 'figuras') {
    const { peca } = perguntaDeDentro(tela)
    return (
      <Janela tela={tela}>
        {vez && quer ? (
          <p className="kz-vez-do-voto" aria-live="polite">
            {rosto ? (
              <img src={rosto} alt="" width={74} height={74} />
            ) : (
              <Ladrilho icone={UserRound} cor="noite" />
            )}
            <b className="kz-nome">
              {vez.quem ? `${vez.quem} quer` : 'Mais um amigo quer'}
              <span className="kz-so-leitor"> {quer.nome}</span>
            </b>
            <Figura nome={quer.art ?? 'maca'} />
          </p>
        ) : p.fila.length ? (
          <p className="kz-vez-do-voto" role="status">
            <Ladrilho icone={Check} cor="verde" />
            <b className="kz-nome">Todos votaram!</b>
          </p>
        ) : null}
        <div className="kz-filas-de-votos">
          {p.opcoes.map((o, i) => (
            <PecaDoPc
              key={o.nome}
              className="kz-fila-de-votos"
              nome={faixa === 'faisca' ? <span className="kz-so-leitor">{o.nome}</span> : o.nome}
              {...(p.fila.length ? { onClick: vez ? () => act('voto', i) : undefined } : peca(i))}
            >
              <Figuras nome={o.art ?? 'maca'} quantas={votos[i] ?? 0} />
              <span className="kz-so-leitor">{votos[i]}</span>
              {vez ? (
                <i aria-hidden>
                  <Desenho icone={Plus} traco={3} />
                </i>
              ) : null}
            </PecaDoPc>
          ))}
        </div>
      </Janela>
    )
  }
  const todos = p.ja.reduce((t, n) => t + n, 0) + p.fila.length
  const nome = desde(faixa, 'inventor') ? 'votos' : 'respostas'
  const parte = (n: number) => `${escrito(Math.round((n / Math.max(1, total)) * 1000) / 10)}%`
  return (
    <Janela tela={tela}>
      <div className="kz-bancada-do-pc">
        <div>
          {quer ? (
            <p className="kz-na-mao" aria-live="polite">
              {`Resposta ${registrados + 1} de ${p.fila.length}: ${quer.nome}`}
            </p>
          ) : (
            <span role="status" className="kz-feito-do-pc">
              <Desenho icone={Check} traco={3.4} />
              {p.fila.length
                ? `${todos} de ${todos} ${nome} ${nome === 'votos' ? 'registrados' : 'registradas'}`
                : `${todos} ${nome} ${nome === 'votos' ? 'registrados' : 'registradas'}`}
            </span>
          )}
          <div className="kz-opcoes-de-voto" data-porcento={s.values.porcento || undefined}>
            {p.opcoes.map((o, i) => (
              <button
                key={o.nome}
                type="button"
                className="kz-peca-do-pc"
                disabled={!vez}
                onClick={() => act('voto', i)}
              >
                <b>{o.nome}</b>
                <output>{votos[i]}</output>
                {s.values.porcento ? <small>{parte(votos[i] ?? 0)}</small> : null}
              </button>
            ))}
          </div>
          {p.porcento && !vez ? (
            <Comando
              icone={Percent}
              ligado={!!s.values.porcento}
              onClick={() => act('porcento', s.values.porcento ? '' : 'sim')}
            >
              Ver em porcentagem
            </Comando>
          ) : null}
        </div>
        <BarrasDoPc
          titulo="Votos em cada opção"
          barras={p.opcoes.map((o, i) => ({ nome: o.nome, valor: votos[i] ?? 0 }))}
          maximo={Math.max(...contagemDosVotos(p, p.fila.length))}
          linha={p.linha}
        />
      </div>
    </Janela>
  )
}
