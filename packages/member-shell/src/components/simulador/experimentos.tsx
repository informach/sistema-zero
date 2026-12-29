import { eixos } from '@sistemazero/core/activity-games/simulador'
import { Comando } from '@sistemazero/ui/kids/computador'
import { FlaskConical, Send } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Janela, type Tela } from './comum'
import { FiguraOficina } from './figuras-oficina'
import { Historico } from './historico'
import { observar } from './observacoes'

const Montagem = lazy(() => import('./montagem'))
const chave = 'sz:aurora:meta'
function metaLocal() {
  try {
    return sessionStorage.getItem(chave) === '3' ? 3 : 2
  } catch {
    return 2
  }
}
export function Oficina(tela: Tela) {
  const tipo = typeof tela.c.workshop === 'string' ? tela.c.workshop : undefined
  const [abrirPecas, prepararPecas] = useState(false)
  const v = tela.s.values
  const campos = tipo ? eixos(tipo) : []
  const [valores, mudar] = useState(
    () =>
      v.ensaio?.split(',').map(Number) ??
      campos.map(([, op], i) =>
        !i && tipo === 'mural' ? metaLocal() : Number(Object.keys(op)[0]),
      ),
  )
  const [texto, escrever] = useState(v.manual ?? '')
  if (!tipo) return null
  const pergunta = tela.c.fields[0]
  const pagina = tipo === 'mural'
  const publicar = pagina && valores[3] === 1
  const feitos = Object.keys(v)
    .filter((k) => k.startsWith('ensaio:'))
    .reverse()
    .map((k) => k.slice(7).split(',').map(Number))
  const pronto = v.ensaio === valores.join(',') && (!pagina || v.manual === texto.trim())
  const descrever = (nums: number[]) =>
    campos.map(([nome, op], i) => `${nome} · ${op[nums[i] ?? 0]}`).join(' / ')
  function testar() {
    if (
      tela.act('ensaiar', valores.join(',') + (pagina ? `|${texto}` : '')) &&
      tipo === 'corrida'
    ) {
      try {
        sessionStorage.setItem(chave, String(valores[0]))
      } catch {
        /* a aula seguinte também funciona sem armazenamento */
      }
    }
  }
  return (
    <Janela tela={tela}>
      <div className="kz-oficina">
        <fieldset disabled={tela.bloqueada}>
          <legend>{tela.c.title}</legend>
          {tela.c.montagemLivre && (
            <details
              onToggle={(e) => {
                if (e.currentTarget.open) prepararPecas(true)
              }}
            >
              <summary>Oficina de peças · explorar vistas</summary>
              <Suspense fallback="Abrindo a oficina…">
                {abrirPecas && <Montagem disabled={!!tela.bloqueada} />}
              </Suspense>
            </details>
          )}
          {pergunta && !v.palpite && (
            <label>
              Seu palpite vale só para comparar. {pergunta.label}
              <select value="" onChange={(e) => tela.act('prever', e.target.value)}>
                <option disabled value="">
                  Escolha uma hipótese
                </option>
                {[...pergunta.choices, 'Ainda vou descobrir'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          {campos.map(([nome, op], i) => (
            <label key={nome}>
              {nome}
              <select
                value={valores[i]}
                onChange={(e) =>
                  mudar(valores.map((n, j) => (i === j ? Number(e.target.value) : n)))
                }
              >
                {Object.entries(op)
                  .sort(([a], [b]) => Number(a) - Number(b))
                  .map(([x, s]) => (
                    <option key={x} value={x}>
                      {s}
                    </option>
                  ))}
              </select>
            </label>
          ))}
          {pagina && (
            <label>
              Como jogar? Use apenas dados da história.
              <textarea maxLength={140} value={texto} onChange={(e) => escrever(e.target.value)} />
            </label>
          )}
          <div>
            <Comando destaque icone={publicar ? Send : FlaskConical} onClick={testar}>
              {publicar
                ? 'Publicar na simulação'
                : pagina
                  ? 'Testar a página'
                  : tipo === 'gravador'
                    ? 'Aplicar e testar'
                    : 'Testar'}
            </Comando>
          </div>
        </fieldset>
        <article>
          <strong>{pagina ? 'Rota das estrelas' : pronto ? 'Resultado' : 'Antes de testar'}</strong>
          {pagina && <p>{texto}</p>}
          {!pronto && !v.ensaio && <p>{tela.c.goal}</p>}
          {v.palpite && <small>Minha hipótese inicial · {v.palpite}</small>}
          {pronto && <FiguraOficina tipo={tipo} valores={valores} />}
          <output aria-live="polite">
            {pronto
              ? observar(tipo, valores)
              : 'O que você espera que aconteça? Teste para conferir.'}
          </output>
          {feitos.length > 0 && (
            <details>
              <summary>Comparar testes ({feitos.length})</summary>
              {feitos.map((nums) => (
                <p key={nums.join(',')}>
                  <small>{descrever(nums)}</small>
                  <br />
                  {observar(tipo, nums)}
                </p>
              ))}
            </details>
          )}
        </article>
      </div>
      <Historico tela={tela} />
    </Janela>
  )
}
