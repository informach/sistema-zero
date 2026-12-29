// Shim: os perfis das crianças da conta (o client vive no @sistemazero/member-shell). A área dos
// pais do Família lê e cria os perfis dos filhos pelo mesmo client do Kids.
import { shell } from './shell-context'

export const { list, listReadonly, create, update, archive } = shell.profiles
