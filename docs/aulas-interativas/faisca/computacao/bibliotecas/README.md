# Computação · Faísca · Básico

Para a faixa de 5 e 6 anos, três ilhas com seis paradas abertas. Cada jogo tem três rodadas em sequência. É possível jogar por toque ou teclado, ouvir as falas e combinar com um adulto como indicar as escolhas. As estrelas contam rodadas concluídas.

| Ilha | Parada | O que observar | BNCC |
| --- | --- | --- | --- |
| Passos | Acenda o farol | A criança mostra a ordem, testa e troca a peça que falta. | EI03CO02, EI03CO03, EI03CO04 |
| Passos | Prepare a mesa | Retoma uma sequência a partir de um passo já realizado. | EF01CO02 |
| Descobertas | Onde guardar? | Agrupa pela forma, muda o critério para o uso e inclui objetos novos. | EF01CO01 |
| Descobertas | Está ligado? | Distingue o aparelho do seu estado e percebe sinais do funcionamento. | EI03CO07 |
| Cuidado | Posso mostrar? | Chama um adulto, pede permissão e respeita a recusa. | EI03CO10 |
| Cuidado | A festa do farol | Aplica sequência, controle de aparelhos e respeito à imagem em uma festa. | EF01CO02, EI03CO07, EI03CO10 |

Os sete códigos correspondem ao recorte básico do planejamento. As mensagens e as fotos são ilustrações fictícias. A atividade não pede câmera, microfone nem identificação da criança.

## Cadastro e conferência

1. No Admin de staging, importar [basico.json](./basico.json) como biblioteca. Verificar a prévia das seis atividades e as dezoito etapas, revisar e publicar as atividades e a biblioteca. Manter a chave `computacao-faisca-basico` em novas versões.
2. Na matriz de trilhas, incluir a biblioteca inteira em Computação, Faísca. Publicar a trilha e conferir o acesso com um perfil da faixa. O [mapa](./mapa-basico.json) documenta a ordem das paradas e das rodadas. Só o arquivo basico.json vai ao importador.
3. No Kids, abrir a biblioteca pela trilha. Testar a inversão dos passos do farol, recarregar após a primeira estrela e concluir a terceira rodada. Conferir a volta à trilha e a retomada em outro navegador com a mesma conta.

As respostas passam pelo avaliador de ordenação ou escolha da revisão publicada. O mapa recupera as estrelas das tentativas individuais da conta. A posição de peças ainda não conferidas fica neste navegador, separada por aluno, biblioteca e revisão. Uma falha de gravação oferece nova tentativa.

## Manutenção

O [roteiro](../../../../../packages/community-kids/public/computacao-faisca/roteiro.json) alimenta as cenas e a geração dos dois arquivos. O mapa abre sem baixar áudio. A janela do Kids confere cada frase contra o roteiro e os controles do jogo e chama a [narração do Zappy](../../../../voz-do-zappy.md). Ao alterar as falas, teste **Ouvir**, **Parar**, o destaque das peças, a troca de rodada e a abertura sem serviço de voz. Os identificadores das etapas e alternativas devem permanecer estáveis na mesma revisão.

Na raiz do repositório, executar

```sh
bun docs/aulas-interativas/faisca/computacao/bibliotecas/gerar.ts
bunx biome format --write docs/aulas-interativas/faisca/computacao/bibliotecas/*.json
bun test packages/community-kids/tests/computacao-faisca.test.ts
```
