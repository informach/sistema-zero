# O saldo de vagas

Reutilizar uma regra de saldo, investigar um erro de limite e verificar o efeito de uma desistência.

EM13CO01 · EM13CO02 · EM13CO06

## Uma regra, dois tamanhos

computacao-realizador-a03-p01

[engaging, energetic, conversational voice] Na entrada do estacionamento do mercado, um painel mostra quantas vagas estão livres em cada andar. A conta é uma só: vagas do andar menos carros que estão lá dentro. Quando um carro entra, o número desce; quando sai, sobe. [curious] No térreo cabem 30 carros, e há 26 lá dentro. Quantas vagas livres o painel mostra? Diga o número. [short pause] [pleased, lively voice] Quatro: 30 menos 26. [engaging, energetic, conversational voice] O subsolo é menor, com 18 vagas, e ninguém escreveu outra conta para ele. A mesma regra foi reaproveitada, e só mudaram os números de entrada. Reaproveitar uma solução que funciona economiza trabalho e erro, desde que você entenda o que cada parte faz. [thoughtful] O que precisa ser igual nos dois andares para a mesma regra servir, e o que pode mudar? [short pause] [upbeat, encouraging voice] Guarde essa ideia, porque daqui a pouco é você quem vai calcular as vagas livres dos turnos da oficina.

**Na tela.** No "Na entrada do estacionamento do mercado", entrada de um estacionamento de mercado: uma cancela e um painel com duas linhas, térreo e subsolo, cada uma com o número de vagas livres ainda apagado. No "vagas do andar menos carros que estão lá dentro.", ao lado do painel, uma caixa de regra desenhada: um quadrado de vagas, um sinal de menos e um carrinho; um contorno passa pelas três partes. No "Quando um carro entra, o número desce", um carro passa pela cancela, e o número do térreo desce um; outro sai, e o número sobe um. No "Quantas vagas livres o painel mostra?", o térreo com 30 vagas e 26 carrinhos desenhados, e o número do painel apagado; câmera parada, e a cena espera. No "Quatro: 30 menos 26.", o número do térreo acende: 4. No "O subsolo é menor, com 18 vagas", os dois andares lado a lado, na mesma escala: o térreo maior e o subsolo menor, com a mesma caixa de regra encaixada nos dois. No "só mudaram os números de entrada.", a caixa de regra fica igual; só as duas entradas, vagas e carros, trocam de valor no subsolo, com o resultado do subsolo ainda escondido. No "O que precisa ser igual nos dois andares para a mesma regra servir", os dois andares parados lado a lado, com a mesma regra; nenhuma parte é marcada, e a cena espera. No "Guarde essa ideia", corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, duas salas de tamanhos diferentes, manhã e tarde, com os números escondidos. Plano a plano em [aula-3.storyboard.md](../producao-flat2d/aula-3.storyboard.md).

**Faça você.** Calcule as vagas livres e indique o turno que ainda pode receber uma pessoa.

**Rever.** A regra de vagas livres é uma só, lugares menos ocupados, e serve para tamanhos diferentes: no estacionamento do mercado, o térreo e o subsolo usam a mesma conta, e só os números de entrada mudam.

**Pistas.** Se a conta der mais vagas livres do que lugares na sala, o que está errado? A mesma regra serve para salas de tamanhos diferentes? Teste nas duas.

## O lugar que não existia

computacao-realizador-a03-p02

[engaging, energetic, conversational voice] A associação de moradores fretou uma van de 16 lugares para um passeio. A planilha de inscrição tinha uma regra: aceita mais uma pessoa enquanto o número de inscritos for até 16. A Débora cuidou das inscrições, e a planilha nunca recusou ninguém. [curious] Com 16 inscritos, a regra até 16 deixa entrar mais um? Pense e responda. [short pause] [pleased, lively voice] Deixa, porque 16 ainda está dentro do até 16. A planilha aceitou a décima sétima pessoa, e no dia do passeio faltou um banco. [engaging, energetic, conversational voice] O erro mora no limite, onde a regra muda de resposta. Por isso o primeiro teste de uma regra de vagas é o caso de fronteira: com uma vaga e com nenhuma. [thoughtful] Que inscrições você testaria antes de abrir a planilha para o bairro, e por quê? [short pause] [upbeat, encouraging voice] Agora é a sua vez: calcule as vagas livres dos turnos e, depois, corrija a regra que aceitava pedido sem vaga.

**Na tela.** No "A associação de moradores fretou uma van de 16 lugares", frente da sede da associação de moradores: uma van estacionada, com dezesseis bancos desenhados em fileiras pela janela, e a Débora com uma prancheta. No "enquanto o número de inscritos for até 16.", na planilha do notebook, uma caixa de regra com o rótulo até 16 e um contador de inscritos ao lado. No "a planilha nunca recusou ninguém.", o contador sobe de um em um, e a regra deixa passar cada inscrição com um selo redondo; a Débora acompanha, tranquila. No "Com 16 inscritos, a regra até 16 deixa entrar mais um?", o contador em 16, ao lado da regra até 16; câmera parada, e a cena espera. No "Deixa, porque 16 ainda está dentro do até 16.", o contador passa para 17, e a regra deixa passar; um contorno marca o 16 como fronteira. No "no dia do passeio faltou um banco.", dentro da van, dezesseis bancos ocupados e uma pessoa de pé no corredor, sem rosto detalhado. No "O erro mora no limite", a cena vira esquema: uma régua de inscritos de 14 a 17, com o 16 marcado como fronteira; nenhum caso é testado ainda. No "Que inscrições você testaria antes de abrir a planilha para o bairro", a régua de 14 a 17 com casas de teste vazias embaixo; as casas pulsam, e a cena espera. No "Agora é a sua vez", corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, as duas salas e dois pedidos esperando diante de uma vaga. Plano a plano em [aula-3.storyboard.md](../producao-flat2d/aula-3.storyboard.md).

**Faça você.** Corrija a regra para que, com uma vaga e dois pedidos, só o primeiro seja aceito.

**Rever.** O erro de uma regra de vagas costuma morar no limite, onde a resposta muda: na van de 16 lugares, a regra até 16 aceitou a décima sétima pessoa. Teste primeiro o caso de fronteira, com uma vaga e com nenhuma.

**Pistas.** Com zero vagas, a sua comparação ainda deixa alguém entrar? Quando B consulta o saldo, a vaga de A já foi descontada?

## Para observar

Teste o saldo zero e o saldo um. Explique a mudança entre quantidade de vagas, número de pessoas e a condição de entrada.
