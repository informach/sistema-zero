# Três canteiros, uma regra

Reutilizar uma função, adaptar o limite e testar casos de fronteira.

EM13CO01 · EM13CO02

## Um alerta reutilizável

computacao-visionario-a01-p01

O grêmio cuida de uma horta. Uma função recebe um valor de umidade e decide se há alerta. Já temos uma para o viveiro. Vamos adaptá-la aos três canteiros sem criar três cópias. O limite da horta é trinta por cento. Um valor igual ao limite já é suficiente.

**Na tela.** Comparar o mesmo bloco em três chamadas. Destacar a leitura no limite.

**Faça você.** Adapte a função para avisar só abaixo de 30%.

**Pistas.** Teste o caso de 30% antes de generalizar. Uma mudança na função comum vale para todos os canteiros.

## Da intenção ao teste

computacao-visionario-a01-p02

Um sensor pode enviar um valor impossível. Se testarmos um número negativo como umidade baixa, o sistema pede água sem necessidade. Vamos detalhar a tarefa em etapas. Primeiro obtenha a leitura. Antes de aplicar a regra, garanta que a medida está no intervalo aceito.

**Na tela.** Executar com 22 e com menos 4. Mostrar por que um teste bloqueia a leitura inválida.

**Faça você.** Monte a sequência que rejeita leituras impossíveis antes do alerta.

**Pistas.** De onde vem o número? Valide antes de comparar. Mostre a resposta por último.

## Para observar

Peça que a dupla explique o que manteve do exemplo, o que alterou e o que deve acontecer exatamente no limite.
