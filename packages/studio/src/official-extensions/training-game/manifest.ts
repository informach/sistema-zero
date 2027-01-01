import type { ExtensionManifest } from '#extensions'

export const trainingGameManifest: ExtensionManifest = {
  id: 'jogo-de-treino',
  name: 'Jogo de Treino',
  version: '0.1.0',
  description:
    'Monte jogos educativos para treinar matemática e computação: escolha como o jogo parece, crie a regra que diz qual é a resposta certa e o jeito de responder. A cada rodada o jogo sorteia um desafio novo pela sua regra. Traz artes prontas e aceita os seus desenhos do Pinta.',
  category: 'games',
  official: true,
  enabledByDefault: false,
  // keyboard e mouse: responder tocando, digitando ou pelo teclado. audio: o som de acerto e a
  // voz que lê as perguntas.
  permissions: ['keyboard', 'mouse', 'audio'],
  docs: `## Jogo de Treino

Monte um jogo de perguntas para treinar o que você aprendeu e jogue com quem quiser.

- **🎨 Aparência do jogo**: o cenário, quem faz as perguntas e o nome. Roda uma vez.
- **🧩 A regra do desafio**: roda a cada rodada. Sorteie os números, faça a pergunta e diga qual
  é a resposta certa. É aqui que está o que o jogo ensina.
- **🏁 Rodadas**: o jeito de responder, quantas rodadas e o que acontece ao acertar e ao errar.

Errar nunca tira pontos. Tente de novo quando quiser.

### Como mudar o visual

Em **Cenário**, escolha uma das 30 miniaturas. Experimente a estação para um trem ou o fundo do mar para um peixe. Você também pode usar um desenho seu do Pinta.

### Como acertar o caminho do robô

1. Escolha as setas na ordem em que o robô deve andar. Aperte **Andar**.
2. Bateu? Veja onde ele parou. Quando ele voltar, a seta que causou a batida estará marcada. Aperte outra direção para trocar só aquele passo.
3. Toque em outra seta para corrigi-la ou use **Apagar** para tirá-la. No fim da fila, **Apagar** tira o último passo.
4. Faltou andar mais? Complete o caminho e aperte **Andar** de novo. **Recomeçar** limpa a fila.

### Como contar uma história

No bloco **Cena**, escreva o que acontece. Em **A cara**, escolha como o personagem se sente. Em **Quem aparece junto**, escolha uma companhia ou deixe o personagem sozinho. No automático, o jogo usa as palavras do texto.

Experimente **Conto ou não conto?**. Primeiro a Gata fica em dúvida. Quando ela pede ajuda, o gato adulto aparece e ela fica calma. Crie outra escolha e ligue-a ao número da cena que mostra a consequência.
`,
}
