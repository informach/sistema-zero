/**
 * Lê a legenda (WebVTT) de um vídeo da aula e devolve o texto limpo em parágrafos (Mesa da
 * família, lote 4). A legenda é a que o Admin re-hospeda no R2 público (`captions[].url` do bloco
 * de vídeo). `null` = não deu para ler (endereço recusado, fora do ar, grande demais): a tela trata
 * como "sem transcrição" deste vídeo, nunca como erro da aula.
 */
export interface LessonCaptionsReader {
  paragraphs(url: string): Promise<string[] | null>
}
