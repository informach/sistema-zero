import {img,desk,pr} from './lib.mjs'
const B='atividades'
const tela=(n,alt)=>`<div class="tela" style="width:1440px">${img(n,'display:block;width:1440px;height:auto',alt)}</div>`
pr('Expedicao','Biblioteca de Matemática: o mapa',B,1440,desk('Aprender',img('real-bibmat','display:block;width:1175px;height:auto','O mapa da biblioteca de Matemática, com 18 paradas'),{pad:'0'}),
'Fica como está. É a tela de verdade: cinco acampamentos, 18 paradas, o personagem da criança e o Zappy.')
pr('Vila','Biblioteca de Educação financeira',B,1440,desk('Aprender',img('real-bibfin','display:block;width:1175px;height:auto','A biblioteca de Educação financeira, com 44 atividades'),{pad:'0'}),
'Fica como está.\n\nUm detalhe de texto, no cadastro: cada nome repete “· Vila das Moedas”. Sem a repetição, o nome da atividade cabe numa linha e a criança lê mais rápido.')
pr('Ficha','Abrir uma parada do mapa',B,1440,tela('real-abertura','A abertura do jogo Sem esquecer, sem repetir'),'Fica como está: o jogo funcionando de exemplo, as três rodadas, o Zappy com Ouvir e “Vamos!”.')
pr('Jogada','Jogar uma parada',B,1440,tela('real-jogada','A primeira rodada do jogo Sem esquecer, sem repetir'),'Fica como está: as três estrelas, o pedido com Ouvir, a pista e o recomeçar.')
pr('SimuladoAbre','Simulado: abertura',B,1440,tela('real-ficha','A abertura do simulado'),'Fica como está.')
pr('SimuladoQuestao','Simulado: uma questão',B,1440,tela('real-simq','Uma questão do simulado'),'Fica como está.')
pr('SimuladoFim','Simulado: resultado',B,1440,tela('real-simfim','O resultado do simulado'),'Fica como está.')
