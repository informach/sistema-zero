/**
 * Multiplayer, Etapa 5.2: as chaves "participar" e "hospedar" da aba Limites aparecem só quando o
 * Multiplayer estiver aberto para as famílias (`MULTIPLAYER_FAMILY_CONTROLS=on`, hoje só na
 * staging). Lida no servidor a cada página: ligar ou desligar não pede outro build.
 */
export function multiplayerControlsOffered(): boolean {
  return process.env.MULTIPLAYER_FAMILY_CONTROLS === 'on'
}
