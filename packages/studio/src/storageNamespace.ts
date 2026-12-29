import { getPersonalAssetsNamespace, setPersonalAssetsNamespace } from './asset-library/personal'
import { releaseDrawingSyncProfile } from './asset-library/personalSync'
import { setStorageNamespace } from './state/persistence'

/**
 * Namespeia TODO o armazenamento local do Studio por VIEWER (perfil kids ou
 * conta adulto): a persistência de projetos E a biblioteca pessoal ("Meus
 * desenhos", alimentada pelo Pinta). O host chama ANTES de usar a
 * ProjectList/editor; vazio = stores históricos compartilhados (a lição reseta
 * p/ '').
 */
export function setStudioStorageNamespace(namespace: string): void {
  const previous = getPersonalAssetsNamespace()
  const next = namespace.trim()
  if (previous !== next) releaseDrawingSyncProfile(previous)
  setStorageNamespace(namespace)
  setPersonalAssetsNamespace(namespace)
}
