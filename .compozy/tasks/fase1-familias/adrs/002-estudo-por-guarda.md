# ADR002 — estudo delegado por guarda atual

Escopo: P1-02. A etapa continua aberta até integrar leitores, admissão, exclusão, aferição, interface e suas provas. Não abrir outra frente para substituir a identidade infantil por um pagador.

## Decisão

O perfil continua único e conserva seu ID. O adulto que autoriza o aparelho é um usuário real com organize_activities vigente; pode ser acompanhante e não precisa ser proprietário financeiro. accountUserId da autorização de estudo identifica esse autorizador, não transfere compras, licenças, dívida ou propriedade do perfil. JWT/refresh da sessão delegada precisam conferir o grant, a permissão e a prova atuais, sem repetir belongsTo como autorização adicional que bloquearia o acompanhante.

Comandos parentais exigem a sessão atual do adulto e autenticação recente quando sensíveis; o ator não vem do corpo. Usar os leitores atuais do Auth e revalidar no efeito. A permanência da autorização infantil depende da guarda atual e do prazo do grant, não de manter o login do pai aberto. Retirada, expiração de prova ou troca de autorizador não ressuscitam uma sessão antiga.

Reconhecimento por cookie de aparelho é leitura privada. Não retornar toda a lista financeira como substituto da guarda; nomes só podem vir do contexto autorizado. Sem autorização viva pertinente, devolver lista vazia. O adaptador legado anterior à custódia explícita conserva o comportamento autorizado existente e nunca contorna histórico canônico de guarda.

## Trabalho desta etapa

O aparelho tem familyId durável; o cadastrador é snapshot histórico sem FK e não é autoridade universal. Dentro da família, mudar autorizador não muda o perfil nem o aparelho: encerra/arquiva o grant anterior e cria outro ID. O slot atual conserva o UNIQUE produtivo original; o arquivo terminal fica em tabela nova, sem participação na autenticação. Não substituir índice de tabela ativa para guardar histórico.

Esquecer o aparelho exige autoridade atual sobre todos os perfis associados, inclusive histórico; conserva o menor prazo de todos os fatos até a validação final. Recuperação mantém autoridade parental de regularização, mas suspende estudo, código e sessão. A implantação aditiva precede a ativação e as rotas públicas novas. Regras de convivência, rollback e provas estão em docs/implantacao/fase-1/dispositivos-estudo.md.

Primeiro, provar e integrar criação/lista/entrada/renovação para acompanhante e recusa após expiração/retirada. Depois, concluir a vinculação do aparelho à família durável e a gestão compartilhada de autorizações, preservando isolamento entre famílias e o histórico. A existência de SQL permissivo para acompanhante não equivale a aplicação pública integrada. Não fechar P1-02 no primeiro teste verde.

Leitores do perfil, irmãos e sessões, coerência de tokens e exclusão adulta também precisam usar suas autoridades próprias. Os direitos de conteúdo pertencem à P1-03: nenhuma sessão de identidade confere assinatura ou direito comercial por inferência. A nova oferta permanece fechada até a fase inteira ser qualificada.
