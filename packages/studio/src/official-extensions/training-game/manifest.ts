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

Errar nunca tira pontos: a pergunta continua até a resposta certa.
`,
}
