# Referência do Pátio do Sol v4

O ensaio parte de `informach/sistema-zero` em `5567c9198` e foi atualizado para `38f40384b` sem alteração no Arquipélago. A planta em `../arquipelago-contracts/src/patio/planta-v4.json` conserva o conteúdo do estudo v4, incluindo os roteiros de teste. As coordenadas da simulação são locais, com +X a leste, +Z ao sul e 2,10 m por casa. O piso dos dois recintos de teste fica em Y = 9,25 m. O sol é a peça s, o losango é a e o triângulo é b. Somente a peça indicada, em repouso, aciona sua placa.

| Sala | Grade | Empurrões mínimos | Passos até a saída | Estados | Com solução |
|---|---|---|---|---|---|
| 1 · O primeiro sol | 3 × 3 | 1 | 2 | 72 | 16 |
| 2 · A curva | 4 × 3 | 2 | 5 | 100 | 40 |
| 3 · O desvio | 4 × 4 | 3 | 10 | 196 | 56 |
| 4 · A chave dourada | 5 × 4 | 5 | 17 | 117 | 78 |
| 5 · A placa que lembra | 5 × 5 | 6 | 16 | 157 | 108 |
| 6 · Um peso para a porta | 6 × 5 | 7 | 17 | 536 | 209 |
| 7 · A volta da coluna | 6 × 6 | 8 | 25 | 339 | 182 |
| 8 · A volta do sol | 7 × 6 | 10 | 35 | 546 | 258 |
| 9 · O segredo do mirante | 7 × 7 | 11 | 34 | 1081 | 431 |

A busca enumera as transições e minimiza primeiro empurrões e depois passos. O empacotador prepara a tabela de custos das salas de ensaio. O teste de atalhos permite que o jogador alcance toda face livre no setor mesmo que precise transpor blocos. Ele continua obrigado a respeitar muros e grades. A simulação usa o controlador das ilhas e o relógio de 60 Hz. A grade tem altura útil de 2,40 m. A peça avança sozinha após o comando, sob varredura, e confirma após seis passos em repouso. Uma restauração insegura usa o último apoio livre.

## Arte de QA

Usar `informach/artes-3d`, revisão `3f9f28ce47ad8220c1f233e22b8c01e6605fac54`, sob `biblioteca_aventura`. Colocar os arquivos diretamente na raiz de `PATIO_QA_DIR` preservando os nomes. As cinco origens são

- `templo/templo/glb/plataforma_friso_7x7.glb`
- `templo/templo/glb/muro_friso_7m.glb`
- `construcao/glb/bloco_01_pacote.glb`
- `doce/interacao/glb/placa_pressao.glb`
- `templo/objetos/glb/cerca_bambu_3_5m.glb`

## Medição e regressão

1. Conservar o mesmo navegador, perfil Construtor, avatar, versão das dependências e parâmetros nas duas revisões. Rodar `bun run build` e comparar os quatro tamanhos do orçamento de entrada.
2. Em cada revisão rodar `ROTA=repetir LIST=construtor EVIDENCIAS=<diretório> bun run test:aventura`. Comparar o objeto `referencia` dos quatro arquivos. Medir o tempo separadamente dos dados determinísticos.
3. Rodar `ROTA=controles LIST=construtor bun run test:aventura` para controles, câmera no castelo e regressão de R10. Repetir `bun run test:patio` com o servidor de QA ativo. Registrar navegador, GPU, resolução, arte, capturas de entrada, dica, ativação e conclusão. Os testes com relógio dirigido verificam lógica e controles. Medição de FPS exige o relógio normal e hardware representativo.
4. Repetir com paleta alternativa e texto ampliado. Conferir câmera em repouso, falha de modelo, recuperação do contexto WebGL e retorno pela saída nos dois recintos. A topografia, o mirante, a entrega da arte compilada e a persistência no perfil pertencem às etapas seguintes.
