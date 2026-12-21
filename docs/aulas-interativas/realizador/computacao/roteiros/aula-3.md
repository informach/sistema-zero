# O saldo de vagas

Reutilizar uma regra de saldo, investigar um erro de limite e verificar o efeito de uma desistência.

EM13CO01 · EM13CO02 · EM13CO06

## Uma regra para dois turnos

computacao-realizador-a03-p01

A quantidade de vagas livres muda ao longo do dia. O número de lugares de cada sala é diferente, mas a conta é a mesma. Da capacidade de cada turno, retire as reservas que continuam ativas. Reaproveite a regra mudando apenas os valores de entrada.

**Na tela.** Aplicar a regra às duas salas e indicar em qual turno ainda cabe alguém.

**Faça você.** Calcule as vagas livres e indique o turno que ainda pode receber uma pessoa.

**Rever.** Imagine uma cadeira para cada lugar. Risque uma cadeira por reserva ativa e conte as que ficaram livres.

**Pistas.** Lugar ocupado diminui o saldo. Use a mesma conta de manhã e à tarde.

## Uma vaga a mais por engano

computacao-realizador-a03-p02

O sistema aceitava novas reservas mesmo quando o saldo era zero. Reproduza a falha com dois pedidos e só uma vaga. Corrija a condição e decida quando atualizar o saldo. Observe o que acontece com a segunda pessoa.

**Na tela.** Exibir a decisão e o saldo a cada pedido. Destacar o caso em que a sala fica superlotada.

**Faça você.** Aceite o primeiro pedido e envie o segundo à espera.

**Rever.** Se a última vaga acabou de ser ocupada, qual valor o próximo pedido deve encontrar?

**Pistas.** Qual comparação impede aceitar com zero vagas? O segundo pedido precisa enxergar o saldo atualizado.

## Para observar

Teste o saldo zero e o saldo um. Explique a mudança entre quantidade de vagas, número de pessoas e a condição de entrada.
