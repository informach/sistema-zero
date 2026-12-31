# Recado para o Codex: a ferramenta abre quando a pessoa conclui uma aula

Regra nova, decidida em 31/12/2026. Entra **nesta mesma entrega** do “Criar um jogo” (branch `qa/criar-um-jogo`), antes de integrar na
staging. Onde este recado diverge do pedido original, vale este.

## O motivo

A gente vende o curso, e a ferramenta é um **bônus de quem faz o curso**. Se ela já vem aberta, a pessoa pega a ferramenta e não faz as aulas.
Então cada ferramenta passa a abrir quando a pessoa **conclui uma aula**, escolhida no admin. No curso “Transformando o vilão em aliado”, o
“Criar um jogo” abre quando ela conclui a aula 5.

Os prints estão em `Downloads\Liberar as ferramentas - prints para o Codex`. Eles mostram as quatro ferramentas, porque são o desenho final. Na sua
entrega aparece só a que existe.

## O que muda no pedido original

- “Não mostre cartão desligado para o aluno”: agora a ferramenta que existe e ainda não abriu **aparece fechada**, com o nome da aula que libera.
  Continua valendo não mostrar ferramenta que ainda não foi programada.
- “Pra abrir quando quiser. Ela já sabe o que você contou nas aulas.”: essa frase só aparece quando todas já abriram.

## 1. No admin, aba “Ferramentas” (prints 9 e 10)

- Ferramenta ligada ganha um campo: **“Libera ao concluir”**. É uma lista com as aulas do curso, na ordem (“Aula 5 · Quando ele quer jogar”), e a
  primeira opção é **“Desde o começo do curso”**. É a única condição: não crie data, nota, porcentagem nem combinação de aulas.
- O campo é obrigatório na ferramenta ligada. Ao ligar, sugira a primeira aula em que ela já tem tudo o que precisa. Se não houver uma, deixe
  “Escolha uma aula” e peça a escolha ao salvar.
- O verificador passa a comparar com essa aula:
  - tudo chega antes: “Quando abrir, já tem tudo o que precisa”;
  - a informação só é perguntada depois: “Uma informação chega depois”, e na linha dela, “Só depois de a ferramenta abrir”;
  - ninguém pergunta: “Falta uma informação”, como já está;
  - mais de um problema: “Confira 2 informações”;
  - a atividade que pergunta não conta para concluir a aula dela: escreva “opcional” ao lado. Se for só isso, o título é “Quem fez as atividades
    já chega com tudo”.
- Avise também, na aba e em “Revisar e publicar”, quando a aula escolhida não está publicada ou foi arquivada. **Os avisos nunca impedem de salvar
  nem de publicar.**
- Na coluna da direita entram os cartões “Antes de abrir”, “Depois de abrir” e “Sem esperar uma aula”. “As aulas deste curso” diz se elas abrem uma de cada
  vez, lendo a opção que já existe no curso (`sequentialLock`).
- A prévia mostra um exemplo com ferramenta aberta e fechada.

## 2. Na página do curso, na Família (prints 1 a 4)

- **Aberta:** como você já fez.
- **Fechada:** desenho em cinza com um cadeado, nome, texto curto e “**Abre quando você concluir a aula 5.**”. Continua bem legível, porque é ela que dá vontade de
  chegar lá. Não use visual de erro nem de botão desligado.
- Só a **próxima a abrir** mostra quantas aulas faltam (“Faltam 3 aulas.”, “Falta 1 aula.”) e o botão “Continuar o curso”, que leva para a aula em que a pessoa parou.
  Para quem ainda não começou, o botão é “Começar a aula 1”. Se as aulas do curso não abrem em ordem, não mostre a contagem, e o botão leva
  direto para a aula que libera.
- A frase embaixo do título:

| Situação | Frase |
|---|---|
| Uma ferramenta, fechada | É um bônus do curso. Você libera conforme conclui as aulas. |
| Várias, nenhuma aberta | São um bônus do curso. Você libera cada uma conforme conclui as aulas. |
| Uma aberta, várias fechadas | Uma já abriu. As outras você libera conforme conclui as aulas. |
| Várias abertas, várias fechadas | Duas já abriram. As outras você libera conforme conclui as aulas. |
| Falta só uma | Três já abriram. A outra você libera conforme conclui as aulas. |
| Todas abertas | as frases de hoje |

- O botão com o nome do filho continua aparecendo só quando há filho cadastrado.

## 3. Na hora em que abre (prints 5 e 6)

- A Família já mostra uma comemoração quando a pessoa conclui a aula: `LessonCelebration`, em `packages/member-shell`. O presente entra **dentro dela**, sem abrir outra
  janela: “Você liberou uma ferramenta”, o desenho, o nome, o texto curto e o botão **“Abrir agora”**. O botão principal continua sendo “Próxima aula”.
- Na última aula do curso não tem próxima. Aí o botão principal é o da ferramenta, e “Voltar ao curso” vem embaixo.
- Se a mesma aula libera duas ferramentas, elas aparecem juntas, uma embaixo da outra.
- A resposta de concluir a aula já traz as ferramentas que aquela aula libera. A tela não adivinha. Se a internet falhar e a pessoa tocar de novo em “Concluir aula”, a comemoração
  mostra a ferramenta do mesmo jeito.
