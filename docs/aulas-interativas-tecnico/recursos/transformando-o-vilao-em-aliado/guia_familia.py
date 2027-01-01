"""Exemplos por idade, com filtro. As idades sugerem o tom, sem servir como escala de avaliação."""
from ilustracoes import icone

casos="""relogio|Já vai começar outro|Escolha um episódio curto e fique junto. Antes de dar o play, diga “Esse é o último. Você quer apertar o botão de parar ou quer que eu aperte?”|Se chorou, fique perto e mantenha a saída. Próxima vez, desligue a sequência automática antes.
casa|A bicicleta ficou pra depois|“Você queria descer com a turma. Se a gente esperar acabar mais um, ainda vai dar?” Confira o horário antes do próximo vídeo.|Se já falta tempo, proponha sair agora. Em outro dia, revejam o horário juntos.
fala|Os amigos jogam até tarde|“Quero entender quando a turma se encontra. O que dá pra combinar sem perder sono?” Inclua a hora de sair da sala virtual.|Se o grupo só entra de madrugada, preserve o sono e ajude a negociar um encontro mais cedo.
meias|Não lembrou do segundo pedido|Mostre uma imagem de cada vez. “Já foi a toalha. O que falta?” Se ela disser “não sei”, mude a pista. “E quando sai da água, põe o que no pé?”|Se ela apontar, aceite o gesto. Diminuir o número de passos também ajuda.
livro|Abriu o vídeo e esqueceu a pesquisa|“O que mesmo você ia procurar sobre o tubarão?” Deixem o pedido à vista. Se o celular for seu, silencie as notificações enquanto olham juntos.|Ouça o que ele conseguiu contar com as próprias palavras. Uma pista basta se ele já retomou.
busca|A tarefa parece enorme|“Qual é a primeira coisa que dá pra deixar pronta hoje?” Se pedirem ajuda, ofereça duas opções. “Prefere separar as fontes ou rascunhar as ideias?”|Devolva a organização a quem vai fazer. Combine se querem uma segunda leitura sua.
gato|Quer ver o mesmo desenho|Guarde seu celular e sente ao lado se for um bom horário. “Ih, sumiu a meia.” Pare um instante. Ela pode apontar uma pista ou pedir silêncio.|Espere a cena terminar. Se ela quiser só rever, tudo bem.
aviao|Sabe tudo de avião|“Eu achei que era o mesmo. Onde você viu que mudou?” Deixe que ele mostre, mesmo sem explicar em voz alta.|Retome o detalhe em outro dia. Pode ser numa conversa longe da tela.
fone|Mandou um vídeo de indicação|Assista primeiro. Se houver uma recomendação, pergunte “Será que essa pessoa ganha alguma coisa se a gente comprar?” Procurem patrocínio e teste independente.|Se a intenção era só dividir uma piada, ria junto. Retome a compra se ela virar assunto.
jogar|Pede que você passe a fase|“Quer que eu te mostre na minha vez ou quer tentar comigo do lado?” Se for um problema de alcance, ajude a posicionar o aparelho.|A criança escolhe quando tentar. Evite pedir uma demonstração se ela cansou.
volta|Saiu da pista de novo|Se houver abertura, comente a tentativa. “Dessa vez você soltou antes da placa. Viu até onde foi?” Se ele já estava triste antes de jogar, abra espaço pra isso primeiro.|“Quer conversar um pouco?” Se a raiva veio depois da curva, ofereça uma pausa. O horário de parar continua valendo.
escudo|Não quer plateia no jogo|“Beleza, depois você me conta se quiser.” Em outro momento, conversem sobre os recursos de contato, denúncias, compras e a saída da partida.|Respeitar a privacidade e garantir a segurança são tarefas compatíveis. Se houver ameaça, procure ajuda.
chamada|Só acenou pra avó|Deixe ele dar tchau. Se quiser voltar, pode mostrar um brinquedo conhecido. Você cuida da ligação.|Um gesto também é uma resposta.
fala|Começou pelo fim|“A vó sabe o que aconteceu antes?” Se precisar, ofereça o começo da história e espere.|Quem viveu a história pode escolher como contar.
fone|Quer resolver por mensagem|“Quer que eu escute ou quer ajuda pra escrever?” Respeite a privacidade e combine como pedir apoio.|Não é preciso ler a conversa inteira pra ajudar.
busca|Perguntou sobre um animal|Escolha duas imagens com ele num livro ou site de um museu. O que dá pra ver? O que falta descobrir?|Apontar já é uma maneira de mostrar o que descobriu.
dobras|O vídeo mostrou só um teste|“Se a gente tentar de novo, será que vai dar igual?” Marquem onde cada avião caiu.|Mudem uma coisa por vez.
robo|A resposta veio pronta|“Vamos abrir a fonte?” Procurem juntos autor, data e o trecho que confirma a resposta. Se não acharem, busquem outra fonte.|Repetir a pergunta à mesma ferramenta não confirma a informação.
desenho|Desenha criaturas|“Pra que serve essa asa?” Se ela quiser testar uma cor, copiem o desenho no tablet e pintem a cópia. Se faltar firmeza no dedo, aumente o desenho na tela e deixe o traço com ela.|Deixe a explicação vir de quem desenhou. Evite consertar o que parece estranho.
modelo|Monta casas e abrigos|No programa de blocos, ponham um boneco na porta da caverna. Ele passa? Girem o modelo e olhem de lado e por cima.|Pergunte o que ficou pequeno. Deixe a criança decidir se muda a entrada ou o boneco.
filme|Edita vídeos|“Quer que eu assista uma vez e te diga em que parte eu entendi o truque?” Assista até o fim sem narrar ajustes.|Revisem o enquadramento antes de guardar ou compartilhar. Uma versão privada já vale como projeto."""
tipos=['Rotina','Pensamento','Assistir','Jogar','Comunicar','Pesquisar','Criar']
idades=['5 a 7','8 a 11','12 a 17']

