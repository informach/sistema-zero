import { isSceneAudioUrl } from './audio-url'

/** Setas, triângulos, marcas e emoji: a voz leria "triângulo preto apontando para a direita". */
const SIMBOLOS = /[←-⇿─-➿⬀-⯿\u{1F300}-\u{1FAFF}]/gu

/** Uma mudança aqui invalida propositalmente o cache dos MP3s pré-gerados. */
export const ZAPPY_PRONUNCIATION_PROFILE_VERSION = 'pt-BR-1'

/**
 * Tetos do dicionário. A chave inclui a versão do perfil, portanto acompanha o teto de uma fala
 * possível, e não o tamanho pequeno dos exemplos atuais.
 *
 * As entradas eram 12, o tamanho exato das maiores experiências do Cadê e da Chave do Farol. As da
 * Ilha do Farol falam 19 frases (24/11/2026): com 12, o botão de voz e a publicação de cursos
 * gravavam um dicionário que a validação recusava ("Configure a atividade e sua verificação").
 * 32 cobre essas cenas com folga; o quiz tem o próprio teto (`QUIZ_VOZ_LIMITS`).
 */
export const VOZ_LIMITS = { entradas: 32, chave: 6000 } as const

const PAUSE_TAG = /<break time="(0\.\d+|[12](?:\.\d+)?|3(?:\.0+)?)s"\s*\/>/g
const QUALQUER_TAG = /<[^>]*>/g

/**
 * O texto como ele é FALADO: sem os símbolos da tela e com o espaço colapsado.
 *
 * ⚠️ É o que vai para o ElevenLabs e o que vira chave. A limpeza morava só no hook do navegador;
 * com o áudio gravado ela precisa valer para os dois, senão o gerador grava "seta para a direita
 * ligue a borda" e o player procura "Ligue a borda" — e nunca acha.
 */
