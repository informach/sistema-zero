/** Uma parte da aula com dois blocos: cada um com o seu cartão e os seus controles; o pé é um só, o da aula. */
import { pr, naAula } from './base.mjs'
import { digAulaCerto } from './t1-digitacao.mjs'
import { b as oficina } from './t2-oficina.mjs'
/** Ainda falta a segunda atividade: o balão da primeira não convida a seguir. */
const pronta = (f) => { const b = digAulaCerto(f); return f === 'explorador' ? { ...b, fala: [b.fala].flat()[0] } : b }
const dois = (f, w) => naAula(f, w, [pronta(f), oficina(f, 'meio')])
pr('AulaDois', 'Dois blocos na mesma parte', 1440, dois, { nota: { faisca: 'Cada bloco tem os seus botões. Fazer de novo repete só a Digitação; Recomeçar limpa só a cesta. Próxima parte acende quando as duas atividades terminam.', construtor: 'Desfazer e Recomeçar mexem só na barraca. A Digitação, que já terminou, fica como está.' } })
pr('AulaDoisC', 'Dois blocos, no celular', 390, dois)
