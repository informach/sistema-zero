import { FAMILY_PACKAGE_BOARD_TEXT } from '@sistemazero/core/family-commerce'
import type { Read } from '@/lib/home-data'
import { formatAccessEnd } from '@/lib/study-access-view'

/**
 * Os estados da Mesa da família (lote 7, prancha `Estados`), puros: as frases e as regras que os
 * componentes de `components/familia/estados/` usam. A regra que manda: falha de leitura nunca
 * vira zero nem "sem limite".
 */

/** Quanto tempo o "Salvo, com Desfazer" fica na tela (a prancha: 8 segundos). */
export const SALVO_DURACAO_MS = 8_000

/**
 * A frase da parte que falhou: "Não deu para ler o tempo de uso agora." com a parte; sem ela, o
 * rótulo curto de sempre ("Não deu para ler agora", sem ponto, como a etiqueta dos lotes 2 a 6).
 */
export function fraseDaFalha(parte?: string | null): string {
  const nome = parte?.trim()
  return nome ? `Não deu para ler ${nome} agora.` : 'Não deu para ler agora'
}

/**
 * Como uma leitura aparece: `falhou` (a parte avisa no lugar dela), `vazio` (a leitura deu certo e
 * não há nada: o vazio com caminho) ou `ok`. Uma leitura falhada NUNCA cai em `vazio`.
 */
export type EstadoDaLeitura<T> = { tipo: 'falhou' } | { tipo: 'vazio' } | { tipo: 'ok'; valor: T }

export function estadoDaLeitura<T>(
  leitura: Read<T>,
  vazio: (valor: T) => boolean = (valor) => Array.isArray(valor) && valor.length === 0,
): EstadoDaLeitura<T> {
  if (leitura.state !== 'ok') return { tipo: 'falhou' }
  return vazio(leitura.value) ? { tipo: 'vazio' } : { tipo: 'ok', valor: leitura.value }
}

/**
 * O limite diário lido (prancha Estados, padrão 3): `falhou` não é "sem limite". `null` lido é a
 * escolha de não ter limite; a falha mostra "Não deu para ler" com "Tentar de novo".
 */
export type LimiteDoDia =
  | { tipo: 'falhou' }
  | { tipo: 'sem-limite' }
  | { tipo: 'limite'; minutos: number }

export function limiteDoDia(leitura: Read<{ dailyLimitMinutes: number | null }>): LimiteDoDia {
  if (leitura.state !== 'ok') return { tipo: 'falhou' }
  const { dailyLimitMinutes } = leitura.value
  return dailyLimitMinutes === null
    ? { tipo: 'sem-limite' }
    : { tipo: 'limite', minutos: dailyLimitMinutes }
}

/**
 * Um número lido, ou `null` quando a leitura falhou. Quem mostra o número decide o que dizer no
 * `null` (a falha); nunca `0` no lugar.
 */
export function numeroLido(leitura: Read<number>): number | null {
  return leitura.state === 'ok' ? leitura.value : null
}

/**
 * O texto do recurso fechado (padrão 4), com o preço real do Core: "Todos os cursos, as
 * bibliotecas, a Comunidade e as quatro ferramentas, para 2 adultos e 2 crianças. R$ 297 por mês.
 * Cancela quando quiser, pela Conta."
 */
export function textoDoPacote(): string {
  const mensal = FAMILY_PACKAGE_BOARD_TEXT.planos.find((plano) => plano.plano === 'mensal')
  const preco = mensal ? ` ${mensal.preco} ${mensal.periodo}.` : ''
  return `Todos os cursos, as bibliotecas, a Comunidade e as quatro ferramentas, para ${FAMILY_PACKAGE_BOARD_TEXT.capacidade}.${preco} Cancela quando quiser, pela Conta.`
}

/**
 * O "Acesso preparado" do aparelho (padrão 6): "O tablet da sala já pode abrir o Kids de Theo até
 * 15 de mar. de 2027. Se perder este aparelho, encerre o acesso em Limites e aparelhos." O nome do
 * aparelho é o que a família deu (com maiúscula), por isso a segunda menção é "este aparelho". O prazo
 * contínuo não tem fim; sem a data, a frase não inventa uma.
 */
export function fraseDoAcessoPreparado({
  aparelho,
  nome,
  ate,
  continuo = false,
}: {
  aparelho: string
  nome: string
  ate?: string | null
  continuo?: boolean
}): string {
  const quando = continuo ? ', sem data para acabar' : ate ? ` até ${formatAccessEnd(ate)}` : ''
  return `${aparelho} já pode abrir o Kids de ${nome}${quando}. Se perder este aparelho, encerre o acesso em Limites e aparelhos.`
}

/** O primeiro nome, para a faixa da equipe ("Mariana"); sem nome, `null`. */
export function primeiroNome(nome: string | null | undefined): string | null {
  const primeiro = nome?.trim().split(/\s+/)[0]
  return primeiro ? primeiro : null
}

/**
 * As frases da faixa da equipe (padrão 7), para QUEM ESTÁ OLHANDO (a pessoa da equipe que entrou
 * na conta; a família não vê esta tela). Sem nome, "desta pessoa".
 */
export function frasesDaFaixaDaEquipe(nome: string | null | undefined): {
  olhar: { forte: string; resto: string }
  mudar: { forte: string; resto: string }
} {
  const primeiro = primeiroNome(nome)
  const area = primeiro ? `a área de ${primeiro}` : 'a área desta pessoa'
  const quem = primeiro ?? 'esta pessoa'
  return {
    olhar: { forte: `Você está vendo ${area} só para olhar.`, resto: `Nada muda sem ${quem}.` },
    mudar: { forte: 'Você pode fazer mudanças agora', resto: `, como ${quem} autorizou.` },
  }
}

/**
 * "até 15:42": o fim da sessão da equipe, no horário de São Paulo. Só com a data válida (hoje o
 * `act` da sessão não traz o fim, e a faixa fica sem o horário).
 */
export function ateQuando(fim: string | null | undefined): string | null {
  if (!fim) return null
  const data = new Date(fim)
  if (Number.isNaN(data.getTime())) return null
  const hora = data.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'America/Sao_Paulo',
  })
  return `até ${hora}`
}
