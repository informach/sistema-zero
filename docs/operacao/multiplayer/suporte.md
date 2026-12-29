# Multiplayer: suporte às famílias e às escolas (MP-63)

Como o suporte atende um chamado sobre salas de jogo. Quem atende é o suporte; o técnico é o
responsável pela operação da plataforma ([incidentes](incidentes.md#quem-responde)). Hoje o
Multiplayer roda só no staging, para a equipe; este roteiro vale quando ele abrir para as famílias
(MP-62).

## O que o suporte nunca faz

- **Nunca pede token, senha, código de acesso, código do convite nem link de convite.** Nem "só para
  conferir". Se a família mandar algum por engano, apague a mensagem do chamado e oriente a trocar a
  senha. O convite é uma chave de entrada: quem tem o link entra no pedido.
- **Nunca pede o projeto, o código-fonte privado nem arquivos do jogo da criança.** O suporte não
  precisa deles para entender o problema; a equipe técnica tem os registros.
- **Nunca põe a criança em contato com estranho.** O suporte não combina partida, não passa
  convite, apelido ou contato de uma família para outra, não pede para a criança chamar alguém e
  não fala com a criança sobre outra pessoa da sala. Toda conversa é com o responsável dela (ou com
  a equipe da escola, na sala da turma).
- **Nunca promete reabrir sala, devolver lugar nem religar permissão.** Quem religa a chave de
  jogar online é o responsável; sala encerrada não volta (abre-se outra).
- **Nunca copia dado pessoal no chamado além do necessário**: nada de nome da criança de outra
  família, apelido, e-mail ou foto de tela com dados de terceiros.

## O que perguntar

Só o que ajuda a achar a sala, sem segredo:

1. **Quando** aconteceu (dia e hora aproximada, com o fuso).
2. **O nome do jogo** e se a criança abriu a sala ou entrou na sala de alguém.
3. **A frase que apareceu na tela**, como está escrita. Cada frase leva a um motivo do
   [índice dos motivos](incidentes.md#índice-dos-motivos).
4. **Onde**: app Kids, Estúdio no computador, Família ou app da escola; aparelho e navegador.

Com a conta identificada no chamado, a equipe acha a sala no Admin (Conteúdo › Multiplayer ›
Salas, busca pelo nome do jogo ou da pessoa) e o código dela (os 8 primeiros caracteres do id).

## Quem é quem, para responder certo

| A família diz | Quem é na sala | O que vale |
| --- | --- | --- |
| "Meu filho abriu a sala" ou "o jogo é dela" | Autor | A sala vale pelo acesso do AUTOR. Sem acesso, a sala não abre ou fecha. Até 3 salas ao mesmo tempo. |
| "Ela estava cuidando da partida" | Anfitrião | Pode ser outra pessoa que não o autor. Uma sala por vez. |
| "Ele entrou pelo convite da amiga" | Visitante | Precisa do convite ou da aprovação do responsável. Não depende do acesso pago de quem entra. |
| "É o convidado que eu criei" | Convidado patrocinado | Perfil criado pelo responsável. Só entra, nunca abre sala. |
| "Foi na escola" | Aluno do crachá | Quem cuida é a escola, pelo app Escola. O suporte orienta a família a falar com a escola. |

## Respostas por situação

Use o texto do contrato para o responsável (`MULTIPLAYER_ERRORS[código].guardian` em
`packages/core/src/multiplayer/errors.ts`) como base. Exemplos:

- **"A sala fechou sozinha."** Veja o motivo no Admin ou com a equipe. Fim normal (sala vazia, sem
  começar, quem abriu encerrou): explique que é o fim da partida e que dá para abrir outra. Fim por
  falha: peça desculpa, diga que o projeto está guardado e suba ao responsável pela operação da
  plataforma com o código da sala.
- **"Não consegue abrir sala."** Confira o acesso do autor no Admin. Se a família pagou e não abre,
  é "Direito divergente" em [incidentes](incidentes.md#direito-divergente).
- **"Não consegue entrar na sala da amiga."** Pode ser o pedido esperando o responsável, a chave de
  jogar online desligada, a sala cheia (quatro pessoas) ou o convite vencido. Oriente o responsável
  a conferir a aba Limites do Família e a pedir um convite novo a quem abriu a sala.
- **"Apareceu alguém que a criança não conhece."** Trate como denúncia: oriente a sair da sala e a
  denunciar pelo botão da sala; suba à equipe de moderação na hora. Nunca peça para a criança
  conversar com a pessoa.
- **"Perdemos o tablet."** Oriente o responsável a trocar a senha da conta e, se quiser, desligar a
  chave de jogar online da criança na aba Limites. O aparelho perdido não volta para a sala
  ([incidentes](incidentes.md#aparelho-perdido)).
- **"Quero que apaguem os dados das partidas."** Siga [exclusão](exclusao.md).

## Quando subir para a operação

Suba ao responsável pela operação da plataforma, com o código da sala, a hora e a frase da tela,
quando:

- o motivo é de falha (`sala:kernel-failed`, `sala:durability-lost`, `sala:recovery-*`,
  `sala:create-failed`, `sala:disposed` fora de uma implantação);
- muitas famílias relatam o mesmo problema ao mesmo tempo;
- a sala parece presa depois dos prazos de [sala presa](incidentes.md#sala-presa);
- há risco para uma criança (junto com a equipe de moderação).