export function textoFalado(texto: string): string {
  return texto.replace(SIMBOLOS, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * Roteiro que pode ir ao ElevenLabs. Não é HTML: só a pausa curta e fechada é aceita, para que a
 * autoria tenha cadência sem ganhar uma superfície livre de SSML.
 */
export function isZappySpeechText(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim() || value.length > VOZ_LIMITS.chave) return false
  const tags = value.match(QUALQUER_TAG) ?? []
  if (tags.some((tag) => !/^<break time="(?:0\.\d+|[12](?:\.\d+)?|3(?:\.0+)?)s"\s*\/>$/.test(tag)))
    return false
  return Boolean(textoFalado(value.replace(QUALQUER_TAG, ' ')))
}

/** Deixa a mesma pausa com a mesma forma para a key e para o cache do R2. */
export function normalizarRoteiroDoZappy(texto: string): string {
  return textoFalado(
    texto.replace(PAUSE_TAG, (_tag, segundos: string) => `<break time="${Number(segundos)}s" />`),
  )
}

/**
 * Perfil global, pequeno e auditável. Só entram aqui correções invariáveis; palavra estrangeira
 * depende do contexto e deve ser ajustada pela própria fala no Admin, depois de ouvida.
 */
export function aplicarPerfilDePronunciaDoZappy(texto: string): string {
  return textoFalado(texto)
    .replace(/(^|[^\p{L}\p{N}])X(?=$|[^\p{L}\p{N}])/gu, '$1xis')
    .replace(/(^|[^\p{L}\p{N}])Y(?=$|[^\p{L}\p{N}])/gu, '$1ípsilon')
}

/** A exceção fica presa ao texto que a criança vê; texto alterado não reaproveita fala velha. */
export interface ZappySpeechOverride {
  sourceText: string
  speechText: string
}

export function isZappySpeechOverride(value: unknown): value is ZappySpeechOverride {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const ajuste = value as Record<string, unknown>
  return (
    typeof ajuste.sourceText === 'string' &&
    ajuste.sourceText === textoFalado(ajuste.sourceText) &&
    isZappySpeechText(ajuste.speechText) &&
    ajuste.speechText === normalizarRoteiroDoZappy(ajuste.speechText)
  )
}

/** O roteiro efetivo preserva a tela como fonte da verdade e só usa ajuste ainda correspondente. */
export function roteiroDoZappy(textoVisivel: string, ajuste?: ZappySpeechOverride): string {
  const origem = textoFalado(textoVisivel)
  if (ajuste && isZappySpeechOverride(ajuste) && ajuste.sourceText === origem)
    return ajuste.speechText
  return aplicarPerfilDePronunciaDoZappy(origem)
}

const VOZ_KEY_PREFIX = `zappy:${ZAPPY_PRONUNCIATION_PROFILE_VERSION}:`

/** A chave que viaja no bloco: versão do perfil mais o roteiro que o Zappy realmente vai falar. */
export function chaveDeVoz(roteiro: string): string {
  return `${VOZ_KEY_PREFIX}${normalizarRoteiroDoZappy(roteiro)}`
}

function isChaveDeVoz(value: string): boolean {
  if (!value.startsWith(VOZ_KEY_PREFIX)) return false
  const roteiro = value.slice(VOZ_KEY_PREFIX.length)
  return isZappySpeechText(roteiro) && value === chaveDeVoz(roteiro)
}

/** `chave do roteiro efetivo → URL do MP3`. Mora na atividade da cena e viaja até o navegador. */
export type SceneVozes = Readonly<Record<string, string>>

/**
 * Tetos do dicionário. Uma cena fala quatro coisas (instrução, contexto do palpite, pergunta do
 * palpite com as opções e checkpoint): 12 entradas é folga larga. Os limites existem porque
 * isto chega do manifesto e do admin, e um `Record` sem teto é payload livre no bloco da aula.
 *
 * ⚠⚠ A CHAVE acompanha o que a AUTORIA aceita, e não o que é sensato gravar: o DTO do members
 * deixa o professor escrever uma pergunta de 5000 caracteres, e a fala dela soma o rótulo e todas
 * as opções. Um teto mais apertado aqui reprovaria o BLOCO INTEIRO na publicação (o guard da
 * atividade devolve falso e a mensagem que sobra é "Configure a atividade e sua verificação"),
 * castigando quem escreveu uma pergunta longa e legal por causa do dicionário de voz. Quem decide
 * o que vale a pena GERAR é o admin, com um teto próprio e um recado que nomeia a fala.
 */
export function isSceneVozes(value: unknown): value is SceneVozes {
  return isVozesDoZappy(value, VOZ_LIMITS.entradas)
}

/** A régua do dicionário, com o teto de entradas de quem o usa (a cena ou o quiz). */
export function isVozesDoZappy(value: unknown, maxEntradas: number): value is SceneVozes {
  if (value === undefined) return true
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const entradas = Object.entries(value as Record<string, unknown>)
  if (entradas.length > maxEntradas) return false
  for (const [chave, url] of entradas) {
    if (!chave || chave.length > VOZ_LIMITS.chave) return false
    if (!isChaveDeVoz(chave)) return false
    if (typeof url !== 'string' || !isSceneAudioUrl(url)) return false
  }
  return true
}

/**
 * A fila de áudio de uma fala: a URL de cada trecho, ou `null` quando falta alguma.
 *
 * ⚠️⚠️ TUDO OU NADA, e é a regra que evita o pior resultado: uma leitura em que o Zappy diz a
 * instrução e a voz robótica do sistema emenda a pergunta. Faltando o áudio de um trecho (a pista
 * que o motor monta na hora, por exemplo), a fala INTEIRA sai na voz do navegador, como antes.
 */
export function filaDeVoz(
  roteiros: readonly string[],
  vozes: SceneVozes | undefined,
): readonly string[] | null {
  if (!vozes) return null
  const fila: string[] = []
  for (const roteiro of roteiros) {
    const chave = chaveDeVoz(roteiro)
    if (!normalizarRoteiroDoZappy(roteiro)) continue
    const url = vozes[chave]
    if (!url) return null
    fila.push(url)
  }
  return fila.length ? fila : null
}

/**
 * Mantém somente os MP3s que ainda correspondem aos roteiros atuais e acrescenta os recém-gerados.
 *
 * Uma correção de pronúncia troca a chave da voz, sem trocar o texto que a criança lê. A entrada
 * antiga não pode permanecer no bloco, e a prévia aprovada já deve poder seguir para publicação.
 */
export function reconciliarVozesDoZappy(
  roteiros: readonly string[],
  ...fontes: readonly (SceneVozes | undefined)[]
): SceneVozes | undefined {
  const candidatas = Object.assign({}, ...fontes)
  const vozes: Record<string, string> = {}
  for (const roteiro of roteiros) {
    const chave = chaveDeVoz(roteiro)
    const url = candidatas[chave]
    if (url) vozes[chave] = url
  }
  return Object.keys(vozes).length ? vozes : undefined
}
