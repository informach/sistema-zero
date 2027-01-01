# Plano Telas Aliadas: terceira rodada (versão 9680d739a4)

**O visual está aprovado.** As telas ficaram fiéis aos prints no celular, no tablet e no computador. Faça os ajustes abaixo na mesma branch.
**Não precisa de nova parada visual:** com as provas verdes e as fotos novas dos itens 3 a 14, integre na `staging` pelo fluxo do repositório.
Se algum item pedir mudança maior do que está escrito aqui, pare e avise.

## 1. O que impede a entrega

1. **A prova da tela "Mudar do meu jeito", aberta pela semana, quebra.** Em `packages/familia/tests/plano-browser.mjs:549`, `voice` não existe
   naquele trecho (`ReferenceError`, nos dois navegadores, execução 53200353209). Por isso o "Voltar" do editor da semana não foi provado.
   Espere o botão "Falar em vez de escrever" da própria tela e confira o "Voltar".
   Na mesma execução, a foto do e-mail no Chromium parou esperando as fontes (`page.screenshot`, 9 s). Libere a espera sem baixar nada de fora.
2. **Formatação:** `packages/members/tests/unit/plan.test.ts`, linhas 47 a 50, reprova no Biome. Com isso o `ci-demais` parou no primeiro passo e
   não rodou os testes de Molda, cenários, preços, alcance de Kids e Família, manifestos, falas e cursos. Eles precisam rodar.

## 2. Telas

3. **Semana em 320 px: a ordem dos botões do dia mudou.** Aparece "Sem poder parar, Com tempo, Corrido", e o "Corrido" encosta na borda. A ordem é
   sempre Com tempo, Corrido, Sem poder parar. Se não couber em uma linha, use a mesma quebra da tela "Os dias".
4. **Filho de 13 anos, em 360 × 640:** "Mandar a mensagem" fica metade atrás da barra de baixo. Coloque o botão logo depois da frase, antes do
   "Repare se". Ele precisa aparecer inteiro sem rolar. Confira com a frase mais comprida.
5. **"Como foi?" e "Mudar do meu jeito":** tire a borda de dentro, que faz um cartão dentro de outro. Ela encosta no botão do filho e no "Ouvir" em
   todas as larguras, e rouba espaço no celular. Deixe um respiro entre o cabeçalho e o título. As abas podem ficar em "Como foi?".
6. **"Deu certo", "Ele não quis" e "Não deu tempo"** em uma linha cada, em 360 px ou mais. Diminua o espaço interno, sem baixar a letra de 13,5 px.
   Em 320 px pode quebrar em duas linhas, nunca em três.
7. **"Ele não quis":** os horários (no jantar, no carro, antes de dormir) ficam logo abaixo de "A hora", e não depois das quatro opções. O mesmo
   vale para os usos, abaixo de "O uso da tela", e para os interesses, abaixo de "O interesse".
8. **"Ou use uma destas" (print 08):** volte com a linha de explicação do print e com a bolinha de escolha em cada frase.
9. **Histórico vazio:** troque "Abra um uso pra rever as datas e contar como foi." por "Quando você contar como foi, aparece aqui."
   A frase antiga só serve quando já há o que abrir.
10. **Histórico aberto e PDF "O que já fizeram":** cada observação em uma linha. Hoje elas vêm emendadas, com ponto e bolinha seguidos ("viu. · Voltou").

## 3. Textos

11. **Habilidade repetida.** Aparece "Raciocínio lógico e raciocínio". Quando uma habilidade contém a outra, mostre só a mais completa. Vale em
    "Exercita", "Treina", "Treino de hoje", histórico e PDF. Faça a regra em um lugar só, com teste.
12. **A semana que passou: os dados das fotos se contradizem.** Terça era "Jogar · Animais", ele não quis, e o texto diz "ele prefere jogar. O
    interesse continua avião". Quinta diz "A frase volta na segunda", e a segunda da semana nova traz outra frase. Esses textos estão escritos à mão em
    `packages/familia/tests/fixtures/plano-server.ts:226` e `:232`. Gere a foto com a montagem de verdade e acrescente um teste no members: para cada
    resposta, o que "Nesta semana" promete é o que a semana nova mostra (uso, interesse, hora, frase e tipo do dia).
13. **E-mail do lembrete (print 17).** Falta o começo de conversa:
    - "Oi, Mariana!", com o primeiro nome de quem recebe. Sem nome, só "Oi!".
    - Antes da frase, conforme o uso do dia: "Quando o Theo for ver um vídeo, fala assim:", "for jogar", "for conversar com alguém pela tela",
      "for pesquisar" ou "for criar". A partir de 12 anos, no dia corrido: "manda assim:".
    - No dia sem poder parar: "Hoje, deixe isto pronto pro Theo:". A pergunta da noite vai em outra linha, e não emendada com " · ".
    - Depois do botão: "Seu dia mudou? No plano, você troca a frase com um toque."
    - O cabeçalho da Família, como no print. "O Theo" e "a Sofia" seguem o pronome da ficha; sem pronome, use só o nome.
    - Fotografe com uma frase real do plano, em 360 e 1440 px, para os três tipos de dia.

## 4. Lembrete na staging

14. `PLAN_REMINDER_TEST_EMAIL` não está em `.railway/variables.ts`. Declare, na lista do members e com um comentário curto. A variável só pode ser
    criada no painel depois que essa declaração estiver na `staging` remota. Sem ela, nenhum lembrete sai na staging: diga isso no relatório. O
    endereço de teste quem dá é a pessoa responsável. Não invente um, e não escreva o endereço no repositório.

## 5. O que não é seu

No CI completo (execução 53200352087) também falharam, e não mexa neles:

- `typecheck-0`, `ci-sandbox` e o teste do `studio-runtime` no `ci-pacotes`: arquivo gerado dos Cenários 3D fora de dia, que já falha na `staging`.
- `studio-e2e-firefox`: testes do Estúdio, sem ligação com o plano.
- `multiplayer-mural-familia`: no WebKit, um arquivo da página não carregou (`ChunkLoadError`). Os outros navegadores passaram. Se repetir na
  próxima rodada, olhe de novo, porque essa página é da Família.

O `ci-pacotes` parou nessa falha e deixou de rodar "Validar a ferramenta de jogos e o catálogo da família" e "Conferir a arte compartilhada do
Jogo de Treino". Antes de integrar, atualize com a `staging` e confirme que esses dois rodaram e passaram.

## 6. Para terminar

- Atualize com a `staging` e confira a migration de novo: outra ferramenta e as atividades também estão criando migration. O `when` da sua precisa ser
  maior que o da última que já estiver lá, e o número não pode repetir.
- Os seis tamanhos nos dois navegadores, o CI focado e o CI completo, separando o que falhar por causa do plano.
- Integre na `staging`. **Não ligue o plano no curso de verdade, não publique curso ou aula e não mexa na produção.** Teste com um curso de teste.
- Depois meça na staging a abertura de "Hoje" três vezes. Se não der para medir, escreva "não medida" e o motivo.
- No relatório, em português simples: o que mudou, item por item, o que foi provado e o que ficou de fora, com as fotos novas.
