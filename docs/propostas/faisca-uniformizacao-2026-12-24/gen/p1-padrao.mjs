import { pr, seguir, confirmar, denovo, adulto, outro, dica, recomecar, vercomo, ajuda, falar, tirar, desfazer, vermais, ouvir, voltar, fechar, paraAdulto, apoios, guardado, abas, abrir, lad, ic, estrelas, zap, fala, img, cria, bloco, caixa, ferr, grade, quadro } from './lib.mjs'
const lin = (peca, t, s) => `<li class="carta" style="display:grid;grid-template-columns:330px 1fr;gap:26px;align-items:center;padding:22px 26px"><span style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">${peca}</span><span><span class="d" style="display:block;font-size:26px">${t}</span><span class="mu" style="font-size:19px">${s}</span></span></li>`
const folha = (t, s, x) => `<div class="tela" style="width:1600px;padding:56px 60px 70px;display:flex;flex-direction:column;gap:32px"><header><h1 class="d" style="font-size:58px">${t}</h1><p class="mu" style="font-size:24px;margin-top:8px">${s}</p></header>${x}</div>`
const g2 = (x) => `<ul style="display:grid;grid-template-columns:1fr 1fr;gap:22px">${x}</ul>`
pr('Main', 'Os botões da Faísca', 'padrao', 1600, folha('Os botões da Faísca', 'Cada função tem um botão só: a mesma cor, o mesmo desenho, a mesma palavra e o mesmo tamanho em todas as telas.', g2(
  lin(seguir(), 'Seguir', 'Começar, Continuar, Vamos!, Próxima, Abrir. É o único amarelo da tela, e só há um por tela.') +
  lin(confirmar() , 'Terminar', 'Conferir a resposta no jogo. Pronto! na ferramenta. Guardar o nome.') +
  lin(denovo(), 'Tentar de novo', 'Quando algo não abriu, não guardou ou a resposta ainda não deu certo.') +
  lin(adulto(), 'Chamar um adulto', 'Tudo o que é decisão de adulto: conta, compra, férias, sair do aparelho.') +
  lin(outro('Voltar ao mapa', 'map'), 'A outra escolha', 'O segundo caminho, sempre branco, ao lado do botão principal.') +
  lin(tirar(), 'Tirar', 'Vermelho só aparece para tirar ou parar. Nunca para recomeçar.') +
  lin(dica(), 'Dica', 'Sempre com a palavra. Acaba o botão só com a lâmpada e o nome “Pista”.') +
  lin(recomecar(), 'Recomeçar', 'Sempre com a palavra. Acabam o rosa e o nome “Reiniciar”.') +
  lin(ajuda(), 'Me ajuda', 'Nas ferramentas, na aula e em Recados.') +
  lin(falar(), 'Falar', 'Ao lado de todo lugar de escrever. A criança não precisa digitar.') +
  lin(vermais(), 'Ver mais', 'No fim das listas, sempre branco.') +
  lin(desfazer(), 'Desfazer', 'Nas ferramentas e no aviso de “tirei daqui”.')) +
  `<div class="carta" style="display:flex;align-items:center;gap:24px;padding:26px 30px">${zap('happy', 150)}<div style="flex:1"><p class="d" style="font-size:28px">Tamanho certo para a mão pequena</p><p class="mu" style="font-size:20px">Botão comum: 68 de altura. Principal: 84. Quadrados: 64. Ouvir: 56. Com “Botões maiores”, todos crescem juntos, inclusive no Pensa e no Estúdio.</p></div></div>`))
pr('PadraoPecas', 'As outras peças', 'padrao', 1600, folha('As outras peças', 'O que aparece em volta dos botões também fica igual em todo lugar.', g2(
  lin(voltar(), 'Voltar', 'Vai para a tela anterior. Sempre no alto, à esquerda.') +
  lin(fechar(), 'Fechar', 'Fecha a janela, no alto à direita. Na aula, sai da aula.') +
  lin(ouvir() + ouvir(1), 'Ouvir', 'Com a palavra ao lado do título; redondo dentro da fala e dos cartões. No jogo, um só: o da pergunta.') +
  lin(guardado(), 'Guardado', 'A mesma palavra nas quatro ferramentas. Acaba o “Salvo”.') +
  lin(abas([['Caminho', 'route', 1], ['Lista', 'list']]), 'Trocar de lista', 'A aberta fica azul: trilha, níveis das bibliotecas e recados.') +
  lin(estrelas(2), 'Estrelas', 'As rodadas são sempre três estrelas. Acabam os números 1, 2 e 3.') +
  lin(paraAdulto(), 'Para o adulto', 'Na abertura das atividades e nas telas de ajuda, sempre branco.') +
  lin(apoios(), 'Apoios', 'No alto de todas as páginas e das ferramentas.')) +
  `<div class="carta" style="padding:30px 32px;display:flex;flex-direction:column;gap:24px"><h2 class="d" style="font-size:32px">Zappy animado</h2><ul style="display:grid;grid-template-columns:repeat(5,1fr);gap:16px;text-align:center">${[['speaking', 'Fala', 'nos balões'], ['happy', 'Chama', 'começo e vazios'], ['thinking', 'Pensa', 'espera e erro'], ['celebrating', 'Comemora', 'fim e conquista'], ['sleeping', 'Dorme', 'acabou o tempo']].map(([a, t, s]) => `<li>${zap(a, 200)}<p class="d" style="font-size:27px">${t}</p><p class="mu" style="font-size:19px">${s}</p></li>`).join('')}</ul></div>` +
  `<div class="carta" style="padding:30px 32px;display:flex;flex-direction:column;gap:24px"><h2 class="d" style="font-size:32px">Família em flat 2D</h2><ul style="display:grid;grid-template-columns:repeat(5,1fr);gap:16px;text-align:center">${[['helena', 'Helena', 'ensina e ajuda'], ['julio', 'Júlio', 'mostra a oficina'], ['dede', 'Dedé', 'brinca junto'], ['debinha', 'Debinha', 'brinca junto'], ['vivi', 'Vivi', 'traz os recados']].map(([a, t, s]) => `<li>${img('rosto-' + a, 'width:170px;height:170px')}<p class="d" style="font-size:27px;margin-top:8px">${t}</p><p class="mu" style="font-size:19px">${s}</p></li>`).join('')}</ul></div>` +
  `<div class="carta" style="padding:30px 32px;display:flex;flex-direction:column;gap:24px"><h2 class="d" style="font-size:32px">As cores dos lugares</h2><ul style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px">${[['azul', 'Início e Estúdio', 'house'], ['verde', 'Aprender', 'route'], ['roxo', 'Criar e Pinta', 'sparkles'], ['laranja', 'Meu espaço e Pensa', 'circle-user-round'], ['teal', 'Molda', 'box'], ['amarelo', 'Me ajuda', 'circle-help'], ['cinza', 'Recados', 'mail'], ['noite', 'Coisa de adulto', 'users']].map(([c, t, i]) => `<li style="display:flex;align-items:center;gap:14px;font-size:21px">${lad(i, c, 60)}${t}</li>`).join('')}</ul></div>`))
