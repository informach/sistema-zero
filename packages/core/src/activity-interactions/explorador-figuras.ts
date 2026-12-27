import { z } from 'zod'
import { EXPLORADOR_DESENHOS_ANO } from './explorador-desenhos-ano'
import { ARQUITETO_DESENHOS_CANGURU_B } from './explorador-desenhos-arquiteto-canguru-b'
import { ARQUITETO_DESENHOS_CANGURU_C } from './explorador-desenhos-arquiteto-canguru-c'
import { ARQUITETO_DESENHOS_FASE1 } from './explorador-desenhos-arquiteto-fase1'
import { ARQUITETO_DESENHOS_FASE2 } from './explorador-desenhos-arquiteto-fase2'
import { EXPLORADOR_DESENHOS_CANGURU } from './explorador-desenhos-canguru'
import { CONSTRUTOR_DESENHOS_ANO } from './explorador-desenhos-construtor-ano'
import { CONSTRUTOR_DESENHOS_CANGURU_E } from './explorador-desenhos-construtor-canguru-e'
import { CONSTRUTOR_DESENHOS_CANGURU_P } from './explorador-desenhos-construtor-canguru-p'
import { CONSTRUTOR_DESENHOS_FASE1 } from './explorador-desenhos-construtor-fase1'
import { CONSTRUTOR_DESENHOS_FASE2 } from './explorador-desenhos-construtor-fase2'
import { EXPLORADOR_DESENHOS_FASE1 } from './explorador-desenhos-fase1'
import { EXPLORADOR_DESENHOS_FASE2 } from './explorador-desenhos-fase2'
import { INVENTOR_DESENHOS_CANGURU_B } from './explorador-desenhos-inventor-canguru-b'
import { INVENTOR_DESENHOS_CANGURU_E } from './explorador-desenhos-inventor-canguru-e'
import { INVENTOR_DESENHOS_FASE1 } from './explorador-desenhos-inventor-fase1'
import { INVENTOR_DESENHOS_FASE2 } from './explorador-desenhos-inventor-fase2'
import { REALIZADOR_DESENHOS_BASE } from './explorador-desenhos-realizador-base'
import { REALIZADOR_DESENHOS_INTERMEDIARIA } from './explorador-desenhos-realizador-intermediaria'
import { VISIONARIO_DESENHOS_CANGURU_J } from './explorador-desenhos-visionario-canguru-j'
import { VISIONARIO_DESENHOS_CANGURU_S } from './explorador-desenhos-visionario-canguru-s'
import { VISIONARIO_DESENHOS_FASE1 } from './explorador-desenhos-visionario-fase1'
import { VISIONARIO_DESENHOS_FASE2 } from './explorador-desenhos-visionario-fase2'

/**
 * A figura das provas do Explorador, do Construtor, do Inventor e do Arquiteto: um desenho de uma lista fechada, feito em código pelo
 * player (como os jogos), com parâmetros pequenos. As primitivas genéricas (círculo, retângulo,
 * polígono, linha e texto) não desenham contas, setas que giram ou meias na gaveta.
 *
 * Os valores são públicos: nunca levam a resposta, só o que o enunciado já diz.
 */
export const EXPLORADOR_DESENHOS = [
  ...EXPLORADOR_DESENHOS_FASE1,
  ...EXPLORADOR_DESENHOS_FASE2,
  ...EXPLORADOR_DESENHOS_CANGURU,
  ...EXPLORADOR_DESENHOS_ANO,
  ...CONSTRUTOR_DESENHOS_FASE1,
  ...CONSTRUTOR_DESENHOS_FASE2,
  ...CONSTRUTOR_DESENHOS_CANGURU_P,
  ...CONSTRUTOR_DESENHOS_CANGURU_E,
  ...CONSTRUTOR_DESENHOS_ANO,
  ...INVENTOR_DESENHOS_FASE1,
  ...INVENTOR_DESENHOS_FASE2,
  ...INVENTOR_DESENHOS_CANGURU_E,
  ...INVENTOR_DESENHOS_CANGURU_B,
  ...ARQUITETO_DESENHOS_FASE1,
  ...ARQUITETO_DESENHOS_FASE2,
  ...ARQUITETO_DESENHOS_CANGURU_B,
  ...ARQUITETO_DESENHOS_CANGURU_C,
  ...VISIONARIO_DESENHOS_FASE1,
  ...VISIONARIO_DESENHOS_FASE2,
  ...VISIONARIO_DESENHOS_CANGURU_J,
  ...VISIONARIO_DESENHOS_CANGURU_S,
  ...REALIZADOR_DESENHOS_BASE,
  ...REALIZADOR_DESENHOS_INTERMEDIARIA,
] as readonly string[]

export type ExploradorDesenho = (typeof EXPLORADOR_DESENHOS)[number]

const valorCurto = z.union([
  z.number().int().min(-999).max(999),
  z.string().trim().min(1).max(40),
  z.boolean(),
])
const valor = z.union([
  valorCurto,
  z
    .array(z.union([z.number().int().min(-999).max(999), z.string().trim().min(1).max(40)]))
    .max(40)
    .readonly(),
  z
    .array(z.array(z.number().int().min(-999).max(999)).max(12).readonly())
    .max(12)
    .readonly(),
])

export const ExploradorFigureValuesSchema = z
  .record(z.string().regex(/^[a-z][a-zA-Z0-9]{0,23}$/), valor)
  .refine((values) => Object.keys(values).length <= 16, 'Use até 16 valores no desenho.')
  .readonly()

export const exploradorDesenhoSchema = z
  .string()
  .refine((desenho) => EXPLORADOR_DESENHOS.includes(desenho), 'Desenho do Explorador desconhecido.')
