import { clsx } from 'clsx'
import { Award } from 'lucide-react'
import { Desenho } from './icone'

/** O certificado do curso em tamanho pequeno, com a moldura dourada. Apagado, ele ainda não abriu. */
export function Diploma({
  titulo = 'Certificado de conclusão',
  nome,
  curso,
  numero,
  apagado = false,
}: {
  titulo?: string
  nome?: string | null
  curso?: string | null
  numero?: string | null
  apagado?: boolean
}) {
  return (
    <div className={clsx('kz-certificado-pequeno', apagado && 'kz-certificado-pequeno--apagado')}>
      <Desenho icone={Award} />
      <span className="kz-apoio">{titulo}</span>
      {nome ? <b className="kz-secao">{nome}</b> : null}
      {curso ? (
        <>
          {nome ? <span>concluiu o curso</span> : null}
          <b className="kz-nome">{curso}</b>
        </>
      ) : null}
      {numero ? <span className="kz-apoio">Nº {numero}</span> : null}
    </div>
  )
}
