/** O Estúdio do Explorador dentro da aula, em fotos do Estúdio de verdade (gen/estudio-real.mjs).
    É a tela que os vídeos gravam: nada aqui é redesenho. Mudou o Estúdio, fotografe de novo. */
import { pr, pg, raiz, img } from './telas.mjs'
const SO = { faixas: ['explorador'] }
const tela = (arq, t, foto, nota) => pr(arq, t, 1440, (f, w) => raiz(f, w, img(foto, 'display:block;width:100%', t)), { ...SO, nota })
tela('GravaMesa', 'Estúdio na aula, mesa vazia', 'g-mesa', 'É o Estúdio de hoje, com o botão Expandir da aula apertado. Ele não muda. Rodar é o botão verde com a bandeira, em cima do jogo. Parar é o vermelho. Começo é o azul com a setinha que volta.')
tela('GravaBlocos', 'Estúdio na aula, com os blocos', 'g-blocos', 'Os blocos têm figura e palavra. Andar tem duas pegadas. Som tem o alto-falante.')
tela('GravaRodando', 'Estúdio na aula, jogo rodando', 'g-rodando', 'O bloco que está rodando fica com a borda amarela.')
const dupla = (l) => `<div style="display:grid;grid-template-columns:repeat(${l.length > 2 ? 3 : 2},minmax(0,1fr));gap:28px;padding:32px">${l.map(([a, t]) => `<figure style="margin:0;border-radius:var(--fx-raio);overflow:hidden;box-shadow:0 0 0 2px var(--sz-line)">${img(a, 'display:block;width:100%', t)}</figure>`).join('')}</div>`
pr('GravaMenus', 'Os dois menus do Andar', 1440, (f, w) => raiz(f, w, dupla([['g-setas', 'O menu das setas'], ['g-casas', 'O menu do número de casas']]), 'min-height:0;'), { ...SO, nota: 'À esquerda, para onde andar. À direita, quantas casas.' })
const GAV = [['Quando', 'amarela, com a bandeira'], ['Mover', 'azul, com a seta'], ['Jeito', 'roxa, com a carinha'], ['Som', 'rosa, com a música'], ['Repetir e decidir', 'laranja, com as setas que giram'], ['Cena', 'verde, com a estrela']]
pr('GravaGavetas', 'As seis gavetas e os blocos de cada uma', 1440, (f, w) => raiz(f, w, dupla(GAV.map(([t]) => ['g-gaveta-' + t.split(' ')[0].toLowerCase(), 'Gaveta ' + t]))), { ...SO, nota: `As gavetas: ${GAV.map(([t, c]) => `${t} (${c})`).join(', ')}. Na aula aparecem só as gavetas e os blocos que o curso usa.` })
tela('GravaFalta', 'Verificar projeto, quando falta um objetivo', 'g-falta', 'Verificar projeto é azul, embaixo, à direita. A lista abre com a dica.')
tela('GravaVerificou', 'Verificar projeto, quando deu certo', 'g-verificou', 'Enviar meu projeto é azul, no alto, à direita.')
pg(7.5, 'gravar', '7b. Estúdio na aula, para gravar', [['O Estúdio na aula: é esta a tela dos vídeos', 'GravaMesa GravaBlocos GravaRodando'], ['As gavetas e os menus', 'GravaGavetas GravaMenus'], ['Verificar projeto', 'GravaFalta GravaVerificou']])