- O cartão deixa a caixa mais alta. Em celular pequeno e com letra maior, a caixa rola por dentro, e todos os botões continuam ao alcance.
- O Kids usa o mesmo componente: sem ferramenta na resposta, ele fica exatamente como hoje.

## 4. Quem tenta abrir antes (prints 7 e 8)

- O endereço `/cursos/<curso>/ferramentas/criar-um-jogo`, com a ferramenta ainda fechada, mostra “‘Criar um jogo’ ainda não abriu”, a aula que libera, quantas aulas faltam e “Continuar o
  curso”. É o mesmo formato do aviso de aula bloqueada (`LockedNotice`).
- Ferramenta desligada ou curso sem acesso continuam com a resposta de página que não existe.

## 5. No servidor

- **Quem decide é o servidor.** Ele olha a conclusão de aula que já guarda (`lesson_completions`). Hoje `CourseToolService.access` só confere se a ferramenta está ligada. Passe a recusar
  `save` e `drop` com a ferramenta fechada, com 423, como já acontece com aula e parte bloqueadas. A leitura do curso devolve, para cada ferramenta ligada, se está aberta e qual aula libera.
- **O comando `activity` continua funcionando com a ferramenta fechada.** É assim que as respostas das aulas ficam guardadas até ela abrir.
- **Depois de aberta, não fecha mais.** Registre a liberação por conta e por curso, na mesma gravação que conclui a aula. Trocar a aula no admin, desligar e ligar de novo, ou acrescentar outro filho não fecha
  o que já abriu. Apagar um filho ou um jogo também não.
- **Vale para trás.** Quem já tinha concluído a aula quando a ferramenta foi ligada encontra ela aberta.
- **Ninguém fica preso.** Se a aula escolhida foi arquivada ou não está publicada, a ferramenta fica aberta para o aluno, e o admin avisa.
- A liberação é da pessoa, não do filho. Vale igual para quem comprou só o curso e para quem assina a Família. Se a pessoa perde o acesso ao curso, perde a ferramenta junto,
  como hoje. Exclusão de conta apaga o registro da liberação.
- A equipe interna, que não tem trava nas aulas, também não tem cadeado nas ferramentas.

### Onde guardar a aula escolhida

- Em `courses.course_tools`, por ferramenta: o identificador da aula, ou nada para “Desde o começo do curso”. Hoje `configSchema` guarda só a lista `enabled`. Como isso ainda não está na staging, mude o
  formato sem criar compatibilidade com o anterior.
- O identificador da aula **muda** quando o curso é duplicado e quando ele passa de um ambiente para outro. Troque pelo da aula nova nos dois casos:
  - ao duplicar, em `content-admin.repository.ts`, que já tem o `lessonIdMap` e hoje copia `courseTools` como está;
  - ao publicar em outro ambiente, em `course-sync.ts`, que já faz isso com `requiredLessonIds`.
- Leve o campo também para `course-publication-source.dtos.ts`, os DTOs do curso e as visões do admin e do aluno.

## 6. A atividade que alimenta a ferramenta pode contar para concluir a aula

O “Criar um jogo” usa os interesses marcados na aula 1 e a pergunta da aula 2. A gente quer que essas duas atividades contem para concluir a aula. Hoje a plataforma recusa: `sectionCompletionIssues`, em
`packages/core/src/learning/section-progression.ts`, só aceita uma “Exploração interativa” em HTML quando ela tem uma resposta corrigida no servidor.

- Aceite também quando a atividade tem **“O que esta atividade recolhe”** preenchido. O critério é a participação que ela já sinaliza (`participated`).
- Quem responde “ainda não sei” também conclui a aula. Depois, a ferramenta pergunta o que faltou.
- Atividade em HTML que não recolhe nada continua com a regra de hoje.
- Só abra essa possibilidade. **Não mexa nas aulas nem nos manifestos do curso**: as atividades novas vêm em outro pedido, e a marcação entra com elas. Até lá, a ferramenta pergunta o que faltar, como você já fez.

## 7. Testes

- Fechada, com a aula por concluir. Aberta logo depois de concluir. Aberta para quem já tinha concluído antes de ligar.
- Trocar a aula no admin depois de aberta, desligar e ligar de novo, acrescentar e apagar filho: continua aberta.
- Endereço direto e chamada direta à API com a ferramenta fechada: recusa. O comando `activity` nesse momento: grava.
- Aula escolhida arquivada ou fora do ar: aberta, com aviso no admin.
- Duplicar o curso e publicar em outro ambiente: a aula escolhida aponta para a aula nova.
- Curso com as aulas em ordem e sem ordem. “Desde o começo do curso”. Curso sem ferramenta ligada: igual a hoje.
- Comemoração com e sem ferramenta, com duas, na última aula, no celular e com letra maior. Kids sem mudança.
- Conclusão de aula com atividade que recolhe, sem ela feita (não conclui), feita, e com “ainda não sei” (conclui).
- Teclado e leitor de tela: o cartão fechado diz o nome, que está fechado e qual aula libera.

No fim, me conte o que mudou, o que foi testado e o que ficou para depois. Atualize os prints do admin, da página do curso e da comemoração com a tela real.
