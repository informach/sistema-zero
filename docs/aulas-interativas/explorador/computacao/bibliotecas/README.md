# Computação · Explorador

## Básico

A **Vila dos Comandos** reúne seis missões para crianças de 7 e 8 anos. Cada missão tem três rodadas em sequência. A criança pode apontar, tocar ou usar o teclado, acompanhar a execução e refazer uma escolha. No fim de cada missão, o Zappy convida a criança a mostrar ou explicar o que descobriu.

| Missão | O que observar | BNCC |
| --- | --- | --- |
| O carteiro da praça | Programa movimentos em uma malha de três por três e identifica o destino pelo sino depois da pintura. | EF02CO01 e introdução a EF02CO02 |
| O mapa sem enfeites | Retira detalhes e compara dois mapas que preservam a pista da entrega. | EF02CO01 |
| Duas máquinas na oficina | Escolhe comandos da impressora e do carrinho, acompanha o resultado e corrige uma instrução. | EF02CO03 |
| O que dá para tocar? | Usa o teclado, cria uma imagem no programa e recupera a figura depois de trocar a tela. | EF02CO04 |
| A escola e a praça | Escolhe foto e gravação conforme a finalidade. A simulação usa imagens e sons locais, sem acessar sensores. | EF02CO05 |
| O número sem legenda | Interpreta o mesmo número como idade ou temperatura com a ajuda da fonte e da unidade. | EF03CO04 |

O básico trabalha cinco habilidades principais. A repetição contada de EF02CO02 continua no intermediário.

## Intermediário

Na **Estação dos Comandos**, a criança escolhe uma missão no mapa. Cada estrela corresponde a uma rodada confirmada pela API. A próxima rodada segue a sequência da missão. O cartão final propõe uma pergunta para explicar ou demonstrar a descoberta.

| Missão | O que observar | BNCC |
| --- | --- | --- |
| O trem dos carimbos | Monta um par, repete nos três vagões e altera a contagem para quatro sem reconstruir o par. | EF02CO02 |
| O passo da dança | Corrige uma inversão e cria uma dança de dois movimentos distintos com três voltas. | EF02CO02 |
| A caixa e a bola | Nega uma frase e compara os valores das duas frases antes e depois de guardar a bola. | EF03CO01 |
| A mesa dos sons | Conecta entrada e saída e encontra o ponto em que o sinal parou. | EF03CO06 |
| Um convite para todos | Escolhe a festa, combina imagem e texto, decora o cartão e compara dois recados por áudio ou leitura. | EF03CO08 |
| O tablet da turma | Diferencia fechar a janela de encerrar a sessão e pede ajuda para proteger os dados de outra pessoa. | EF02CO06 |

A faixa reúne 15 habilidades principais do 2º e do 3º ano. Cinco ficam no básico e cinco no intermediário. A introdução a EF02CO02 na Vila é retomada na Estação com repetição contada. O avançado ainda precisa trabalhar EF03CO02, EF03CO03, EF03CO05, EF03CO07 e EF03CO09. Em **Para o adulto**, a [conferência da BNCC](../../../../../packages/community-kids/public/computacao-explorador/intermediario/bncc.html) separa as atividades implementadas das que seguem no plano e descreve a evidência por rodada. A prática de busca em navegadores diferentes exige acompanhamento.

## Cadastro e conferência em staging

### Estação dos Comandos

1. No Admin, importe [intermediario.json](./intermediario.json) com a chave `computacao-explorador-intermediario`. Confira seis atividades, cinco com a variante **Explorar a estação** e uma com **Passeio de trem** e **Dança do robô**. O arquivo [mapa-intermediario.json](./mapa-intermediario.json) descreve a sequência e as evidências para consulta.
2. Revise e publique as atividades e a biblioteca. Vincule a biblioteca inteira à trilha do Explorador e publique a trilha. Confira a abertura com um perfil autorizado. A seta do mapa deve retornar à trilha.
3. Experimente trocar a ordem dos carimbos, aumentar demais a contagem e corrigir o plano. Use **Rever** e confirme que o total não aumenta. Em **Para o adulto**, teste os passos mais lentos e, quando disponível, a narração automática.
4. Complete duas rodadas do convite e abra em outro navegador com o mesmo perfil. A festa e o enfeite voltam da tentativa. Verifique a opção de ler os recados sem voz. No tablet, nenhum endereço real é solicitado ou enviado.
5. Confira a retomada depois de guardar a bola e depois de pedir ajuda no tablet. Esses rascunhos e preferências ficam no navegador por aluno, biblioteca e revisões. Interrompa uma gravação e use **Tentar de novo**. Após as seis missões, confira as 18 estrelas ao reabrir.

### Vila dos Comandos

1. No Admin, importar [basico.json](./basico.json) como biblioteca com a chave `computacao-explorador-basico`. Conferir as seis atividades, as variantes **Explorar a vila** e os critérios. Revisar e publicar as atividades e a biblioteca. [mapa-basico.json](./mapa-basico.json) documenta a sequência e fica fora do importador.
2. Incluir a biblioteca inteira na trilha de Computação do Explorador, publicar a trilha e confirmar o acesso com um perfil da faixa. A seta do mapa retorna à trilha.
3. No carteiro, experimentar as três ordens de duas setas para a direita e uma para cima. Voltar após a segunda estrela e conferir se a rota reaparece com as cores novas. Na oficina, trocar a primeira ordem e desfazer a edição. No computador, carimbar uma figura e recuperar o mesmo desenho depois de trocar a tela.
4. Conferir **Ouvir**, **Parar**, **Dica** e o controle da narração automática em **Para o adulto**. Ao concluir, reabrir a biblioteca e conferir as 18 estrelas. Jogar novamente preserva o total.

O Kids confirma as estrelas pela API de tentativas. A rota e o carimbo da segunda rodada são recuperados pelo identificador da etapa. Os comandos ainda em edição, o histórico de desfazer e a preferência de narração ficam no navegador, separados por aluno, biblioteca e revisões. Se o envio falhar, a criança pode repetir a gravação.

## Manutenção

O [roteiro da Estação](../../../../../packages/community-kids/public/computacao-explorador/intermediario/roteiro.json) alimenta o manifesto e o mapa intermediários. Ao mudar os objetivos ou as rodadas, atualize também as fichas do painel da BNCC. O [roteiro da Vila](../../../../../packages/community-kids/public/computacao-explorador/roteiro.json) reúne as falas, pistas e perguntas. O mapa usa [o componente de Computação](../../../../../packages/community-kids/src/components/kids/computacao/mapa.tsx) e a narração do Zappy. As fontes Baloo 2 e Nunito e os ícones Lucide seguem as [licenças usadas em Computação](../../../../../packages/community-kids/public/computacao-faisca/LICENCAS.txt).

Para gerar, validar e testar na raiz do repositório, execute

```sh
bun docs/aulas-interativas/explorador/computacao/bibliotecas/gerar.ts
bun docs/aulas-interativas/explorador/computacao/bibliotecas/intermediario.ts
bunx biome format --write docs/aulas-interativas/explorador/computacao/bibliotecas/*.json
(cd packages/community-kids && bun test tests/computacao-estacao.test.ts tests/computacao-explorador.test.ts tests/computacao-faisca.test.ts)
```
