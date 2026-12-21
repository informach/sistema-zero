# Automação com teste

Gerar uma rotina de emissão de senhas, inspecionar a execução e distinguir limites de um teste.

EM13CO04 · EM13CO01 · EM13CO02 · EM13CO05

## Um programa que escreve outro

computacao-realizador-a10-p01

Uma etiqueta com o número três guarda um dado. Um gerador pode usar esse mesmo número para produzir três instruções de emissão. Ao executar as instruções, a fila recebe senhas diferentes. Esse uso de um programa para construir outro é uma forma de metaprogramação.

**Na tela.** Exibir o dado de entrada, os comandos gerados e as senhas emitidas a partir de 41.

**Faça você.** Gere e execute a sequência de senhas 41, 42 e 43.

**Rever.** Um programa pode produzir instruções para outro executar. Acompanhe o contador antes e depois de cada emissão.

**Pistas.** O número de cópias por si só não emite uma senha. Cada emissão avança o contador uma vez.

## O teste terminou cedo

computacao-realizador-a10-p02

O verificador interrompe o programa depois de três passos. A rotina precisa de quatro. Se liberarmos mais um passo, o que acontece? Neste exemplo podemos conferir. Não existe um método geral capaz de decidir sempre se qualquer programa vai terminar para qualquer entrada.

**Na tela.** Comparar a interrupção no terceiro passo e o fim do lote no quarto. Distinguir teste local e afirmação universal.

**Faça você.** Conclua o lote e interprete o limite da primeira tentativa.

**Rever.** O teste parou por causa de um limite. Observe o que acontece ao permitir mais um passo antes de tirar conclusões.

**Pistas.** Quantos pedidos faltavam quando o teste parou? Uma execução específica não explica todos os programas.

## Para observar

Compare uma etiqueta com um programa produzido pelo gerador. Troque o tamanho do lote. Como aprofundamento, diferencie uma rotina lenta da impossibilidade de um verificador geral de parada.
