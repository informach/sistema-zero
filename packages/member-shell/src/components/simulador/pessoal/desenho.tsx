import { Comando } from '@sistemazero/ui/kids/computador'
import { Copy, Download, Grid, PaintBucket, RotateCw, Trash2, Type } from 'lucide-react'
import { type PointerEvent, type Ref, useRef, useState } from 'react'
import { Campo, CampoDeLista } from '../../kids'
import { criar, type Dados, type Ferramenta, type Marca } from './modelo'
import { png } from './saida'

function contraste(cor: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(cor.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 1.05 / (0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05)
}
const cores = ['#315dcc', '#008558', '#ea4b53', '#ffc536', '#9b52bc', '#202b43', '#ffffff']
function Traco({ m }: { m: Marca }) {
  const [x = 0, y = 0, a = x, b = y] = m.pontos
  const r = m.espessura
  const fill = m.preencher ? m.cor : 'none'
  const dx = Math.min(x, a),
    dy = Math.min(y, b)
  return (
    <g
      stroke={m.cor}
      strokeWidth={r}
      fill={fill}
      strokeLinecap="round"
      strokeLinejoin="round"
      transform={`rotate(${m.angulo ?? 0} ${(x + a) / 2} ${(y + b) / 2})`}
    >
      {m.tipo === 'Retângulo' ? (
        <rect x={dx} y={dy} width={Math.abs(x - a)} height={Math.abs(y - b)} />
      ) : m.tipo === 'Círculo' ? (
        <ellipse
          cx={(x + a) / 2}
          cy={(y + b) / 2}
          rx={Math.abs(x - a) / 2}
          ry={Math.abs(y - b) / 2}
        />
      ) : m.tipo === 'Estrela' || m.tipo === 'Texto' ? (
        <text
          x={x}
          y={y}
          fill={m.cor}
          fontSize={r * 3 + 16}
          fontFamily={m.fonte ?? 'sans-serif'}
          stroke="none"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {m.tipo === 'Estrela' ? '★' : m.texto}
        </text>
      ) : m.tipo === 'Seta' ? (
        <g>
          <line x1={x} y1={y} x2={a} y2={b} />
          <path
            transform={`translate(${a},${b}) rotate(${(Math.atan2(b - y, a - x) * 180) / Math.PI})`}
            d="M-16 -10 L0 0 L-16 10"
          />
        </g>
      ) : m.pontos.length <= 2 ? (
        <circle cx={x} cy={y} r={r / 2} fill={m.cor} />
      ) : (
        <polyline fill="none" points={m.pontos.join(' ')} />
      )}
    </g>
  )
}
export function Arte({
  dados: d,
  ref,
  ativa,
  selecionar,
  marcar,
  grade,
}: {
  dados: Dados
  ref?: Ref<SVGSVGElement>
  ativa?: boolean
  selecionar?: (i: number) => void
  marcar?: (e: PointerEvent<SVGSVGElement>) => void
  grade?: boolean
}) {
  const w = d.largura ?? 640,
    h = d.altura ?? 400
  const marcas = d.marcas ?? []
  return (
    <svg
      ref={ref}
      className="kz-pc-arte"
      data-ativa={ativa || undefined}
      data-grade={grade || undefined}
      role="img"
      aria-label="Desenho"
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      onPointerDown={marcar}
      onPointerMove={marcar}
      onPointerUp={marcar}
      onPointerCancel={marcar}
    >
      {!d.transparente && <rect width={w} height={h} fill="white" />}
      {grade &&
        Array.from({ length: Math.ceil(Math.max(w, h) / 32) }, (_, i) => (
          <path
            key={'grade' + String(i)}
            d={`M0 ${32 * i}h${w} M${32 * i} 0v${h}`}
            stroke="#d8deec"
          />
        ))}
      {[0, 1, 2].map((c) => (
        <g key={c}>
          {marcas.map((m, i) =>
            m.camada === c ? (
              <g
                key={'traço' + String(i)}
                onPointerDown={
                  selecionar
                    ? (e) => {
                        e.stopPropagation()
                        selecionar(i)
                      }
                    : undefined
                }
              >
                <Traco m={m} />
              </g>
            ) : null,
          )}
        </g>
      ))}
    </svg>
  )
}
export function Desenho({ n, arquivo: f, mudar, arquivos, abrir, avisar }: Ferramenta) {
  const d = f.dados,
    w = d.largura ?? 640,
    h = d.altura ?? 400,
    marcas = d.marcas ?? []
  const [tipo, modo] = useState('Pincel'),
    [cor, tingir] = useState(cores[0]!),
    [r, medida] = useState(n ? 8 : 22),
    [grade, quadricular] = useState(false),
    [preencher, encher] = useState(false),
    [camada, subir] = useState(0)
  const [texto, escrever] = useState('Olá'),
    [fonte, estilo] = useState('sans-serif'),
    [selecionado, selecionar] = useState(-1),
    [previa, ver] = useState<Marca>()
  const gestos = useRef<Marca | undefined>(undefined),
    imagem = useRef<SVGSVGElement>(null)

  const ferramentas = [
    'Pincel',
    'Estrela',
    'Borracha',
    ...(n ? ['Retângulo', 'Círculo'] : []),
    ...(n >= 2 ? ['Selecionar'] : []),
    ...(n >= 4 ? ['Seta', 'Texto'] : []),
    ...(n >= 5 ? ['Recortar'] : []),
  ]
  const alvo = marcas[selecionado]
  function novo(m: Marca) {
    mudar({ marcas: [...marcas, m] })
    selecionar(marcas.length)
  }
  function deslocar(m: Marca, x: number, y: number) {
    return { ...m, pontos: m.pontos.map((v, i) => v + (i % 2 ? y : x)) }
  }
  function remover(i: number) {
    if (!marcas[i]) return

    mudar({ marcas: marcas.filter((_, j) => i !== j) })
    selecionar(-1)
  }
  function tratar(e: PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget
    if (tipo === 'Selecionar' || tipo === 'Borracha') return
    if (e.type === 'pointercancel') {
      gestos.current = undefined
      ver(undefined)
      return
    }
    const rect = svg.getBoundingClientRect()
    const x = Math.round(Math.max(0, Math.min(w, ((e.clientX - rect.left) * w) / rect.width)))
    const y = Math.round(Math.max(0, Math.min(h, ((e.clientY - rect.top) * h) / rect.height)))
    if (e.type === 'pointerdown') {
      svg.setPointerCapture(e.pointerId)
      gestos.current = {
        tipo: tipo === 'Recortar' ? 'Retângulo' : tipo,
        pontos: [x, y],
        espessura: r,
        camada,
        cor,
        texto,
        fonte,
        preencher: tipo !== 'Recortar' && preencher,
      }
    }
    const m = gestos.current
    if (!m || !svg.hasPointerCapture(e.pointerId)) return
    const pontos = tipo === 'Pincel' ? [...m.pontos, x, y] : [...m.pontos.slice(0, 2), x, y]
    const t = { ...m, pontos }
    if (e.type === 'pointerup') {
      if (tipo === 'Recortar') {
        const dx = pontos[0]!,
          dy = pontos[1]!
        if (Math.abs(x - dx) >= 32 && Math.abs(y - dy) >= 32)
          mudar({
            largura: Math.abs(x - dx),
            altura: Math.abs(y - dy),
            marcas: marcas.map((m) => deslocar(m, -Math.min(dx, x), -Math.min(dy, y))),
          })
      } else novo(t)
      gestos.current = undefined
      ver(undefined)
    } else {
      gestos.current = t
      ver(t)
    }
  }
  async function exportar() {
    if (!imagem.current) return
    try {
      const a = document.createElement('a')
      a.href = await png(imagem.current, w, h)
      a.download = f.nome + '.png'
      a.click()
    } catch {
      avisar('Não foi possível gerar o PNG. O desenho continua editável.')
    }
  }
  function alinhar(vertical: boolean) {
    if (!alvo) return
    const eixo = alvo.pontos.filter((_, i) => i % 2 === Number(vertical))
    const delta = ((vertical ? h : w) - Math.min(...eixo) - Math.max(...eixo)) / 2
    mudar({
      marcas: marcas.map((m) =>
        m === alvo ? deslocar(m, vertical ? 0 : delta, vertical ? delta : 0) : m,
      ),
    })
  }
  const [pequeno, celular] = useState(false)
  return (
    <>
      <div className="kz-pc-linha kz-pc-pincel">
        <CampoDeLista rotulo="Ferramenta" value={tipo} onChange={(e) => modo(e.target.value)}>
          {ferramentas.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </CampoDeLista>
        <Campo
          rotulo="Tamanho"
          type="range"
          min={2}
          max={40}
          value={r}
          onChange={(e) => medida(+e.target.value)}
        />
        {n >= 4 && (
          <CampoDeLista rotulo="Camada" value={camada} onChange={(e) => subir(+e.target.value)}>
            {['Fundo', 'Meio', 'Frente'].map((t, i) => (
              <option value={i} key={t}>
                {t}
              </option>
            ))}
          </CampoDeLista>
        )}
        {tipo === 'Texto' && (
          <>
            <Campo rotulo="Escrever" value={texto} onChange={(e) => escrever(e.target.value)} />
            <CampoDeLista rotulo="Fonte" value={fonte} onChange={(e) => estilo(e.target.value)}>
              {['sans-serif', 'serif', 'monospace'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </CampoDeLista>
          </>
        )}
      </div>
      <div className="kz-pc-folha" data-pequeno={pequeno || undefined}>
        <Arte
          dados={previa ? { ...d, marcas: [...marcas, previa] } : d}
          grade={grade}
          ativa
          marcar={tratar}
          selecionar={
            tipo === 'Borracha' ? remover : tipo === 'Selecionar' ? selecionar : undefined
          }
        />
        <div hidden>
          <Arte dados={d} ref={imagem} />
        </div>
      </div>
      <div className="kz-pc-linha kz-pc-paleta">
        {cores.map((v, i) => (
          <span key={v} className="kz-pc-cor" style={{ color: v }}>
            <Comando ligado={v === cor} soFigura icone={PaintBucket} onClick={() => tingir(v)}>
              {['Azul', 'Verde', 'Vermelho', 'Amarelo', 'Roxo', 'Preto', 'Branco'][i]!}
            </Comando>
          </span>
        ))}
        {n > 0 && (
          <Campo
            type="color"
            rotulo="Mais cores"
            value={cor}
            onChange={(e) => tingir(e.target.value)}
          />
        )}
        {n > 0 && (
          <Comando icone={PaintBucket} ligado={preencher} onClick={() => encher(!preencher)}>
            Preencher formas
          </Comando>
        )}
        {n >= 3 && (
          <Comando icone={Grid} ligado={grade} onClick={() => quadricular(!grade)}>
            Grade
          </Comando>
        )}
      </div>
      {n >= 5 && (
        <small>
          O contraste da cor sobre fundo branco é de {contraste(cor).toFixed(1)} para 1.{' '}
          {contraste(cor) < 4.5
            ? 'Para textos pequenos, escolha uma cor mais escura.'
            : 'Boa leitura para textos pequenos.'}
        </small>
      )}
      <p className="kz-apoio">
        {tipo === 'Borracha'
          ? 'Toque em um traço para apagar.'
          : tipo === 'Selecionar'
            ? 'Toque no traço que quer alterar.'
            : tipo === 'Pincel'
              ? 'Deslize o dedo ou o mouse na folha para pintar.'
              : tipo === 'Estrela' || tipo === 'Texto'
                ? 'Toque na folha para carimbar.'
                : 'Arraste de um canto ao outro.'}
      </p>
      <div className="kz-pc-linha">
        {alvo && tipo === 'Selecionar' && (
          <>
            {n >= 4 && (
              <>
                <Comando icone={Grid} onClick={() => alinhar(false)}>
                  Centralizar na horizontal
                </Comando>
                <Comando icone={Grid} onClick={() => alinhar(true)}>
                  Centralizar na vertical
                </Comando>
              </>
            )}
            <Comando icone={Copy} onClick={() => novo(deslocar(alvo, 18, 18))}>
              Duplicar
            </Comando>
            <Comando
              icone={PaintBucket}
              onClick={() =>
                mudar({
                  marcas: marcas.map((m) => (m === alvo ? { ...m, cor, camada, preencher } : m)),
                })
              }
            >
              Aplicar cor e camada
            </Comando>
            {n >= 3 && (
              <Comando
                icone={RotateCw}
                onClick={() =>
                  mudar({
                    marcas: marcas.map((m) =>
                      m === alvo ? { ...m, angulo: (m.angulo ?? 0) + 45 } : m,
                    ),
                  })
                }
              >
                Girar
              </Comando>
            )}
            <Comando icone={Trash2} onClick={() => remover(selecionado)}>
              Apagar traço
            </Comando>
          </>
        )}
        {n >= 5 && (
          <Comando icone={Grid} ligado={pequeno} onClick={() => celular(!pequeno)}>
            Prévia no celular
          </Comando>
        )}
        {n >= 6 && (
          <>
            <Campo
              rotulo="Largura (px)"
              type="number"
              min={32}
              max={4096}
              value={w}
              onChange={(e) => mudar({ largura: Math.max(32, Math.min(4096, +e.target.value)) })}
            />
            <Campo
              rotulo="Altura (px)"
              type="number"
              min={32}
              max={4096}
              value={h}
              onChange={(e) => mudar({ altura: Math.max(32, Math.min(4096, +e.target.value)) })}
            />
            <Comando
              icone={Grid}
              ligado={d.transparente}
              onClick={() => mudar({ transparente: !d.transparente })}
            >
              Fundo transparente
            </Comando>
          </>
        )}
        {n > 0 && (
          <Comando
            icone={Type}
            disabled={!marcas.length}
            onClick={() => abrir(criar('Texto', arquivos, { imagem: f.id }))}
          >
            Usar no meu texto
          </Comando>
        )}
        <Comando icone={Download} onClick={exportar}>
          Exportar PNG
        </Comando>
      </div>
    </>
  )
}
