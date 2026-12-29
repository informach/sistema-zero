---
status: pending
file: packages/auth/src/infrastructure/persistence/drizzle/adult-removal-finalization.repository.ts
line: 109
severity: high
author: codex
provider_ref: adult-removal-v2-integrated
---

# Recibo parcial não autoriza declarar remoção finalizada

Finalização verifica correlação/hash de dois recibos e apaga users, mas ignora
política e retained. Members ainda retém arquivos/criações/conversas; Hub
retém conteúdo público e estado sem classificação. Worker ativa por simples
presença de três credenciais e varre toda operação confirmada anterior.

Exigir política de execução qualificada com destino do que fica: preservação
comprovada de learner_profile não bloqueia; retenção adulta aprovada/anônima
precisa regra explícita; resíduo adulto/ambíguo não resolvido não pode produzir
finalized. Não implementar retained>0 cego. Presença de credenciais não é
homologação do protocolo. Default-off mitiga implantação enquanto a política
durável, as cercas e a limpeza são corrigidas; não resolve esta issue.

