# Três canteiros, uma regra

Reutilizar uma função, adaptar o limite e testar casos de fronteira.

EM13CO01 · EM13CO02

## Uma função, quatro metas

computacao-visionario-a01-p01

[upbeat, welcoming voice] Oi! Eu sou a Helena e acompanho a turma que cria o Pulso Verde, um painel da horta da escola para o conselho escolar. [engaging, energetic, conversational voice] Antes da horta, um caso de vestibular. Na planilha de estudos da Debinha, uma função manda Matemática para a revisão quando a nota do simulado fica abaixo da meta. Ela quer o mesmo alerta em Redação, Física e Química, cada uma com sua meta. O Dedé sugeriu copiar a fórmula, só que aí cada mudança vira quatro consertos, e um fica esquecido. Reaproveitar bem é manter uma função só e passar a meta como entrada. [curious] Em Química, a meta é 60 e ela tirou 60. A matéria volta para a revisão? Polegar. [short pause] [pleased, lively voice] Não volta: abaixo de 60 não inclui o 60. [thoughtful] Por que esse caso, igual à meta, é o primeiro teste a fazer? [short pause] [upbeat, encouraging voice] Guarde essa ideia, porque daqui a pouco é você quem vai adaptar o alerta da horta.

**Na tela.** No "Oi! Eu sou a Helena", Helena na sala de projetos da escola, ao lado da bancada de três áreas; numa prateleira atrás dela, a maquete da horta da escola, com três canteiros e um sensor espetado em cada um. No "Antes da horta, um caso de vestibular.", corte para o quarto da Debinha: ela na escrivaninha, com o notebook aberto numa planilha de estudos e um calendário de simulados na parede; o Dedé numa cadeira ao lado. No "uma função manda Matemática para a revisão", na planilha, uma linha "Matemática" com a nota e a meta lado a lado; um contorno passa da nota para a meta e chega a um ícone de seta circular de revisão, ainda apagado. No "Ela quer o mesmo alerta em Redação, Física e Química", abaixo de Matemática, entram as linhas Redação, Física e Química, cada uma com a sua meta ao lado; cada linha acende quando é dita. No "O Dedé sugeriu copiar a fórmula", a fórmula de Matemática se copia três vezes, uma em cada linha; depois, uma mudança de regra pisca em quatro lugares e um deles fica sem trocar, com textura riscada. No "Reaproveitar bem é manter uma função só e passar a meta como entrada.", as quatro cópias se juntam numa caixa só, "alerta de revisão"; da caixa sai uma entrada vazia, e cada matéria encaixa a sua meta nela. No "A matéria volta para a revisão?", a linha de Química em destaque: nota 60 e meta 60 lado a lado, e o ícone de revisão apagado entre elas; câmera parada, e a cena espera. No "Não volta: abaixo de 60 não inclui o 60.", o ícone de revisão de Química continua apagado; um contorno marca o 60 como fronteira, sem cor de alerta. No "Por que esse caso, igual à meta, é o primeiro teste a fazer?", lado a lado, duas leituras da regra, "abaixo de" e "até", cada uma com a linha de Química embaixo; nenhuma é marcada, e a cena espera. No "Guarde essa ideia", corte para a sala de projetos: Helena volta ao primeiro plano; na tela grande ao fundo, o painel da horta com três canteiros e os números escondidos. Plano a plano em [aula-1.storyboard.md](../producao-flat2d/aula-1.storyboard.md).

**Faça você.** Adapte a função de alerta do viveiro para a horta, com uma regra só para os três canteiros.

**Pistas.** Teste o canteiro que está exatamente em 30%. Pela regra da horta, ele deve receber alerta? Se o limite mudar de novo no mês que vem, em quantos lugares você vai ter que mexer?

## Do objetivo às etapas

computacao-visionario-a01-p02

[engaging, energetic, conversational voice] A planilha da Debinha ganhou um problema novo. O simulado vale de 0 a 100, e as notas de Física eram 60, 70 e 65. Só que o Dedé digitou 650 no lugar de 65. A média de Física foi a 260, e a planilha disse que estava tudo ótimo. [curious] Um objetivo vira programa aos poucos, em refinamentos: do que você quer, avisar quando uma matéria precisa de revisão, até as etapas que o computador segue, uma a uma. E uma dessas etapas é validar o dado que entrou: conferir se ele é possível. [interested, animated voice] Uma nota de 650 existe numa prova de 0 a 100? Responda com o polegar. [short pause] [pleased, lively voice] Não existe. Foi um erro de digitação. [thoughtful] Em que momento a conferência precisa acontecer para o 650 nunca chegar à média? E o que fazer com ele? [short pause] [upbeat, encouraging voice] Agora é a sua vez: adapte o alerta para os três canteiros e, depois, monte a rotina que barra uma leitura impossível.

**Na tela.** No "A planilha da Debinha ganhou um problema novo.", o mesmo quarto: a Debinha de braços cruzados diante do notebook; o Dedé com a mão na nuca, ao lado. No "as notas de Física eram 60, 70 e 65.", três células de Física, e cada nota acende quando é dita: 60, 70 e 65; acima, a régua "0 a 100". No "o Dedé digitou 650 no lugar de 65.", o 65 vira 650, com um zero a mais escorregando para dentro da célula. No "A média de Física foi a 260", a célula da média pula para 260 e ganha um selo verde de "tudo ótimo"; a régua de 0 a 100 fica parada ao lado. No "Um objetivo vira programa aos poucos, em refinamentos", a cena vira esquema na bancada: à direita, o objetivo escrito em cima, "avisar quando revisar"; embaixo dele, degraus vazios que vão se desenhando um por um, sem nome. No "E uma dessas etapas é validar o dado que entrou: conferir se ele é possível.", ao lado dos degraus, a régua de 0 a 100 vira um portão de conferência, ainda solto, sem lugar na escada. No "Uma nota de 650 existe numa prova de 0 a 100?", o 650 diante da régua de 0 a 100; câmera parada, e a cena espera. No "Não existe.", o 650 bate na régua e fica de fora, esmaecido e com textura de rascunho. No "Em que momento a conferência precisa acontecer", os degraus sem nome e o portão de conferência solto ao lado; um espaço entre os degraus pulsa, sem dizer qual, e a cena espera. No "Agora é a sua vez", corte para a sala de projetos: Helena volta ao primeiro plano; na tela grande, a maquete da horta e quatro cartões virados para baixo. Plano a plano em [aula-1.storyboard.md](../producao-flat2d/aula-1.storyboard.md).

**Faça você.** Monte a rotina do alerta para que uma leitura impossível nunca vire alerta.

**Pistas.** Qual passo produz o número que todos os outros usam? Siga o −4 pela sua rotina. Em que passo ele é barrado: antes ou depois de virar alerta?

## Para observar

Peça que a dupla explique o que manteve do exemplo, o que alterou e o que deve acontecer exatamente no limite.
