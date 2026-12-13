# Anotação: envio único e leitura que respeita a edição atual

A reprodução DOM com o componente e o sessionFetch reais falhou em dois casos:
editar durante o PUT retirava o estado saving e reabria o botão para um segundo
envio; apagar o texto enquanto o GET estava pendente permitia que a frase antiga
voltasse depois. Isso pode perder a intenção mais recente da pessoa.

O formulário agora separa a operação pendente do estado de confirmação, mantém
um bloqueio síncrono de envio e acompanha a revisão local da edição. Editar não
libera um segundo PUT. A conclusão de uma gravação anterior não apresenta o novo
texto como salvo; uma leitura anterior não substitui uma edição posterior.
O começo de uma gravação também invalida a leitura anterior. Não há fila de
gravações, retry automático, outro endpoint ou persistência duplicada.

O botão de voz já oferece onBusyChange e documenta que o formulário deve esperar
a transcrição. A anotação agora conecta esse contrato e impede salvar enquanto
a fala ainda vira texto; também impede começar outra gravação durante o PUT.

Os dois controles DOM passaram após a correção. Com os dois testes anteriores
de Texto maior:4casos/20asserts, sem banco ou navegador pesado local. O transporte
HTTP é explicitamente substituído; não é evidência de Auth ou staging. Lint e
diffcheck passaram. A correção ainda precisa entrar na próxima qualificação
completa e implantação; não altera o escopo account-only pendente de F08.
