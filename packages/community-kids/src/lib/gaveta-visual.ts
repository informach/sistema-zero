import {
  Blocks,
  Box,
  Camera,
  Clapperboard,
  Gamepad2,
  Hash,
  Heart,
  Keyboard,
  Layers,
  List,
  type LucideIcon,
  Magnet,
  MapPin,
  MessageCircle,
  Monitor,
  Move,
  Music,
  Orbit,
  Palette,
  Repeat,
  Rocket,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Type,
  Zap,
} from 'lucide-react'

/**
 * As gavetas do Estúdio trazem um emoji no nome ("🔊 Som"). Fora do editor a tela mostra o nome
 * limpo com o ícone da plataforma. Gaveta com emoji que não está aqui aparece com o ícone de blocos:
 * nunca some.
 */
const ICONES: readonly [emojis: string, icone: LucideIcon][] = [
  ['🔊🎵🎶', Music],
  ['🔁🔄', Repeat],
  ['⚡🖱', Zap],
  ['🎨🖌✏', Palette],
  ['🔤📝', Type],
  ['🏃🛤🏎', Move],
  ['💥🧲🧱', Magnet],
  ['🏆🏁', Trophy],
  ['❤🩹', Heart],
  ['📋🗂', List],
  ['🏷🔢🎲', Hash],
  ['✨🌫', Sparkles],
  ['🎮🕹', Gamepad2],
  ['⌨', Keyboard],
  ['🎥', Camera],
  ['🎬🎞📽', Clapperboard],
  ['🧊📦', Box],
  ['🌍🗺🏘', MapPin],
  ['🌌🪐', Orbit],
  ['🚀🛸', Rocket],
  ['💬🗨📢', MessageCircle],
  ['🖥🖼📱', Monitor],
  ['🗡🥊🥷', Swords],
  ['⭐🌟', Star],
  ['🧩🎴🃏', Layers],
]

const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\u200D|\p{Extended_Pictographic})*\s*/gu

/** "🔊 Som" vira "Som". */
export function semEmoji(texto: string): string {
  return texto.replace(EMOJI, '').trim()
}

/** O nome da gaveta sozinho, com a primeira letra grande. */
export function nomeDaGaveta(nome: string): string {
  const limpo = semEmoji(nome) || nome
  return limpo.charAt(0).toLocaleUpperCase('pt-BR') + limpo.slice(1)
}

export function iconeDaGaveta(nome: string): LucideIcon {
  const [primeiro] = nome
  return (primeiro && ICONES.find(([emojis]) => emojis.includes(primeiro))?.[1]) || Blocks
}
