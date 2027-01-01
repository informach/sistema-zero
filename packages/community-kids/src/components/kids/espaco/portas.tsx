import { Grade, Porta } from '@sistemazero/member-shell/components/kids'
import { Award, Flame, Layers, Medal, SlidersHorizontal, Trophy } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

/** As seis portas do Meu espaço, do Explorador em diante, cada uma com o que há lá dentro. */
export function Portas({
  hrefDasCriacoes,
  criacoes,
  conquistas,
  certificados,
  portaDoRanking,
  recorde,
}: {
  hrefDasCriacoes: string
  /** As frases das criações e dos certificados podem chegar depois. */
  criacoes: ReactNode
  conquistas: { ganhas: number; total: number } | null
  certificados: ReactNode
  /** `null` quando a conta não tem o ranking: a porta não existe. */
  portaDoRanking: ReactNode
  /** O recorde de dias; `null` com os dias seguidos escondidos pela família. */
  recorde: number | null
}) {
  return (
    <nav aria-label="As partes do meu espaço">
      <Grade colunas={3} className="kz-portas">
        <li>
          <Porta
            como={Link}
            href={hrefDasCriacoes}
            prefetch={false}
            nome="Minhas criações"
            icone={Layers}
            cor="roxo"
            frase={criacoes}
          />
        </li>
        <li>
          <Porta
            como={Link}
            href="/perfil/conquistas"
            prefetch={false}
            nome="Minhas conquistas"
            icone={Medal}
            cor="amarelo"
            frase={
              conquistas ? `${conquistas.ganhas} de ${conquistas.total}` : 'O que você já ganhou'
            }
          />
        </li>
        <li>
          <Porta
            como={Link}
            href="/certificados"
            prefetch={false}
            nome="Meus certificados"
            icone={Award}
            cor="verde"
            frase={certificados}
          />
        </li>
        {portaDoRanking}
        {recorde === null ? null : (
          <li>
            <Porta
              como={Link}
              href="/perfil/dias"
              prefetch={false}
              nome="Dias seguidos"
              icone={Flame}
              cor="laranja"
              frase={
                recorde === 0
                  ? 'O fogo acende hoje'
                  : `Recorde: ${recorde === 1 ? '1 dia' : `${recorde} dias`}`
              }
            />
          </li>
        )}
        <li>
          <Porta
            como={Link}
            href="/perfil/do-meu-jeito"
            prefetch={false}
            nome="Do meu jeito"
            icone={SlidersHorizontal}
            cor="rosa"
            frase="Botões e cores"
          />
        </li>
      </Grade>
    </nav>
  )
}

export function PortaDoRanking({ frase }: { frase: ReactNode }) {
  return (
    <li>
      <Porta
        como={Link}
        href="/ranking"
        prefetch={false}
        nome="Ranking e liga"
        icone={Trophy}
        cor="azul"
        frase={frase}
      />
    </li>
  )
}
