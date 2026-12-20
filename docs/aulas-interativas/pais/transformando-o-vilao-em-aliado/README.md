# Transformando o vilão em aliado

Minicurso gratuito **para pais e responsáveis**, com a Helena na câmera, em **Cursos para pais** na área dos pais do Kids. Refação de 18/11/2026: o curso passa a ser o conteúdo integral do encontro de 13/11/2026, na voz da Helena, organizado em sete aulas na mesma ordem em que foi apresentado.

**Vídeos atualizados em 27/11/2026:** Aula 1, Parte 2; Aula 2, Parte 4; Aula 3, Parte 3;
Aula 4, Parte 3; Aula 5, Parte 4; Aula 6, Parte 4; e Aula 7, Parte 3. Os arquivos corrigidos foram
publicados em staging e produção, com as capas originais reenviadas e ativadas, durações corrigidas
e legendas atuais anexadas às aulas. Consulte o [registro da atualização](troca-videos-2026-11-27.md),
o [comprovante técnico](troca-videos-2026-11-27.json), as [capas](capas-das-aulas/) e as
[transcrições atuais](transcricoes/2026-11-27/).

**Regra desta versão:** tudo o que foi dito no encontro está no curso, com os mesmos exemplos, argumentos e jeito de explicar. Saíram apenas as repetições, as perguntas a quem assistia ao vivo, a logística do encontro e a segunda oferta. A ordem foi corrigida onde o encontro se adiantou ou deixou uma promessa sem fechar; as correções estão listadas em Fontes. As explicações da psicóloga que participou do encontro viraram fala da Helena; os casos de consultório são contados como relatos da psicóloga que acompanha o André, sem nome. O detalhamento está em [Fontes](fontes.md).

O encerramento é uma atividade opcional em família, sem oferta comercial.

| Material | Arquivo |
| --- | --- |
| Título, descrições e organização | [Módulos](modulos.md) |
| Fonte, regra de adaptação e matriz de cobertura | [Fontes](fontes.md) |
| Consulta opcional | [Apostila](apostila.pdf) |

| Aula | Conteúdo | Roteiro | Importação no Admin |
| --- | --- | --- | --- |
| 1. O vilão que não dá para tirar | [Conteúdo](transformando-o-vilao-em-aliado-aula-1.md) | [Fala e produção](transformando-o-vilao-em-aliado-aula-1.roteiro.md) | [Manifesto](transformando-o-vilao-em-aliado-aula-1.manifesto.json) |
| 2. Assistir, jogar ou criar | [Conteúdo](transformando-o-vilao-em-aliado-aula-2.md) | [Fala e produção](transformando-o-vilao-em-aliado-aula-2.roteiro.md) | [Manifesto](transformando-o-vilao-em-aliado-aula-2.manifesto.json) |
| 3. De onde veio essa ideia e por onde começar | [Conteúdo](transformando-o-vilao-em-aliado-aula-3.md) | [Fala e produção](transformando-o-vilao-em-aliado-aula-3.roteiro.md) | [Manifesto](transformando-o-vilao-em-aliado-aula-3.manifesto.json) |
| 4. Programar não é um bicho de sete cabeças | [Conteúdo](transformando-o-vilao-em-aliado-aula-4.md) | [Fala e produção](transformando-o-vilao-em-aliado-aula-4.roteiro.md) | [Manifesto](transformando-o-vilao-em-aliado-aula-4.manifesto.json) |
| 5. Será que meu filho consegue? | [Conteúdo](transformando-o-vilao-em-aliado-aula-5.md) | [Fala e produção](transformando-o-vilao-em-aliado-aula-5.roteiro.md) | [Manifesto](transformando-o-vilao-em-aliado-aula-5.manifesto.json) |
| 6. Como nasce um jogo | [Conteúdo](transformando-o-vilao-em-aliado-aula-6.md) | [Fala e produção](transformando-o-vilao-em-aliado-aula-6.roteiro.md) | [Manifesto](transformando-o-vilao-em-aliado-aula-6.manifesto.json) |
| 7. Um plano para criar juntos | [Conteúdo](transformando-o-vilao-em-aliado-aula-7.md) | [Fala e produção](transformando-o-vilao-em-aliado-aula-7.roteiro.md) | [Manifesto](transformando-o-vilao-em-aliado-aula-7.manifesto.json) |

