import { useUIStore, useUIStoreApi } from '../state/uiStore'

/**
 * "Mais opções" abre no mesmo lugar da missão e de "Minha ideia". Enquanto ela está aberta, o painel
 * vira a linha do pé; tocar na linha fecha "Mais opções". A escolha guardada da criança não muda.
 */
export function useLugarDasOpcoes(aberto: boolean, mudar: (aberto: boolean) => void) {
  const ui = useUIStoreApi()
  const opcoes = useUIStore((estado) => estado.maisOpcoes)
  return {
    aberto: aberto && !opcoes,
    onMudar: (agora: boolean) => {
      if (agora) ui.setState({ maisOpcoes: false })
      mudar(agora)
    },
  }
}
