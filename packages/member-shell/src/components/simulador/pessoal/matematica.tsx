import { medir, type NoFluxo, padrao, percorrer } from '@sistemazero/core/activity-games/simulador'
import { Comando } from '@sistemazero/ui/kids/computador'
import { Copy, Download, Lock, Play, StopCircle } from 'lucide-react'
import { useRef, useState } from 'react'
import { Campo, CampoDeLista } from '../../kids'
import type { Tela } from '../comum'
import { Diagrama } from '../fluxograma'
import { Geometria } from '../geometria'
import { exibir } from './contas'
import type { Ferramenta } from './modelo'
import { baixar, vetor } from './saida'

export function Matematica({ n, arquivo: f, mudar, tela }: Ferramenta & { tela: Tela }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fixo, travar] = useState(false),
    [esperado, prever] = useState(''),
    [versao, repor] = useState(0)
  const d = f.dados
  const fluxo = f.tipo === 'Fluxograma'
  const rede: NoFluxo[] = d.rede ?? [['somar', 1, 0, 0]]
  const casos = d.casos ?? []
  const pontos = d.geo?.[0] ?? padrao
  const unidade = d.unidade ?? 'm',
    escala = d.escala ?? 1
  const { ab, ac, bc, area } = medir(pontos)
  const medidas = `AB = ${exibir(ab * escala)} ${unidade}, AC = ${exibir(ac * escala)} ${unidade}, BC = ${exibir(bc * escala)} ${unidade}. Área de ABC = ${exibir(area * escala ** 2)} ${unidade}².`
  const testes = casos.map((c) =>
    percorrer(rede, c.entrada, c.lista ? c.lista.split(',').map(Number) : []),
  )
  const ignorados = rede
    .map((_, i) => i + 1)
    .filter((i) => !testes.some((t) => t.passos.some((p) => p.bloco === i)))
  function exportar() {
    const svg = ref.current?.querySelector<SVGSVGElement>('svg.kz-plano,.kz-fluxo svg')
    if (!svg) return
    const clone = vetor(svg)
    baixar(f.nome + '.svg', clone, 'image/svg+xml')
  }
  return (
    <>
      <div ref={ref} className={fluxo ? undefined : 'kz-lab'}>
        {fluxo ? (
          <Diagrama key={versao} tela={tela} projeto={{ ...d, mudar }} />
        ) : (
          <div className="kz-oficina">
            <Geometria {...tela} projeto={{ geo: d.geo, base: d.base, fixo, mudar }} />
          </div>
        )}
      </div>
      {fluxo ? (
        <div className="kz-pc-painel">
          <div className="kz-pc-linha">
            <Comando icone={StopCircle} onClick={() => repor(versao + 1)}>
              Reiniciar execução
            </Comando>
            {n >= 5 && (
              <>
                <Campo
                  rotulo="Resultado previsto"
                  value={esperado}
                  onChange={(e) => prever(e.target.value)}
                />
                <Comando
                  icone={Play}
                  disabled={!esperado.trim() || !Number.isFinite(Number(esperado))}
                  onClick={() =>
                    mudar({
                      casos: [
                        ...casos,
                        { entrada: d.entrada ?? 0, lista: d.lista ?? '4,1,3,2', esperado },
                      ],
                    })
                  }
                >
                  Guardar teste
                </Comando>
              </>
            )}
          </div>
          {casos.map((c, i) => (
            <p key={'teste' + String(i)}>
              Entrada {c.entrada} · previsão {c.esperado} ·{' '}
              {testes[i]?.erro ??
                `resultado ${testes[i]?.valor} · ${testes[i]?.valor === Number(c.esperado) ? 'confere' : 'revise'}`}
            </p>
          ))}
          {casos.length > 0 && (
            <p>
              {ignorados.length
                ? `Os testes não passaram por estes blocos · ${ignorados.join(', ')}`
                : 'Os testes passaram por todos os blocos.'}
            </p>
          )}
        </div>
      ) : (
        <div className="kz-pc-painel">
          <div className="kz-pc-linha">
            <Comando icone={Copy} onClick={() => mudar({ base: d.base ? undefined : pontos })}>
              {d.base ? 'Retirar comparação' : 'Comparar com este triângulo'}
            </Comando>
            {n >= 4 && (
              <>
                <Comando icone={Lock} ligado={fixo} onClick={() => travar(!fixo)}>
                  Fixar AB
                </Comando>
                <Campo
                  rotulo="Escala por quadrado"
                  type="number"
                  min={0.01}
                  step={0.01}
                  value={escala}
                  onChange={(e) => mudar({ escala: Math.max(0.01, +e.target.value) })}
                />
                <CampoDeLista
                  rotulo="Unidade"
                  value={unidade}
                  onChange={(e) => mudar({ unidade: e.target.value })}
                >
                  {['cm', 'm', 'km'].map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </CampoDeLista>
              </>
            )}
          </div>
          <output>{medidas}</output>
          {d.base && (
            <p>
              A área anterior de ABC era de {exibir(medir(d.base).area * escala ** 2)} {unidade}²
            </p>
          )}
          {d.geo?.[2] === 'cilindro' && (
            <p>
              Com raio AB e altura AC, o volume é de {exibir(Math.PI * ab ** 2 * ac * escala ** 3)}{' '}
              {unidade}³
            </p>
          )}
          <Campo
            rotulo="Anotações"
            value={d.texto ?? ''}
            onChange={(e) => mudar({ texto: e.target.value })}
          />
          {n >= 6 && (
            <Comando
              icone={Download}
              onClick={() => baixar(f.nome + '.txt', medidas + '\n' + (d.texto ?? ''))}
            >
              Exportar medidas
            </Comando>
          )}
        </div>
      )}
      <div className="kz-pc-linha">
        <Comando icone={Download} onClick={exportar}>
          Exportar figura SVG
        </Comando>
      </div>
    </>
  )
}