## Gravação e edição

- São **23 clipes**. Desde 19/11/2026 a voz é gerada no ElevenLabs e a apresentadora é o avatar da Helena (HeyGen), durante toda a aula. Cada roteiro traz a **Fala para ElevenLabs** com as tags de direção, e cada aula tem o seu `.elevenlabs.txt`: é abrir, selecionar tudo e colar. As partes vêm separadas por `[long pause]`.
- O `.elevenlabs.txt` é derivado do roteiro. Mudou a fala? Mude no `.roteiro.md` e gere o `.txt` de novo (o `validar-roteiros.py` recusa o arquivo desatualizado).
- O **Na tela** de cada parte cita trechos da fala e indica as imagens a inserir, que correspondem aos slides usados no encontro.
- Os **depoimentos são fixos**: os mesmos cortes exibidos no encontro entram no ponto marcado em cada roteiro, com a Helena apresentando e comentando. A transcrição de cada corte está no roteiro para localizar o arquivo. Identificar nome e vínculo de quem fala, distinguindo Débora, mãe do Bernardo, da filha da Helena.
- **Isabela:** a história e o corte estão na Aula 5. A autorização dada pela família foi para a apresentação; confirmar a autorização de nome e imagem para o curso antes de publicar.
- **Demonstração (Aula 6, Parte 2):** clipe só de captura de tela, com a fala por cima. A tela é gravada pelo robô do EdiAula no palco de gravação, no Estúdio da Aula 1 do Cadê (Parte 4: o jardim, Achados em zero e o Quando clicar ou tocar vazio), com os gestos no "Na tela" do roteiro, na mão da professora. Edição automática pelo fluxo `apps/ediaula/scripts/aula-automatica` do informach-apps (curso `vilao`).
- Na aula 7, usar conta de ensaio e o roteiro atualizado.

| Aula | Chave do clipe | Título da parte |
| --- | --- | --- |
| 1 | `video-a1-abertura` | O maior vilão dos pais |
| 1 | `video-a1-pergunta` | A pergunta que muda tudo |
| 2 | `video-a2-tres-usos` | Assistir, jogar ou criar |
| 2 | `video-a2-funcoes` | Função executiva e o exemplo do Lego |
| 2 | `video-a2-criar` | Criar em vez de só consumir |
| 2 | `video-a2-tempo` | Mais tempo de tela? |
| 3 | `video-a3-historia` | De onde veio tudo isso |
| 3 | `video-a3-reconhece` | Você reconhece o seu filho aqui? |
| 3 | `video-a3-mundo` | Entrar no mundo dele |
| 4 | `video-a4-blocos` | Programar não é um bicho de sete cabeças |
| 4 | `video-a4-passo` | Um passo a passo para chegar a um objetivo |
| 4 | `video-a4-olhar` | O que esse vai e volta treina |
| 5 | `video-a5-foco` | "Será que ele vai ter foco?" |
| 5 | `video-a5-dificil` | "Será que não vai ser difícil?" |
| 5 | `video-a5-escola` | Também ajuda na escola |
| 5 | `video-a5-feliz` | O que a gente mais deseja: que eles sejam felizes |
| 6 | `video-a6-ciclo` | O ciclo de criação de um jogo |
| 6 | `video-a6-demonstracao` | Uma regra de cada vez |
| 6 | `video-a6-causa` | Fui eu que causei isso |
| 6 | `video-a6-familia` | O assunto que abre a conversa |
| 7 | `video-a7-plataforma` | Você no controle |
| 7 | `video-a7-ferramentas` | O que tem na área da criança |
| 7 | `video-a7-plano` | Uma regra, duas tentativas |

As chaves de clipe mudaram em relação à versão de 17/11, porque as partes são outras. Nenhum vídeo havia sido gravado ou vinculado. Os manifestos listam as chaves antigas em `retireBlockKeys`.

## Publicação

