/**
 * O nome do desenho como a Faísca LÊ (19/12/2026, canvas "Galeria do Pinta da Faísca"). O Pinta só
 * guarda letras sem acento, números e hífen (`normalizeAssetName`), e aos 5 e 6 anos
 * "meu-cenario-2" é ruído. Na tela o hífen vira espaço e o acento volta SÓ às palavras da própria
 * plataforma ("meu cenário 2", "céu com sol"); palavra escrita pela criança fica como está. O nome
 * guardado não muda.
 */

/** As palavras da plataforma com acento: os nomes que nascem e os dos modelos. */
const PALAVRAS_DA_PLATAFORMA: Readonly<Record<string, string>> = {
  cenario: 'cenário',
  ceu: 'céu',
  coracao: 'coração',
  aviao: 'avião',
  passaro: 'pássaro',
  lampada: 'lâmpada',
  robo: 'robô',
  heroi: 'herói',
  pecas: 'peças',
  chao: 'chão',
}

export function displayDrawingName(name: string): string {
  return name
    .split('-')
    .filter(Boolean)
    .map((palavra) => PALAVRAS_DA_PLATAFORMA[palavra] ?? palavra)
    .join(' ')
}
