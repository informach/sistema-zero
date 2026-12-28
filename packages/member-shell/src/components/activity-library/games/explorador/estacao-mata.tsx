'use client'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BellOff,
  BellRing,
  Bird,
  Camera,
  Cloud,
  CloudOff,
  Cog,
  DoorClosed,
  DoorOpen,
  Download,
  Droplets,
  Eye,
  FileText,
  Folder,
  Headphones,
  House,
  Image,
  Leaf,
  Mic,
  Monitor,
  Mountain,
  Plus,
  Radio,
  Save,
  Server,
  ShieldCheck,
  Sprout,
  Sun,
  Tablet,
  Trees,
  Volume2,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { ExploradorGameProps } from './tipos'

export type PropsMata = ExploradorGameProps<'aula_ct_computacao'>
export type Painel = {
  config: PropsMata['config']
  p: readonly number[]
  trocar: (passos: readonly number[]) => void
  trava: boolean
  erro: number
  n: number
  fim: boolean
}
const letras = 'ABC'
const cores = ['Areia', 'Água', 'Mata', 'Sol']
export function celula(i: number) {
  return letras[Math.floor(i / 3)]! + String((i % 3) + 1)
}
export function legenda({ config, p }: Painel, i: number) {
  return config.grupos[i]?.opcoes[p[i] ?? -1] ?? '…'
}
function Grade({ p, trocar, trava, erro, n }: Painel) {
  const alvo = p.indexOf(-1)
  return (
    <>
      <div className="mt-grade">
        <b aria-hidden />
        <b>1</b>
        <b>2</b>
        <b>3</b>
        {[0, 1, 2].map((l) => (
          <div className="mt-linha" key={l}>
            <b>{letras[l]}</b>
            {[0, 1, 2].map((k) => {
              const i = l * 3 + k,
                qual = p.indexOf(i)
              return (
                <button
                  type="button"
                  data-casa={i}
                  disabled={trava || (qual < 0 && alvo < 0 && erro < 0)}
                  aria-label={
                    celula(i) +
                    (qual === 0 ? ' · retirar nascente' : qual === 1 ? ' · retirar abrigo' : '')
                  }
                  aria-pressed={qual >= 0}
                  data-falha={erro >= 0 && erro === qual}
                  data-vez={n > 0 && n === qual + 1}
                  key={k}
                  onClick={() => {
                    const a = [...p]
                    if (qual >= 0) a[qual] = -1
                    else a[alvo >= 0 ? alvo : erro] = i
                    trocar(a)
                  }}
                >
                  {qual === 0 ? (
                    <Droplets />
                  ) : qual === 1 ? (
                    <House />
                  ) : i === 2 || i === 7 ? (
                    <Trees />
                  ) : (
                    <span>·</span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <div className="mt-fita">
        {['Nascente', 'Abrigo'].map((s, i) => (
          <span data-vez={i === alvo} key={s}>
            {i === 0 ? <Droplets /> : <House />}
            {s} · {(p[i] ?? -1) < 0 ? '?' : celula(p[i]!)}
          </span>
        ))}
      </div>
    </>
  )
}
const itens = ['Água', 'Lanterna', 'Mapa', 'Rádio']
function Lista({ p, trocar, trava, erro, fim }: Painel) {
  function mover(i: number, j: number) {
    const a = [...p]
    const valor = a.splice(i, 1)[0]!
    a.splice(j, 0, valor)
    trocar(a)
  }
  return (
    <>
      <ol className="mt-lista">
        {p.map((v, i) => (
          <li key={v} data-falha={erro === i}>
            <b>
              {i + 1} · {itens[v]}
            </b>
            {!fim && (
              <>
                {' '}
                <button
                  disabled={trava || !i}
                  type="button"
                  aria-label={'Subir ' + itens[v]}
                  onClick={() => mover(i, i - 1)}
                >
                  <ArrowUp />
                </button>
                <button
                  disabled={trava || i === p.length - 1}
                  type="button"
                  aria-label={'Descer ' + itens[v]}
                  onClick={() => mover(i, i + 1)}
                >
                  <ArrowDown />
                </button>
                <button
                  disabled={trava}
                  type="button"
                  aria-label={'Retirar ' + itens[v]}
                  onClick={() => trocar(p.filter((_, j) => i !== j))}
                >
                  <X />
                </button>
              </>
            )}
          </li>
        ))}
      </ol>
      <div className="mt-fita">
        {itens.map(
          (nome, i) =>
            !fim &&
            !p.includes(i) && (
              <button type="button" disabled={trava} key={nome} onClick={() => trocar([...p, i])}>
                <Plus /> {nome}
              </button>
            ),
        )}
      </div>
      <p role="status">
        {p.length > 3
          ? 'Quatro itens. Retire um para caber na mochila.'
          : p.length === 1
            ? 'Um item. Ainda cabem dois.'
            : p.length + ' de 3 itens para a viagem'}
      </p>
    </>
  )
}
function Rede(q: Painel) {
  const [ponte, parada] = q.p
  const visitou = q.n > 0
  const chegou = q.n > 1 && ponte === 2 * (parada ?? -1)
  return (
    <div className="mt-rede">
      <svg
        viewBox="0 0 400 163"
        role="img"
        aria-label={
          'Base ligada ao lago e à torre. Nova ponte entre ' +
          legenda(q, 0) +
          (visitou ? (chegou ? '. Chegou ao mirante.' : '. Chegou até ' + legenda(q, 1)) : '')
        }
      >
        <path
          d="M52 81 190 31M52 81 190 131"
          stroke="#697d96"
          strokeWidth="7"
          strokeDasharray="10 4"
        />
        {ponte !== -1 && (
          <path
            d={ponte === 1 ? 'M190 31V131' : ponte === 0 ? 'M190 31L346 81' : 'M190 131L346 81'}
            stroke="#1665b6"
            strokeWidth="9"
          />
        )}
        {visitou && (
          <path
            d={'M52 81 L190 ' + (parada === 0 ? '31' : '131') + (chegou ? ' L346 81' : '')}
            stroke="#ef9c16"
            strokeWidth="6"
            fill="none"
          />
        )}
        {['Base', 'Lago', 'Torre', 'Mirante'].map((t, i) => {
          const x = [52, 190, 190, 346][i]!,
            y = [81, 31, 131, 81][i]!
          const ativo = chegou ? i === 3 : visitou ? i === 1 + (parada ?? -1) : i === 0
          return (
            <g key={t}>
              <rect
                x={x - 48}
                y={y - 23}
                width="96"
                height="46"
                rx="16"
                stroke="#214976"
                strokeWidth="3"
                fill={ativo ? '#ffdc81' : 'white'}
              />
              <text x={x} y={y + 6} textAnchor="middle" fill="#143051" fontSize="19">
                {t}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
function Mudas({ p, n, config }: Painel) {
  const sensor = config.cena === 'limite'
  const linhas = sensor ? 2 : 1 + p[0]!
  const colunas = sensor ? 4 : p[1]! + 1
  const quantidade = (l: number) => (sensor ? ([3, l === 0 ? 2 : 4, 2][p[0]!] ?? 0) : colunas)
  const total = Array.from({ length: linhas }, (_, i) => quantidade(i)).reduce((x, y) => x + y, 0)
  return (
    <>
      <div className="mt-canteiro">
        {[0, 1, 2].slice(0, sensor ? 2 : 3).map((l) => (
          <div key={l}>
            <b>{l + 1}</b>
            {[0, 1, 2, 3].map((k) => {
              const cerca = sensor && l === 0 && k >= 2
              const plantou =
                l < linhas &&
                k < quantidade(l) &&
                k + (l ? quantidade(0) : 0) + (l === 2 ? quantidade(1) : 0) < n
              return (
                <span
                  role="img"
                  key={k}
                  className={cerca ? 'mt-cerca' : ''}
                  aria-label={
                    cerca
                      ? plantou
                        ? 'Tentativa bloqueada pela cerca'
                        : 'Cerca'
                      : plantou
                        ? 'Muda'
                        : 'Livre'
                  }
                >
                  {cerca ? plantou ? <X /> : '╳' : plantou ? <Sprout /> : '·'}
                </span>
              )
            })}
            {sensor && (
              <b role="img" aria-label="Fim da fileira">
                ▥
              </b>
            )}
          </div>
        ))}
      </div>
      <p role="status">
        {n
          ? sensor && p[0] === 0 && n >= 3
            ? n - 1 + ' mudas plantadas. Uma tentativa atingiu a cerca.'
            : n === 1
              ? '1 muda plantada'
              : Math.min(n, total) + ' mudas plantadas'
          : sensor
            ? '▥ Cerca no fim de cada trecho livre'
            : 'O canteiro está pronto para o teste.'}
      </p>
    </>
  )
}
function Pixels(q: Painel) {
  const { p, n, config, trocar, trava, erro } = q
  const bits = config.cena === 'bits'
  const modelo = [0, 1, 0, 1, 1, 1]
  return bits ? (
    <>
      <div className="mt-paineis">
        {['Modelo', 'Editor', 'Recebido'].map((nome, k) => (
          <div key={nome}>
            <b>{nome}</b>
            <div className="mt-pixels">
              {p.map((v, i) =>
                k === 1 ? (
                  <button
                    type="button"
                    aria-label={'Pixel ' + (i + 1) + ' • ' + v}
                    aria-pressed={!!v}
                    data-falha={erro === i}
                    key={'casa' + String(i)}
                    disabled={trava}
                    onClick={() => trocar(p.map((x, j) => (i === j ? 1 - x : x)))}
                  >
                    {v}
                  </button>
                ) : (
                  <span
                    role="img"
                    aria-label={
                      nome +
                      ' • Casa ' +
                      (i + 1) +
                      (k === 2 && n <= i
                        ? ' ainda não recebida'
                        : (k === 0 ? modelo[i] : v)
                          ? ' pintada'
                          : ' vazia')
                    }
                    key={'pixel' + String(i)}
                    data-cor={
                      k === 2 && n <= i
                        ? 'Pendente'
                        : (k === 0 ? modelo[i] : v) === 1
                          ? 'Mata'
                          : 'Branco'
                    }
                  />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <p role="status">
        Código · {p.slice(0, 3).join('')} {p.slice(3).join('')}
      </p>
    </>
  ) : (
    <>
      <div className="mt-fita">
        {cores.map((v, i) => (
          <span key={v}>
            <i data-cor={v} />
            {i.toString(2).padStart(2, '0')} {v}
          </span>
        ))}
      </div>
      <div className="mt-fita">
        {['01', '10', '00', '11'].map((v, i) => (
          <span key={v} data-vez={i + 1 === n}>
            {v}
            <i data-cor={legenda(q, i)} />
            {legenda(q, i)}
          </span>
        ))}
      </div>
    </>
  )
}
function Som({ p, trocar, trava, n, erro, config, fim }: Painel) {
  const icones = [Monitor, Mic, Cog, Save, Volume2]
  return (
    <>
      <div className="mt-som">
        {p.map((v, i) => {
          const I = icones[v]
          return (
            <button
              type="button"
              key={config.grupos[i]!.nome}
              disabled={trava || v === -1}
              aria-pressed={v !== -1}
              data-falha={erro === i}
              data-vez={n === i + 1}
              onClick={() => trocar(p.map((x, j) => (j === i ? -1 : x)))}
            >
              <b>{config.grupos[i]!.nome}</b>
              {I ? <I /> : '+'}
              <small>{config.grupos[i]!.opcoes[v]}</small>
            </button>
          )
        })}
      </div>
      {!fim && (
        <div className="mt-fita">
          {config.grupos[0]!.opcoes.map((v, i) => {
            const I = icones[i]!
            return (
              <button
                type="button"
                key={v}
                data-peca={i}
                disabled={trava || p.includes(i) || (!p.includes(-1) && erro < 0)}
                onClick={() =>
                  trocar(p.map((x, j) => (j === (p.includes(-1) ? p.indexOf(-1) : erro) ? i : x)))
                }
              >
                <I />
                {v}
              </button>
            )
          })}
        </div>
      )}
    </>
  )
}
const fundos = ['#c5eaff', '#ffe5b2', '#b6f4da']
function Cartaz(q: Painel) {
  const ref = useRef<SVGSVGElement>(null)
  const { p } = q
  const Icon = [Bird, Leaf, Sun][p[0]!]
  function baixar() {
    if (!ref.current) return
    const clone = ref.current.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', '900')
    clone.setAttribute('height', '390')
    const url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'convite-estacao-da-mata.svg'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 3000)
  }
  return (
    <>
      <svg
        ref={ref}
        className="mt-cartaz"
        viewBox="0 0 450 195"
        role="img"
        aria-label={'Convite • ' + legenda(q, 0) + ' • ' + legenda(q, 1) + ' • ' + legenda(q, 2)}
        fontFamily="Arial, sans-serif"
        textAnchor="middle"
        fill="#173458"
      >
        <rect width="450" height="195" rx="20" fill={fundos[p[2]!] ?? '#eef3fa'} />
        <path d="M0 152Q110 120 245 175Q340 112 450 140V195H0Z" fill="#539780" />
        <path d="M0 168Q185 135 305 170Q382 155 450 178V195H0Z" fill="#23535a" />
        <text x="225" y="26" fontWeight="bold" letterSpacing="3" fontSize="14">
          ESTAÇÃO DA MATA
        </text>
        {Icon && (
          <Icon
            x={192}
            y={36}
            width={66}
            height={66}
            color="#163d5f"
            fill="#ffda77"
            strokeWidth={1.5}
          />
        )}
        <text x="225" y="135" fontWeight="bold" fontSize="26">
          {legenda(q, 1)}
        </text>
      </svg>
      {q.fim && (
        <button className="mt-download" type="button" onClick={baixar}>
          <Download />
          Baixar cartaz
        </button>
      )}
    </>
  )
}
function Telas(q: Painel) {
  const [tela, ir] = useState(0)
  const indice = q.fim ? tela : q.n ? Math.min(1, q.n - 1) : q.p[1] === -1 ? 0 : 1
  return (
    <div className="mt-slide">
      <span>Tela {indice + 1} de 2</span>
      {q.p[indice] === -1 ? (
        <FileText />
      ) : indice === 0 ? (
        q.p[0] === 0 ? (
          <Bird />
        ) : (
          <Mountain />
        )
      ) : q.p[1] === 0 ? (
        <Volume2 />
      ) : (
        <Trees />
      )}
      <strong>{legenda(q, indice)}</strong>
      {q.fim && (
        <button className="mt-download" type="button" onClick={() => ir(1 - tela)}>
          {tela ? 'Rever começo' : 'Próxima tela'}
          <ArrowRight />
        </button>
      )}
    </div>
  )
}

export function PainelMata(q: Painel) {
  const { config: c, p, n } = q
  const a = legenda(q, 0),
    b = legenda(q, 1),
    d = legenda(q, 2)
  switch (c.cena) {
    case 'grade':
      return <Grade {...q} />
    case 'lista':
      return <Lista {...q} />
    case 'rede':
      return <Rede {...q} />
    case 'ficha':
      return (
        <div className="mt-fita">
          {['N1 · Nascente • B3', 'A2 · Abrigo • C1'].map((v, i) => (
            <span key={v} data-vez={p[0] === i}>
              {i ? <House /> : <Droplets />}
              {v} · {p[0] === i ? b : 'Aberto'}
            </span>
          ))}
        </div>
      )
    case 'viveiro':
    case 'limite':
      return <Mudas {...q} />
    case 'e':
    case 'ou':
      return (
        <div className="mt-sinais" role="status">
          {c.grupos.map((g, i) => {
            const ativo = p[i] === 1
            const Icone =
              c.cena === 'e' ? (ativo ? DoorOpen : DoorClosed) : ativo ? BellRing : BellOff
            return (
              <div key={g.nome} data-vez={n === i + 1} data-falha={q.erro === i}>
                <small>{g.nome}</small>
                {n > i ? (
                  <strong>
                    <Icone aria-hidden />
                    {legenda(q, i)}
                  </strong>
                ) : (
                  <strong>{p[i] === -1 ? '?' : legenda(q, i) + '?'}</strong>
                )}
              </div>
            )
          })}
        </div>
      )
    case 'filtro':
      return (
        <div className="mt-fita">
          {c.grupos.map((g, i) => (
            <span key={g.nome} data-vez={n === i + 1}>
              {i + 1} · {n > i ? legenda(q, i) : '?'}
            </span>
          ))}
          {c.cena === 'filtro' && n >= 4 && <span>Total · {p.filter((x) => x === 1).length}</span>}
        </div>
      )
    case 'rega':
    case 'reparo':
      return (
        <div className="mt-fita">
          {(c.cena === 'rega' ? [0, 1, 0] : [1, 0, 0]).map((umido, i) => {
            const visitado = i < n && (p[2] === 1 || i < 2)
            const molhou = visitado && p[umido] === 0
            return (
              <span className="mt-vaso" key={'vaso' + String(i)} data-vez={visitado && i + 1 === n}>
                {i + 1} · {umido ? 'Úmido' : 'Seco'}
                <Sprout />
                {visitado ? (
                  molhou ? (
                    <>
                      <Droplets />
                      {umido ? 'Água demais' : 'Regado'}
                    </>
                  ) : umido ? (
                    'Sem rega'
                  ) : (
                    'Ficou seco'
                  )
                ) : (
                  'Sem visita'
                )}
              </span>
            )
          })}
        </div>
      )
    case 'bits':
    case 'cores':
      return <Pixels {...q} />
    case 'som':
      return <Som {...q} />
    case 'sistema':
      return (
        <div className="mt-fita">
          <span>
            <Radio />
            Gravador
          </span>
          <ArrowRight />
          <span>
            <Cog />
            {a}
          </span>
          <ArrowRight />
          <span>
            {p[1] === 2 ? <Volume2 /> : p[1] === 0 ? <Headphones /> : <Monitor />}
            {b}
          </span>
        </div>
      )
    case 'local':
      return (
        <div className="mt-fita">
          <span>
            <Tablet />
            Tablet · {p[0] === 1 ? 'hoje' : 'ontem'}
          </span>
          <span>
            <Server />
            {n ? <CloudOff /> : <Cloud />}Servidor · hoje
          </span>
          {n > 0 && (
            <span>{p[1] === 1 ? 'Sem conexão' : p[0] === 1 ? 'Mapa de hoje' : 'Mapa antigo'}</span>
          )}
        </div>
      )
    case 'versao':
      return (
        <div className="mt-fita">
          <span>
            <Folder />
            {p[0] === 0
              ? 'Texto unido à figura'
              : p[0] === 1
                ? 'Título e figura separados'
                : 'Escolha o arquivo'}
          </span>
          {p[1] !== -1 && (
            <span>
              <Image />
              {b}
            </span>
          )}
        </div>
      )
    case 'cartaz':
      return <Cartaz {...q} />
    case 'telas':
      return <Telas {...q} />
    case 'fontes':
      return (
        <div className="mt-fontes">
          <span data-vez={p[0] === 0}>
            Blog • Dia 4<br />
            “Visite a ponte aberta!”
          </span>
          <span data-vez={p[0] === 1}>
            Equipe • Dia 12
            <br />
            Inspeção às 8 h. Ponte fechada.
          </span>
          <span data-vez={p[0] === 2 || p[1] === 0}>
            Repostagem • Dia 12
            <br />
            Cópia do aviso da equipe.
          </span>
          <span data-vez={p[1] === 1}>
            Guardas • Dia 12
            <br />
            Vistoria às 9 h. Ponte fechada.
          </span>
        </div>
      )
    case 'palpite':
      return (
        <div className="mt-fita">
          {['Azul', 'Verde', 'Azul'].map((v, i) => (
            <span key={'ave' + String(i)} data-vez={p[0] === i}>
              <Bird fill={i === 1 ? '#58bb77' : '#57aff0'} />
              {i + 1} · {v}
            </span>
          ))}
        </div>
      )
    case 'dados':
      return (
        <div className="mt-fita">
          <span>
            <FileText />
            {a}
          </span>
          <span>
            <ShieldCheck />
            {b}
          </span>
          <span>
            <Eye />
            {d}
          </span>
        </div>
      )
    case 'credito':
      return (
        <div className="mt-fontes">
          <span>Folhas · Uso autorizado com crédito à turma</span>
          <span>Música · Uso autorizado com crédito a Debinha</span>
          <span>Áudio · Permissão desconhecida</span>
          <span>
            {a} • {b}
          </span>
        </div>
      )
    case 'antes':
    case 'relato':
    case 'boletim':
      return (
        <div className="mt-nota">
          <strong>{a}</strong>
          {c.cena === 'relato' ? (
            <Camera aria-hidden />
          ) : c.cena === 'antes' || p[1] === 0 ? (
            <Bird aria-hidden />
          ) : (
            <FileText aria-hidden />
          )}
          {b}
          <small>{d}</small>
        </div>
      )
    case 'campo':
    case 'equipe':
      return (
        <div className="mt-fita">
          {c.cena === 'campo' ? <CloudOff /> : <Cloud />}
          <span>{a}</span>
          <ArrowRight />
          <span>{b}</span>
        </div>
      )
  }
}
