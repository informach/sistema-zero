# Para pais

## Em preparação

[**Pensar também se treina**](pensar-tambem-se-treina/README.md) reúne oito aulas para responsáveis por crianças e adolescentes de 5 a 17 anos, com 22 clipes roteirizados, seis desafios opcionais, [versão de leitura](pensar-tambem-se-treina/leitura.md) e [apostila preenchível](pensar-tambem-se-treina/apostila.pdf). A [revisão de evidências](pensar-tambem-se-treina/fontes.md) distingue prática, manutenção e uso em outra tarefa. A edição de [homologação](../../qa/2026-12-20-catalogos-kids-familia.md) foi publicada em staging com o clipe de teste. A gravação final continua pendente.

Os dois cursos são independentes. Transformando o vilão em aliado continua no Mapa de habilidades. Pensar também se treina aprofunda o acompanhamento familiar. Ambos integram a Escola de Pais no Família, com compra avulsa, assinatura ou cortesia de campanha.

Para cursos de responsáveis sem modelos específicos, o [serviço de lembretes](../../../packages/members/src/application/renewal-reminder/send-course-reminders.service.ts) seleciona os [modelos gerais para pais](../../../packages/messaging/scripts/seed-templates.ts) de início, retomada e conclusão. Antes do lançamento, confira o título e o destino das três prévias com o perfil de responsável.

## Publicação da Escola de Pais

- Em staging, conferir a oferta principal de Transformando o vilão em aliado no próprio cadastro. Preservar identificador, endereço, vínculos e situação. O novo preço é R$ 47 com acesso permanente. Gravar os trechos revisados das aulas 1, 6 e 7, substituir a apostila e publicar o encerramento sem o benefício antigo.
- Conferir os preços de Pensar também se treina (R$ 97) e dos demais cursos (R$ 67). Validar materiais, vídeos, certificado, compra e acesso na conta de teste. Vincular a oferta de venda ao curso. Ativar rascunhos somente após aprovação editorial e comercial.
- Confirmar que os dois planos dão acesso às publicações e que o fim do plano preserva as compras individuais, o progresso e os certificados. Testar cortesias separadamente pelo link de campanha do Admin, com a validade combinada.
- O convite de sete dias aparece no Início do Família e depende de ativação pelo responsável. Não exige concluir curso, cadastrar cartão ou cancelar renovação.

## Acervo

[Pensamento computacional em família](computacao/README.md) reúne 21 aulas, situações de acompanhamento, um plano de prática e um simulado final para responsáveis.

[Educação financeira para pais e responsáveis](educacao-financeira/README.md): 14 aulas financeiras compartilhadas e seis aulas próprias de acompanhamento, com consulta ilustrada e 36 casos de mediação em três dificuldades.

O preparatório de **matemática olímpica** reúne cursos, bibliotecas interativas e materiais de apoio por perfil. [Abrir a preparação Canguru, OBMEP e Mirim](apoiar-a-preparacao-matematica/README.md).

Cursos feitos para os responsáveis, na área dos pais do Kids (**Cursos para pais**). No Admin, o curso tem audiência Kids e **Para quem: Pais**: fica fora da Jornada e do catálogo da criança, não dá XP nem moedas, é só gravado e não usa Estúdio nem Pinta (vídeo, texto, quiz, materiais e certificado funcionam).

| Curso | Aulas | Materiais e roteiros | Apostila |
| --- | --- | --- | --- |
| Transformando o vilão em aliado | 7 | [Abrir](transformando-o-vilao-em-aliado/README.md) | [PDF](transformando-o-vilao-em-aliado/apostila.pdf) |
| Como ajudar seu filho autista a lidar com frustrações e evitar crises (bônus, com a Vivianne Lima) | 5 | [Abrir](como-ajudar-seu-filho-autista-nas-frustracoes/README.md) | [PDF](como-ajudar-seu-filho-autista-nas-frustracoes/apostila.pdf) |
| Tecnologia para aprender a vida toda (com o Júlio, pedagogo) | 8 | [Abrir](tecnologia-para-aprender-a-vida-toda/README.md) | [PDF](tecnologia-para-aprender-a-vida-toda/apostila.pdf) |

Diferenças em relação aos cursos das crianças:

- **Voz e imagem (desde 19/11/2026):** a voz é gerada no ElevenLabs e a apresentadora é um avatar: o da Helena no Transformando o vilão em aliado e o da Vivianne Lima, psicóloga da Laopa, no curso bônus dela; e o do Júlio, pedagogo, no Tecnologia para aprender a vida toda. O roteiro traz **Fala para ElevenLabs**, com as tags de direção de [DIRETRIZES-VOZ-ELEVENLABS](../../aulas-interativas-tecnico/DIRETRIZES-VOZ-ELEVENLABS.md), e cada aula tem o `.elevenlabs.txt` para copiar e colar. O `validar-roteiros.py` aplica a mesma régua dos cursos das crianças. Não há falas de personagens nem `.edicao.json`.
- **Texto na página:** curso para pais pode usar texto (`rich_text`), porque o público é adulto.
- **Material:** a apostila do curso segue a [Receita do Passo a passo do projeto](../../aulas-interativas-tecnico/recursos/caderno-visual/README.md), com o nome "Apostila do curso".
- **Transformando o vilão em aliado, refação de 18/11/2026:** o conteúdo integral do encontro de 13/11/2026 na voz da Helena, em sete aulas, sem tarefas ou quizzes. Os depoimentos exibidos no encontro entram fixos na edição. A última aula propõe uma experiência em casa e encerra com o certificado.
- **Como ajudar seu filho autista a lidar com frustrações e evitar crises (19/11/2026):** curso bônus apresentado pela Vivianne Lima, psicóloga da Laopa, em cinco aulas. Segue os slides que ela preparou, enriquecidos pelo material em que ela se inspirou, na voz dela. Termina com certificado e sem oferta. Tem apostila de consulta, com capa e cores próprias.
- **Tecnologia para aprender a vida toda (04/12/2026):** curso apresentado pelo Júlio, pedagogo, em oito aulas e 22 partes, a partir do documento baseado no relatório da UNESCO *Reimaginando nossos futuros juntos*, com a didática do curso da Vivianne. Cada aula tem atividade para casa e resumo; seis aulas têm um desafio rápido (quiz) opcional, fora da conclusão. Termina com certificado e sem oferta. Exemplos de desenho e jogos usam a plataforma de leve. Autoria local; conferência do Júlio, voz, vídeos e publicação pendentes.
