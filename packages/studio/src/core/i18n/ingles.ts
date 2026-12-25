import { en } from './en'
import { DICIONARIOS } from './index'
import { DICIONARIOS_DA_LISTA } from './shared'
import { en as lista } from './shared/en'

/**
 * Carregar este módulo põe o inglês no Estúdio. Fica fora do caminho normal: os textos em inglês
 * pesavam no editor de toda criança, e nenhum app usa `locale="en"`. Quem usa é o `StudioCore`, sob
 * demanda, e os testes.
 */
DICIONARIOS.en = en
DICIONARIOS_DA_LISTA.en = lista