def bolso(n):
    grupo=[0,1,1,2,3,4,5,6,6,0][n-1]
    def opcoes(lista,idx):
        return ''.join(f'<option value="{i}"'+(' selected' if i==idx else '')+f'>{x}</option>' for i,x in enumerate(lista))
    return f'''<details id="bolso"><summary>Exemplos por idade</summary>
    <label>Assunto<select>{opcoes(tipos,grupo)}</select></label>
    <label>Idade em anos<select>{opcoes(idades,0)}</select></label>
    <div id="exemplo" aria-live="polite"></div></details>'''

def guia(head,logo):

    out=[head,f'<header class="marinho"><img class="logo" src="{logo}" alt="Sistema Zero Família"><h1>O que eu posso fazer agora?</h1>Escolha uma situação. As idades ajudam a adaptar a conversa. Use as palavras que vocês usam em casa.</header><nav class="barra"><a class="acao" href="index.html">Práticas</a><a class="acao" href="apostila.html">Caderno</a><a class="acao" href="apostila.html#seguranca">Segurança</a></nav>']
    for i,(nome,opcoes) in enumerate([('Situação',tipos),('Idade em anos',idades)]):
        out.append(f'<label for="f{i}">{nome}</label><select class="acao" id="f{i}"><option value="*">Todas</option>'+''.join(f'<option value="{j}">{o}</option>' for j,o in enumerate(opcoes))+'</select>')
    out.append('<p id="total" role="status"></p>')
    for i,row in enumerate(casos.splitlines()):
        k,t,a,b=row.split('|')
        out.append(f'<section class="page" data-i="{i//3}" data-age="{i%3}"><span class="kicker">{tipos[i//3]} · {idades[i%3]} anos</span><h2>{t}</h2><div class="caso"><i>{icone(k)}</i><p>{a}</p></div><p>{b}</p></section>')
    return ''.join(out)+'''<a class="acao" href="#inicio">Voltar aos filtros</a></main><script>
const [tipo,idade]=document.querySelectorAll("select")
function filtrar(){let n=0;for(const el of document.querySelectorAll("section")){el.hidden=tipo.value!=="*"&&el.dataset.i!==tipo.value||idade.value!=="*"&&el.dataset.age!==idade.value;if(!el.hidden)n++}
document.getElementById("total").textContent=n===1?"1 situação":n+" situações"}
tipo.onchange=idade.onchange=filtrar;filtrar()
</script></html>'''
