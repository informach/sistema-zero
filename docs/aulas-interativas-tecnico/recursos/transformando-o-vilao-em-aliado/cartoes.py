"""Exemplos depois da aula 2. Um cartão de cada vez, sem registrar respostas."""
from html import escape
from ilustracoes import icone, tira, CSS

ESTILO=CSS+"""
details summary .vinheta{display:inline-block;vertical-align:middle;width:min(54px,26%);margin:0 12px 0 0}
details summary{overflow-wrap:anywhere}
"""

# A ação da criança, uma situação cotidiana, a mesma exigência no jogo, o lugar do adulto.
GRUPOS = [
 ("O que muda na mesma corrida?", [
  ("Assistir", "Seu filho acompanha o carro amarelo. Ele repara na ultrapassagem e pode até imaginar quem vai ganhar.", "Se ele quiser companhia, assista junto. Um “Ih, eu tava torcendo pelo amarelo!” já dá assunto.", "Aqui vale observar a atenção. Torcer não muda o rumo do carro."),
  ("Jogar", "Na mesma curva, seu filho agora está com o controle. Quer acelerar, mas pode sair da pista.", "Espere a volta terminar. Se ele quiser conversar, tente “Nossa, como é que você fez essa curva sem bater?”", "Ele pode ter segurado o impulso de acelerar. Ou pode ter decorado o caminho. Deixe que ele mostre."),
  ("Criar", "Seu filho escolhe onde fica o túnel. Quando você usa o atalho em toda volta, ele resolve pôr uma chave.", "Jogue uma vez seguindo a regra dele. Conte o que aconteceu. “Eu acabei indo pelo túnel toda vez. Era isso que você imaginou?”", "Ele tem um motivo para planejar, imaginar a escolha de outra pessoa, comparar e rever a regra.")
 ]),
 ("Qual situação você reconhece?", [
  ("Foi buscar duas coisas e voltou com uma", "Pediu a camiseta e as meias. Seu filho trouxe só a camiseta. É difícil segurar duas informações na cabeça enquanto se procura cada coisa.", "Em casa, pergunte “O que mais a gente ia buscar?”. Se precisar, desenhem os dois itens. No jogo, deixe a regra à vista.", "Na corrida, ele precisa lembrar da chave enquanto dirige até o túnel. É uma oportunidade de usar a memória de trabalho."),
  ("Quer contar tudo de uma vez", "Seu filho tem uma novidade. Ouvir o outro até o fim pode ser difícil quando ele está louco pra falar.", "Combine as vezes. “Primeiro você me ensina. Depois eu tento sozinho, tá?” Na sua vez de esperar, deixe ele terminar também.", "Quando inventa o jogo, dá vontade de mandar o jogador por onde ele deveria ir. Conseguir esperar antes de dar a dica pede controle inibitório."),
  ("Choveu bem na hora de sair", "Ele queria brincar no quintal. Agora precisa imaginar o que dá pra fazer dentro de casa.", "Dê tempo para ele ficar chateado. Quando der, pergunte “O que a gente consegue fazer aqui dentro?”. Se precisar, ofereça duas opções.", "A porteira ficou pequena ou o jogo ficou fácil demais. Pensar em outro jeito pede flexibilidade cognitiva."),
  ("Não sabe por onde começar", "A professora pediu uma pesquisa. Dar conta de tudo de uma vez parece impossível.", "Pergunte “Qual bicho você quer pesquisar?”. No jogo, comece por “Pra onde vai esse barco?”. Deixe a próxima pergunta pra depois.", "Escolher o destino antes de desenhar o caminho é uma maneira de praticar o planejamento."),
  ("Errou e quer largar", "A torre caiu quando já estava quase pronta. Talvez ele precise de um tempo antes de pensar em montar de novo.", "“Poxa, tava quase, né? Quer dar uma parada?” Se ele pedir ajuda, convide a testar só uma mudança.", "Quando o carro passa sem a chave, o autor pode comparar a regra escrita com o resultado. Se estiver frustrado, dá pra guardar e voltar outro dia.")
 ]),
 ("Como ajudar sem decidir por ele?", [
  ("Antes de começar", "Escolha um momento possível e pergunte se ele quer companhia.", "“A gente tem uns minutinhos antes de sair. Quer que eu jogue a sua fase?”", "Combine a hora de parar. Se a resposta for não, respeite."),
  ("Durante a tentativa", "A vontade de acertar pelo filho costuma aparecer antes do pedido de ajuda.", "“Você quer uma dica ou quer tentar mais um pouquinho?” Se ele quiser, mostre num exemplo diferente.", "Deixe uma decisão real com ele. Se apontar for mais fácil, apresente duas opções."),
  ("Depois", "Diga o que você observou. Se ele quiser continuar, deixe que escolha uma mudança.", "“Da primeira vez a cancela abriu sem a chave. Agora ficou fechada. O que você mudou?”", "Se acabou o tempo, salvem onde pararam. Um projeto pode durar vários dias.")
 ])
]

def cartoes():
    figuras=iter(['filme','jogar','chave','meias','fala','chuva','livro','blocos','relogio','busca','coracao'])
    blocos=[]
    for titulo, itens in GRUPOS:
        bloco='<h3>'+escape(titulo)+'</h3>'
        for caso, cena, convite, sentido in itens:
            bloco+=('<details><summary>'+icone(next(figuras))+escape(caso)+'</summary><p>'+escape(cena)+'</p><p>'+escape(sentido)
                    +'</p><p><strong>Como participar</strong><br>'+escape(convite)+'</p></details>')
        blocos.append(bloco)
    return ''.join(blocos)

def guia(fontes):
    return '''<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Como participar | Escola de Pais</title><style>'''+fontes+ESTILO+'''
*{box-sizing:border-box}body{margin:0;background:#edf4ff;color:#112b4a;font:600 1.1rem/1.5 Nunito,sans-serif;overflow-wrap:anywhere}main{width:min(94%,740px);margin:24px auto}header,details{background:white;padding:1em;border-radius:18px;border:1px solid #ccd9ec}header{background:#103265;color:white;padding:1.4em}h1,h3{font:800 1.4rem/1.15 "Baloo 2",sans-serif}h1{font-size:clamp(1.8rem,6vw,2.45rem);margin:.25em 0}h3{margin:1.1em 0 .4em}header p{margin:.2em 0}small{color:#ffdc85;font-weight:800}details{margin:10px 0;padding:0 1em}summary,a{cursor:pointer;color:#1045a4;font-weight:800;min-height:48px;padding:.85em 0}summary:focus-visible,a:focus-visible{outline:3px solid #b75511;outline-offset:2px}details p:last-child{background:#e0f6ed;padding:1em;border-radius:12px}a{display:inline-block;margin-right:1.4em}</style>
<main><header><small>ESCOLA DE PAIS &nbsp; • &nbsp; DEPOIS DA AULA 2</small><h1>Como eu posso participar?</h1><p>Escolha uma situação parecida com a sua. Use o exemplo como ponto de partida e fale do seu jeito.</p></header>'''+tira('filme','jogar','chave','Assistir, jogar e inventar uma regra.')+cartoes()+'''
<p>Essas situações ajudam a pensar no que praticar. Uma tentativa sozinha não mede a capacidade do seu filho.</p><a href="apostila.html#conversa">Ler a história do mapa</a><a href="index.html#3">Ensaiar uma conversa</a><a download target="_blank" rel="noopener" href="apostila.pdf">Baixar a apostila</a><a href="index.html#2">Experimentar com as peças</a><a href="apostila.html#plano">Abrir o combinado</a></main></html>'''