1. No Admin, usar audiência Kids e **Para quem: Pais**, fora da Jornada, no formato gravado. O slug do curso foi mantido. Criar a sétima aula com o slug `transformando-o-vilao-em-aliado-aula-7`.
2. Atualizar títulos e descrições conforme [Módulos](modulos.md) e importar os sete manifestos.
3. Os vídeos estão como `plannedVideo`. Vincular as gravações novas.
4. O bloco `apostila` continua na Aula 1.
5. Retirar o bloco de resgate da Aula 7 e manter o certificado. Preservar os benefícios já concedidos.
6. Regravar os trechos alterados das aulas 1, 6 e 7, atualizar legendas e anexar a apostila revisada. Conferir a conclusão numa conta de teste antes de publicar. Manter os identificadores de curso e aulas.

## Página de divulgação

A página `/kids/vilao-em-aliado` usa a oferta principal existente. A compra avulsa de R$ 47 dá acesso permanente. A assinatura dá acesso durante a vigência. Para conceder uma cortesia, use uma campanha no Admin.

## Histórico anterior à revisão da Escola de Pais

## Estado desta entrega

Roteiros, resumos de aula e manifestos refeitos em 18/11/2026. Curso publicado em staging e produção em 21/11: sete aulas, 23 vídeos finalizados, incluindo a Aula 2 Parte 4, com as capas fornecidas. As sete aulas passaram na validação do serviço de autoria nos dois ambientes. As fontes Vimeo e os materiais privados são próprios de cada ambiente; os manifestos locais mantêm as chaves de autoria.

A página `/kids/vilao-em-aliado` está publicada nos dois funis, com campanha Kids `vilao-em-aliado`, entrega sem prazo somente do curso para pais e sem checkout. O endereço da página foi vinculado ao curso. A oferta operacional fica pausada para compra; o cadastro é gratuito pela campanha. Ver [registro da publicação](../../../operations/publicacao-vilao-em-aliado-2026-11-21.md).

**Tema visual (18/11/2026):** a ilustração da capa (a menina com o tablet e a sombra que aponta para os blocos e o jogo) define as cores do curso: roxo, lilás, rosa e amarelo, com o painel azul-marinho. A arte fica em `docs/aulas-interativas-tecnico/recursos/caderno-visual/arte/capa-transformando-o-vilao-em-aliado.jpg`, recortada da capa enviada pela dona (1049 px de largura; se houver o original maior, basta trocar o arquivo e gerar de novo).

**Apostila:** refeita em 18/11/2026 para espelhar as sete aulas e atualizada em 21/11 com a capa integral fornecida pelo responsável e uma página com o modelo do certificado. São 19 páginas, sem campos para preencher. A emissão do certificado na Aula 7 é independente da ativação do presente. O texto mora em `docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/caderno-conteudo.json`; as imagens fornecidas ficam no mesmo diretório, em `capa-apostila.png` e `certificado.png`. Para gerar o PDF, `bun docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/gerar-caderno.ts` (usa Chrome ou Edge no Windows, ou o Chromium do ambiente no Linux).

## Ajuste do certificado em 30/11/2026

Por orientação da responsável: carga horária de **2 horas**, **Júlio Felipe** assinando pela Informach e **Helena Oliveira** como ministrante, com a formação **Engenheira de software**. O fundo canônico certificado.png no diretório técnico foi substituído por uma composição no padrão visual aprovado de Frustrações, com tema próprio deste curso e área livre para dados e assinaturas. Geração da imagem remota pelo image_gen; PDF e renderização exclusivamente no GitHub. A apostila de19páginas continua como publicada e não foi regenerada nesta alteração.

Produção: **publicado e verificado**, carga2horas salva com controle de versão, assinaturas e fundo novos ativos. PDF remoto46533824241 aprovado e conferido visualmente; configuração do PDF idêntica à publicação. Demais conteúdos, inclusive o presente, ficaram idênticos. [Recibo](../../../qa/certificados-2026-11-30/vilao-producao.json). Staging aguarda código compatível da frente Famílias e Escolas em andamento; não restaurar o certificado antigo por importação enquanto essa reconciliação estiver pendente. [Plano e recibos](../../../plans/2026-11-30-certificados-producao.md).

Correção visual posterior em30/11: Helena e Dedé passam a seguir as referências oficiais hero.webp e dede-fala.webp; a tela à direita é adaptada da captura real farol-estudio-real.webp. Substituído somente o fundo do certificado em produção, preservando curso,2horas e assinaturas. A prévia canônica e o recibo acima já correspondem à nova publicação.
