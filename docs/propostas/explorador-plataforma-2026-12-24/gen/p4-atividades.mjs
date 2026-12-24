import {img,desk,pr} from './lib.mjs'
const B='atividades'
const tela=(n,alt)=>`<div class="tela" style="width:1440px">${img(n,'display:block;width:1440px;height:auto',alt)}</div>`
const mapa=(n,alt)=>desk('Aprender',img(n,'display:block;width:1175px;height:auto',alt),{pad:'0'})
pr('Expedicao','Matemática: Expedição dos Números',B,1440,mapa('real-bibmat','O mapa da biblioteca de Matemática, com 18 paradas'),
'O mapa é o de hoje, com as mesmas 18 paradas. Os retoques: o alto fica igual ao da Vila das Moedas (nome do lugar, estrelas, Para o adulto e Ouvir), o mapa ocupa a tela, os nomes das paradas crescem e entra o “Começar”, que abre a próxima parada.\n\n“Expedição dos Números” é nome novo, para esta biblioteca também ter um lugar com nome.')
pr('Vila','Educação financeira: Vila das Moedas',B,1440,mapa('real-bibfin','O mapa da Vila das Moedas, com seis bairros'),
'Esta tela já existe pronta. O que muda é o caminho: pela trilha, a criança cai numa lista com 44 nomes; pela página Bibliotecas, ela cai neste mapa. A trilha passa a abrir o mapa.\n\nSem mexer no desenho. No cadastro, sai o “· Vila das Moedas” repetido em cada nome.')
pr('Comandos','Computação básico: Vila dos Comandos',B,1440,mapa('real-comb','O mapa da Vila dos Comandos, com seis missões'),
'O mapa é o de hoje. Saem o fundo rosa e o vinho: o chão, as bordas e os botões passam para as cores da plataforma, com o verde do Aprender no alto e no “Começar”.')
pr('Estacao','Computação intermediário: Estação dos Comandos',B,1440,mapa('real-comi','O mapa da Estação dos Comandos, com seis missões'),'O mesmo retoque de cor.')
pr('Parque','Computação avançado: Parque das Descobertas',B,1440,mapa('real-coma','O mapa do Parque das Descobertas, com seis missões'),'O mesmo retoque de cor.')
pr('ComandosJogada','Computação: jogar O carteiro da praça',B,1440,tela('real-comj1','A segunda rodada de O carteiro da praça'),'O jogo não muda. Ele passa a ocupar a tela toda, sem o menu, como já acontece em Matemática, e ganha as cores da plataforma.')
pr('EstacaoJogada','Computação: jogar O trem dos carimbos',B,1440,tela('real-comj2','A primeira rodada de O trem dos carimbos'))
pr('Ficha','Matemática: abrir uma parada',B,1440,tela('real-abertura','A abertura do jogo Sem esquecer, sem repetir'),'Fica como está: o jogo funcionando de exemplo, as três rodadas, o Zappy com Ouvir e “Vamos!”.')
pr('Jogada','Matemática: jogar uma parada',B,1440,tela('real-jogada','A primeira rodada do jogo Sem esquecer, sem repetir'),'Fica como está: as três estrelas, o pedido com Ouvir, a pista e o recomeçar.')
pr('SimuladoComp','Simulado de Computação: abertura',B,1440,tela('real-simcomp','A abertura do simulado de Computação'),'O simulado de Computação abre hoje numa página simples, só com texto. Ele passa a usar a mesma tela do simulado de Matemática, com as suas 9 questões e os 35 minutos.')
pr('SimuladoAbre','Simulado de Matemática: abertura',B,1440,tela('real-ficha','A abertura do simulado'),'Fica como está. Um toque na trilha abre direto aqui, sem a página do meio que lista “1 atividade”.')
pr('SimuladoQuestao','Simulado: uma questão',B,1440,tela('real-simq','Uma questão do simulado'),'Fica como está. Computação usa esta mesma tela.')
pr('SimuladoFim','Simulado: resultado',B,1440,tela('real-simfim','O resultado do simulado'),'Fica como está. Computação usa esta mesma tela.')
