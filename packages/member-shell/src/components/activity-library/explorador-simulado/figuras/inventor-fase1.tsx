import type { ReactNode } from 'react'
import type { Valores } from './formas'

/**
 * Os desenhos da prova OBMEP 1 · 1ª fase do Inventor (canvas revisado), todos numa área de
 * 520 × 300, no traço do protótipo. Cada desenho é de uma questão só e mostra só o que o enunciado
 * já diz (os números estão no próprio desenho; os valores do conteúdo ficam vazios).
 *
 * `in-barras`, `in-notas` e `in-falas` são da primeira versão publicada, com Ana, Beto, Lia, Bia e Caio
 * também no enunciado: ficam assim para as tentativas dela. A versão de hoje usa `coe-murais`,
 * `inb-colunas` e `ine-ilha`, que recebem os nomes da questão.
 */

function BarrasFracao(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <text
        x="20"
        y="46"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        Ana comeu ⅔ desta barra
      </text>
      <rect
        x="20"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="60"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="100"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="140"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="180"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="220"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="260"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="300"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="340"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="380"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="420"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="460"
        y="60"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="20"
        y="60"
        width="480"
        height="70"
        rx="6"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="4"
      ></rect>
      <path d="M180 52 L180 138" stroke="#1b5cf3" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M340 52 L340 138" stroke="#1b5cf3" strokeWidth="6" strokeLinecap="round"></path>
      <text
        x="20"
        y="176"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        Beto comeu ¾ desta barra
      </text>
      <rect
        x="20"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="60"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="100"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="140"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="180"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="220"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="260"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="300"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="340"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="380"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="420"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="460"
        y="190"
        width="40"
        height="70"
        rx="0"
        fill="#fff"
        stroke="#9aa6be"
        strokeWidth="2"
      ></rect>
      <rect
        x="20"
        y="190"
        width="480"
        height="70"
        rx="6"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="4"
      ></rect>
      <path d="M140 182 L140 268" stroke="#6d3bf5" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M260 182 L260 268" stroke="#6d3bf5" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M380 182 L380 268" stroke="#6d3bf5" strokeWidth="6" strokeLinecap="round"></path>
      <text
        x="260"
        y="292"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        duas barras iguais, de 12 quadradinhos
      </text>
    </>
  )
}

function EtiquetaDesconto(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M30 70 H320 L390 160 L320 250 H30 Z"
        fill="#fff7d6"
        stroke="#0f1a33"
        strokeWidth="4"
        strokeLinejoin="round"
      ></path>
      <circle cx="330" cy="160" r="12" fill="#fff" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="60"
        y="124"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="30"
        fill="#0f1a33"
      >
        Camiseta
      </text>
      <text
        x="60"
        y="200"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="64"
        fill="#0f1a33"
      >
        R$ 80
      </text>
      <circle cx="438" cy="96" r="66" fill="#f368a6" stroke="#0f1a33" strokeWidth="4"></circle>
      <text
        x="438"
        y="96"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#fff"
      >
        −15%
      </text>
      <text
        x="438"
        y="126"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#fff"
      >
        na promoção
      </text>
      <text
        x="438"
        y="238"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        desconto
      </text>
      <text
        x="438"
        y="264"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        sobre o preço
      </text>
    </>
  )
}

function Termometro(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x="120"
        y="20"
        width="56"
        height="250"
        rx="28"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      ></rect>
      <circle cx="148" cy="262" r="26" fill="#ef4444" stroke="#0f1a33" strokeWidth="4"></circle>
      <path d="M176 250 L196 250" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <text
        x="206"
        y="257"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        −10
      </text>
      <path d="M176 239 L186 239" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 228 L186 228" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 217 L186 217" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 206 L186 206" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 195 L196 195" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <text
        x="206"
        y="202"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        −5
      </text>
      <path d="M176 184 L186 184" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 173 L186 173" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 162 L186 162" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 151 L186 151" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 140 L196 140" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <text
        x="206"
        y="147"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        0
      </text>
      <path d="M176 129 L186 129" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 118 L186 118" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 107 L186 107" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 96 L186 96" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 85 L196 85" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <text
        x="206"
        y="92"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        5
      </text>
      <path d="M176 74 L186 74" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 63 L186 63" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 52 L186 52" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 41 L186 41" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M176 30 L196 30" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <text
        x="206"
        y="37"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        10
      </text>
      <rect x="138" y="173" width="20" height="89" fill="#ef4444"></rect>
      <path d="M80 173 L136 173" stroke="#1b5cf3" strokeWidth="4" strokeLinecap="round"></path>
      <text
        x="74"
        y="181"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        manhã
      </text>
      <text
        x="260"
        y="60"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        De manhã: −3 °C
      </text>
      <text
        x="260"
        y="120"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        À tarde: subiu 8 graus
      </text>
      <text
        x="260"
        y="170"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        À noite: caiu 6 graus
      </text>
      <rect
        x="260"
        y="206"
        width="220"
        height="56"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="370"
        y="244"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        à noite: ?
      </text>
    </>
  )
}

function PlanoPontos(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <path d="M40 262 L40 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M78 262 L78 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M116 262 L116 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M154 262 L154 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M192 262 L192 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M230 262 L230 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M268 262 L268 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M306 262 L306 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M344 262 L344 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M40 262 L344 262" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M40 224 L344 224" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M40 186 L344 186" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M40 148 L344 148" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M40 110 L344 110" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M40 72 L344 72" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M40 34 L344 34" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M40 262 L354 262" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M40 262 L40 24" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <text
        x="40"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        0
      </text>
      <text
        x="78"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        1
      </text>
      <text
        x="116"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        2
      </text>
      <text
        x="154"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        3
      </text>
      <text
        x="192"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        4
      </text>
      <text
        x="230"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        5
      </text>
      <text
        x="268"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        6
      </text>
      <text
        x="306"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        7
      </text>
      <text
        x="344"
        y="288"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        8
      </text>
      <text
        x="26"
        y="230"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        1
      </text>
      <text
        x="26"
        y="192"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        2
      </text>
      <text
        x="26"
        y="154"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        3
      </text>
      <text
        x="26"
        y="116"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        4
      </text>
      <text
        x="26"
        y="78"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        5
      </text>
      <text
        x="26"
        y="40"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        6
      </text>
      <circle cx="78" cy="224" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="94"
        y="214"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        A
      </text>
      <circle cx="268" cy="224" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="284"
        y="214"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        B
      </text>
      <circle cx="268" cy="110" r="9" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="284"
        y="100"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        C
      </text>
      <text
        x="400"
        y="40"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        A = (1, 1)
      </text>
      <text
        x="400"
        y="70"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        B = (6, 1)
      </text>
      <text
        x="400"
        y="100"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        C = (6, 4)
      </text>
      <text
        x="400"
        y="140"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        D = ?
      </text>
    </>
  )
}

function PadraoL(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <circle cx="30" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="30" cy="174" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="56" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <text
        x="43"
        y="240"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        1ª: 3
      </text>
      <circle cx="120" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="120" cy="174" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="120" cy="148" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="146" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="172" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <text
        x="146"
        y="240"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        2ª: 5
      </text>
      <circle cx="240" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="240" cy="174" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="240" cy="148" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="240" cy="122" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="266" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="292" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="318" cy="200" r="9" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <text
        x="279"
        y="240"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        3ª: 7
      </text>
      <text
        x="380"
        y="180"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="48"
        fill="#46536e"
      >
        …
      </text>
      <rect
        x="300"
        y="254"
        width="210"
        height="40"
        rx="12"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="405"
        y="282"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        41 bolinhas: ?
      </text>
      <text
        x="20"
        y="30"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        cada figura ganha 2 bolinhas
      </text>
    </>
  )
}

function MapaEscala(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x="10"
        y="10"
        width="500"
        height="280"
        rx="18"
        fill="#eef7ea"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <path
        d="M60 230 C120 120 200 260 260 150 S380 60 450 90"
        fill="none"
        stroke="#f97316"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray="2 12"
      ></path>
      <circle cx="60" cy="230" r="10" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="450" cy="90" r="10" fill="#2fbf71" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="150"
        y="48"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        trilha: 7 cm no mapa
      </text>
      <path d="M40 266 L120 266" stroke="#0f1a33" strokeWidth="5" strokeLinecap="round"></path>
      <path d="M40 258 L40 274" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M120 258 L120 274" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <text
        x="132"
        y="274"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        2 cm no mapa = 5 km
      </text>
    </>
  )
}

function RodaSemana(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <circle cx="170" cy="40" r="30" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="170"
        y="47"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#fff"
      >
        seg
      </text>
      <circle cx="256" cy="81" r="30" fill="#fff" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="256"
        y="88"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        ter
      </text>
      <circle cx="277" cy="174" r="30" fill="#fff" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="277"
        y="181"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        qua
      </text>
      <circle cx="218" cy="249" r="30" fill="#fff" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="218"
        y="256"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        qui
      </text>
      <circle cx="122" cy="249" r="30" fill="#fff" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="122"
        y="256"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        sex
      </text>
      <circle cx="63" cy="174" r="30" fill="#fff" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="63"
        y="181"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        sáb
      </text>
      <circle cx="84" cy="81" r="30" fill="#fff" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="84"
        y="88"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        dom
      </text>
      <text
        x="170"
        y="146"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        hoje:
      </text>
      <text
        x="170"
        y="172"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#1b5cf3"
      >
        segunda
      </text>
      <text
        x="400"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#46536e"
      >
        daqui a
      </text>
      <text
        x="400"
        y="172"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="44"
        fill="#0f1a33"
      >
        100 dias
      </text>
      <text
        x="400"
        y="214"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        que dia será?
      </text>
    </>
  )
}

function TrianguloReto(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M60 250 L460 250 L60 40 Z"
        fill="#e9defd"
        stroke="#0f1a33"
        strokeWidth="4"
        strokeLinejoin="round"
      ></path>
      <rect
        x="60"
        y="222"
        width="28"
        height="28"
        rx="0"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="110"
        y="214"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        90°
      </text>
      <path d="M400 250 A60 60 0 0 1 406 222" fill="none" stroke="#1b5cf3" strokeWidth="4"></path>
      <text
        x="360"
        y="236"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        ?
      </text>
      <path d="M60 92 A52 52 0 0 0 104 64" fill="none" stroke="#f368a6" strokeWidth="4"></path>
      <text
        x="72"
        y="150"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#b0145e"
      >
        o dobro de ?
      </text>
      <text
        x="400"
        y="60"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        um triângulo
      </text>
      <text
        x="400"
        y="88"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        com um ângulo reto
      </text>
    </>
  )
}

function NotasLia(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <text
        x="14"
        y="26"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        Notas de Lia
      </text>
      <path d="M60 258.0 L500 258.0" stroke="#e3e8f0" strokeWidth="2" strokeLinecap="round"></path>
      <text
        x="50"
        y="264.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        0
      </text>
      <path d="M60 214.0 L500 214.0" stroke="#e3e8f0" strokeWidth="2" strokeLinecap="round"></path>
      <text
        x="50"
        y="220.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        2
      </text>
      <path d="M60 170.0 L500 170.0" stroke="#e3e8f0" strokeWidth="2" strokeLinecap="round"></path>
      <text
        x="50"
        y="176.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        4
      </text>
      <path d="M60 126.0 L500 126.0" stroke="#e3e8f0" strokeWidth="2" strokeLinecap="round"></path>
      <text
        x="50"
        y="132.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        6
      </text>
      <path d="M60 82.0 L500 82.0" stroke="#e3e8f0" strokeWidth="2" strokeLinecap="round"></path>
      <text
        x="50"
        y="88.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        8
      </text>
      <path d="M60 38.0 L500 38.0" stroke="#e3e8f0" strokeWidth="2" strokeLinecap="round"></path>
      <text
        x="50"
        y="44.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="16"
        fill="#46536e"
      >
        10
      </text>
      <rect
        x="84"
        y="126"
        width="56"
        height="132"
        rx="6"
        fill="#1b5cf3"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="112"
        y="284"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        1ª
      </text>
      <text
        x="112"
        y="118.0"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        6
      </text>
      <rect
        x="170"
        y="82"
        width="56"
        height="176"
        rx="6"
        fill="#1b5cf3"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="198"
        y="284"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        2ª
      </text>
      <text
        x="198"
        y="74.0"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        8
      </text>
      <rect
        x="256"
        y="104"
        width="56"
        height="154"
        rx="6"
        fill="#1b5cf3"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="284"
        y="284"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        3ª
      </text>
      <text
        x="284"
        y="96.0"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        7
      </text>
      <rect
        x="342"
        y="60"
        width="56"
        height="198"
        rx="6"
        fill="#1b5cf3"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="370"
        y="284"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#0f1a33"
      >
        4ª
      </text>
      <text
        x="370"
        y="52.0"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        9
      </text>
      <rect
        x="428"
        y="98"
        width="56"
        height="160"
        rx="6"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="3"
        strokeDasharray="8 6"
      ></rect>
      <text
        x="456"
        y="88"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="456"
        y="284"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        5ª
      </text>
      <path
        d="M60 82.0 L500 82.0"
        stroke="#f368a6"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="10 7"
      ></path>
      <text
        x="500"
        y="74.0"
        textAnchor="end"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#b0145e"
      >
        média 8
      </text>
      <path d="M60 30 L60 258" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <path d="M60 258 L500 258" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
    </>
  )
}

function TrianguloMalha(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <path d="M120 250 L120 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M160 250 L160 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M200 250 L200 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M240 250 L240 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M280 250 L280 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M320 250 L320 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M360 250 L360 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M400 250 L400 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M120 250 L400 250" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M120 210 L400 210" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M120 170 L400 170" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M120 130 L400 130" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M120 90 L400 90" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <path d="M120 50 L400 50" stroke="#d6deea" strokeWidth="2" strokeLinecap="round"></path>
      <polygon
        points="120 250 360 250 200 90"
        fill="#c4d5fb"
        fillOpacity=".8"
        stroke="#0f1a33"
        strokeWidth="4"
        strokeLinejoin="round"
      ></polygon>
      <rect
        x="18"
        y="120"
        width="40"
        height="40"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="2"
      ></rect>
      <text
        x="38"
        y="184"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        1 cm²
      </text>
    </>
  )
}

function DuasBalancas(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <path d="M132 70 L132 230" stroke="#0f1a33" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M82 240 L182 240" stroke="#0f1a33" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M60 80 L204 80" stroke="#0f1a33" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M60 80 L20 150" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M60 80 L100 150" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M8 150 H112 Q60 178 8 150Z" fill="#fde7c4" stroke="#0f1a33" strokeWidth="3"></path>
      <path d="M204 80 L164 150" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M204 80 L244 150" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path
        d="M152 150 H256 Q204 178 152 150Z"
        fill="#fde7c4"
        stroke="#0f1a33"
        strokeWidth="3"
      ></path>
      <circle cx="44" cy="134" r="14" fill="#ef4444" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <path d="M44 120 l3 -6" stroke="#0b7a54" strokeWidth="3"></path>
      <circle cx="76" cy="134" r="14" fill="#ef4444" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <path d="M76 120 l3 -6" stroke="#0b7a54" strokeWidth="3"></path>
      <circle cx="172" cy="134" r="14" fill="#f97316" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="204" cy="134" r="14" fill="#f97316" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <circle cx="236" cy="134" r="14" fill="#f97316" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <text
        x="132"
        y="280"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        balança 1
      </text>
      <path d="M388 70 L388 230" stroke="#0f1a33" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M338 240 L438 240" stroke="#0f1a33" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M316 80 L460 80" stroke="#0f1a33" strokeWidth="6" strokeLinecap="round"></path>
      <path d="M316 80 L276 150" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M316 80 L356 150" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path
        d="M264 150 H368 Q316 178 264 150Z"
        fill="#fde7c4"
        stroke="#0f1a33"
        strokeWidth="3"
      ></path>
      <path d="M460 80 L420 150" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path d="M460 80 L500 150" stroke="#0f1a33" strokeWidth="2.5" strokeLinecap="round"></path>
      <path
        d="M408 150 H512 Q460 178 408 150Z"
        fill="#fde7c4"
        stroke="#0f1a33"
        strokeWidth="3"
      ></path>
      <circle cx="300" cy="134" r="14" fill="#ef4444" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <path d="M300 120 l3 -6" stroke="#0b7a54" strokeWidth="3"></path>
      <circle cx="332" cy="134" r="14" fill="#f97316" stroke="#0f1a33" strokeWidth="2.5"></circle>
      <rect
        x="438"
        y="118"
        width="44"
        height="30"
        rx="6"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="2.5"
      ></rect>
      <text
        x="460"
        y="140"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#0f1a33"
      >
        250 g
      </text>
      <text
        x="388"
        y="280"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        balança 2
      </text>
    </>
  )
}

function Lanche(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <text
        x="90"
        y="30"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        pão
      </text>
      <rect
        x="20"
        y="46"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#ffc02e"
        strokeWidth="3"
      ></rect>
      <text
        x="90"
        y="76"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        francês
      </text>
      <rect
        x="20"
        y="102"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#ffc02e"
        strokeWidth="3"
      ></rect>
      <text
        x="90"
        y="132"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        integral
      </text>
      <text
        x="260"
        y="30"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        recheio
      </text>
      <rect
        x="190"
        y="46"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#f368a6"
        strokeWidth="3"
      ></rect>
      <text
        x="260"
        y="76"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        queijo
      </text>
      <rect
        x="190"
        y="102"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#f368a6"
        strokeWidth="3"
      ></rect>
      <text
        x="260"
        y="132"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        frango
      </text>
      <rect
        x="190"
        y="158"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#f368a6"
        strokeWidth="3"
      ></rect>
      <text
        x="260"
        y="188"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        atum
      </text>
      <text
        x="430"
        y="30"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        suco
      </text>
      <rect
        x="360"
        y="46"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#2fbf71"
        strokeWidth="3"
      ></rect>
      <text
        x="430"
        y="76"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        uva
      </text>
      <rect
        x="360"
        y="102"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#2fbf71"
        strokeWidth="3"
      ></rect>
      <text
        x="430"
        y="132"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        laranja
      </text>
      <rect
        x="360"
        y="158"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#2fbf71"
        strokeWidth="3"
      ></rect>
      <text
        x="430"
        y="188"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        caju
      </text>
      <rect
        x="360"
        y="214"
        width="140"
        height="44"
        rx="12"
        fill="#fff"
        stroke="#2fbf71"
        strokeWidth="3"
      ></rect>
      <text
        x="430"
        y="244"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#0f1a33"
      >
        manga
      </text>
      <path d="M162 124 L188 180" stroke="#cf3f36" strokeWidth="5" strokeLinecap="round"></path>
      <circle cx="175" cy="152" r="13" fill="#fff" stroke="#cf3f36" strokeWidth="3"></circle>
      <text
        x="175"
        y="160"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#cf3f36"
      >
        ✕
      </text>
      <text
        x="260"
        y="292"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#962620"
      >
        pão integral não combina com atum
      </text>
    </>
  )
}

function Urna(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M110 70 H290 L270 270 H130 Z"
        fill="#eef3fb"
        stroke="#0f1a33"
        strokeWidth="4"
        strokeLinejoin="round"
      ></path>
      <circle cx="150" cy="230" r="17" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="190" cy="230" r="17" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="230" cy="230" r="17" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="170" cy="190" r="17" fill="#ef4444" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="210" cy="190" r="17" fill="#ef4444" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="250" cy="190" r="17" fill="#ef4444" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="190" cy="150" r="17" fill="#ef4444" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="230" cy="150" r="17" fill="#ef4444" stroke="#0f1a33" strokeWidth="3"></circle>
      <circle cx="340" cy="110" r="14" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="364"
        y="118"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        3 azuis
      </text>
      <circle cx="340" cy="160" r="14" fill="#ef4444" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="364"
        y="168"
        textAnchor="start"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#0f1a33"
      >
        5 vermelhas
      </text>
      <rect
        x="320"
        y="200"
        width="186"
        height="70"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="413"
        y="230"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        + ? azuis
      </text>
      <text
        x="413"
        y="258"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#46536e"
      >
        chance de azul: ½
      </text>
    </>
  )
}

function DiasCaixas(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x="14"
        y="70"
        width="64"
        height="150"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="46"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        seg
      </text>
      <rect
        x="86"
        y="70"
        width="64"
        height="150"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="118"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        ter
      </text>
      <rect
        x="158"
        y="70"
        width="64"
        height="150"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="190"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        qua
      </text>
      <rect
        x="230"
        y="70"
        width="64"
        height="150"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="262"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        qui
      </text>
      <rect
        x="302"
        y="70"
        width="64"
        height="150"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="334"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        sex
      </text>
      <rect
        x="374"
        y="70"
        width="64"
        height="150"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="406"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        sáb
      </text>
      <rect
        x="446"
        y="70"
        width="64"
        height="150"
        rx="12"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="478"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        dom
      </text>
      <text
        x="260"
        y="40"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        o dia da semana em que cada aluno nasceu
      </text>
      <text
        x="260"
        y="292"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#1b5cf3"
      >
        quantos alunos garantem 3 no mesmo dia?
      </text>
    </>
  )
}

function CartasViradas(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x="16"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="37"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="66"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="87"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="116"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="137"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="166"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="187"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="216"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="237"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="266"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="287"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="316"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="337"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="366"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="387"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="416"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="437"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <rect
        x="466"
        y="80"
        width="42"
        height="62"
        rx="8"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="487"
        y="120"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#ffc02e"
      >
        ★
      </text>
      <text
        x="260"
        y="50"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        25 cartas, começam todas com a face para cima
      </text>
      <text
        x="260"
        y="190"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#46536e"
      >
        …
      </text>
      <rect
        x="110"
        y="216"
        width="300"
        height="56"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
      ></rect>
      <text
        x="260"
        y="252"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        cada jogada: virar 2 cartas
      </text>
    </>
  )
}

function RestosDeSete(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <text
        x="260"
        y="40"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        números de 1 a 100 que deixam resto 2 por 7
      </text>
      <rect
        x="40"
        y="90"
        width="60"
        height="56"
        rx="10"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="70"
        y="128"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        2
      </text>
      <rect
        x="120"
        y="90"
        width="60"
        height="56"
        rx="10"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="150"
        y="128"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        9
      </text>
      <path d="M68 84 q26 -30 52 0" fill="none" stroke="#1b5cf3" strokeWidth="3"></path>
      <text
        x="94"
        y="64"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        +7
      </text>
      <rect
        x="200"
        y="90"
        width="60"
        height="56"
        rx="10"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="230"
        y="128"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        16
      </text>
      <path d="M148 84 q26 -30 52 0" fill="none" stroke="#1b5cf3" strokeWidth="3"></path>
      <text
        x="174"
        y="64"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        +7
      </text>
      <rect
        x="280"
        y="90"
        width="60"
        height="56"
        rx="10"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="310"
        y="128"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        23
      </text>
      <path d="M228 84 q26 -30 52 0" fill="none" stroke="#1b5cf3" strokeWidth="3"></path>
      <text
        x="254"
        y="64"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        +7
      </text>
      <rect
        x="360"
        y="90"
        width="60"
        height="56"
        rx="10"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <text
        x="390"
        y="128"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0f1a33"
      >
        30
      </text>
      <path d="M308 84 q26 -30 52 0" fill="none" stroke="#1b5cf3" strokeWidth="3"></path>
      <text
        x="334"
        y="64"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="18"
        fill="#1b5cf3"
      >
        +7
      </text>
      <text
        x="460"
        y="128"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="44"
        fill="#46536e"
      >
        …
      </text>
      <rect
        x="170"
        y="196"
        width="180"
        height="64"
        rx="14"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="260"
        y="238"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="28"
        fill="#1b5cf3"
      >
        quantos?
      </text>
    </>
  )
}

function FalasVaso(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <circle cx="94" cy="190" r="30" fill="#1b5cf3" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="94"
        y="250"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        Ana
      </text>
      <rect
        x="20"
        y="40"
        width="150"
        height="90"
        rx="18"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <path
        d="M80 130 L94 152 L108 130"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
        strokeLinejoin="round"
      ></path>
      <path d="M82 128 H106" stroke="#fff" strokeWidth="5"></path>
      <text
        x="95"
        y="94"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="21"
        fill="#0f1a33"
      >
        Foi a Bia.
      </text>
      <circle cx="262" cy="190" r="30" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="262"
        y="250"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        Bia
      </text>
      <rect
        x="188"
        y="40"
        width="150"
        height="90"
        rx="18"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <path
        d="M248 130 L262 152 L276 130"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
        strokeLinejoin="round"
      ></path>
      <path d="M250 128 H274" stroke="#fff" strokeWidth="5"></path>
      <text
        x="263"
        y="94"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="21"
        fill="#0f1a33"
      >
        Foi o Caio.
      </text>
      <circle cx="430" cy="190" r="30" fill="#2fbf71" stroke="#0f1a33" strokeWidth="3"></circle>
      <text
        x="430"
        y="250"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#0f1a33"
      >
        Caio
      </text>
      <rect
        x="356"
        y="40"
        width="150"
        height="90"
        rx="18"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
      ></rect>
      <path
        d="M416 130 L430 152 L444 130"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="3"
        strokeLinejoin="round"
      ></path>
      <path d="M418 128 H442" stroke="#fff" strokeWidth="5"></path>
      <text
        x="431"
        y="94"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="21"
        fill="#0f1a33"
      >
        Não fui eu.
      </text>
      <text
        x="260"
        y="290"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#962620"
      >
        só uma das três falas é mentira
      </text>
    </>
  )
}

function DuasVistas(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <text
        x="130"
        y="30"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        vista de frente
      </text>
      <rect
        x="40"
        y="210"
        width="40"
        height="40"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="3"
      ></rect>
      <rect
        x="40"
        y="170"
        width="40"
        height="40"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="3"
      ></rect>
      <rect
        x="80"
        y="210"
        width="40"
        height="40"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="3"
      ></rect>
      <rect
        x="120"
        y="210"
        width="40"
        height="40"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="3"
      ></rect>
      <rect
        x="120"
        y="170"
        width="40"
        height="40"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="3"
      ></rect>
      <rect
        x="120"
        y="130"
        width="40"
        height="40"
        rx="0"
        fill="#c4d5fb"
        stroke="#1b5cf3"
        strokeWidth="3"
      ></rect>
      <path d="M20 250 L220 250" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round"></path>
      <text
        x="390"
        y="30"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        vista de cima
      </text>
      <rect
        x="330"
        y="120"
        width="40"
        height="40"
        rx="0"
        fill="#e9defd"
        stroke="#6d3bf5"
        strokeWidth="3"
      ></rect>
      <rect
        x="330"
        y="160"
        width="40"
        height="40"
        rx="0"
        fill="#e9defd"
        stroke="#6d3bf5"
        strokeWidth="3"
      ></rect>
      <rect
        x="370"
        y="120"
        width="40"
        height="40"
        rx="0"
        fill="#e9defd"
        stroke="#6d3bf5"
        strokeWidth="3"
      ></rect>
      <rect
        x="370"
        y="160"
        width="40"
        height="40"
        rx="0"
        fill="#e9defd"
        stroke="#6d3bf5"
        strokeWidth="3"
      ></rect>
      <rect
        x="410"
        y="120"
        width="40"
        height="40"
        rx="0"
        fill="#e9defd"
        stroke="#6d3bf5"
        strokeWidth="3"
      ></rect>
      <rect
        x="410"
        y="160"
        width="40"
        height="40"
        rx="0"
        fill="#e9defd"
        stroke="#6d3bf5"
        strokeWidth="3"
      ></rect>
      <text
        x="390"
        y="250"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        cubos iguais
      </text>
    </>
  )
}

function TresAlgarismos(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x="90"
        y="60"
        width="96"
        height="120"
        rx="16"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="138"
        y="140"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="56"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="210"
        y="60"
        width="96"
        height="120"
        rx="16"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="258"
        y="140"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="56"
        fill="#1b5cf3"
      >
        ?
      </text>
      <rect
        x="330"
        y="60"
        width="96"
        height="120"
        rx="16"
        fill="#fff"
        stroke="#1b5cf3"
        strokeWidth="4"
        strokeDasharray="10 8"
      ></rect>
      <text
        x="378"
        y="140"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="56"
        fill="#1b5cf3"
      >
        ?
      </text>
      <text
        x="260"
        y="220"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        um número de 3 algarismos
      </text>
      <text
        x="260"
        y="260"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="28"
        fill="#0f1a33"
      >
        soma dos algarismos = 5
      </text>
    </>
  )
}

function CanteiroCerca(_props: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect
        x="60"
        y="70"
        width="260"
        height="160"
        rx="6"
        fill="#e7f6e9"
        stroke="#2fbf71"
        strokeWidth="4"
        strokeDasharray="14 8"
      ></rect>
      <path d="M60 62 L60 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M80 62 L80 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M100 62 L100 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M120 62 L120 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M140 62 L140 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M160 62 L160 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M180 62 L180 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M200 62 L200 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M220 62 L220 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M240 62 L240 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M260 62 L260 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M280 62 L280 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M300 62 L300 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <path d="M320 62 L320 78" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round"></path>
      <text
        x="190"
        y="160"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="26"
        fill="#0b7a54"
      >
        canteiro
      </text>
      <text
        x="400"
        y="110"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="44"
        fill="#0f1a33"
      >
        24 m
      </text>
      <text
        x="400"
        y="146"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="#46536e"
      >
        de cerca
      </text>
      <text
        x="400"
        y="200"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        lados com
      </text>
      <text
        x="400"
        y="226"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#46536e"
      >
        metros inteiros
      </text>
      <text
        x="190"
        y="280"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="24"
        fill="#1b5cf3"
      >
        a maior área possível?
      </text>
    </>
  )
}

/** Os desenhos da prova do Inventor (OBMEP 1 · 1ª fase), numa área de 520 × 300. */
export const DESENHOS_INVENTOR_FASE1: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'in-barras': BarrasFracao,
  'in-etiqueta': EtiquetaDesconto,
  'in-termometro': Termometro,
  'in-plano-pontos': PlanoPontos,
  'in-padrao-l': PadraoL,
  'in-mapa-escala': MapaEscala,
  'in-semana': RodaSemana,
  'in-triangulo-reto': TrianguloReto,
  'in-notas': NotasLia,
  'in-triangulo-malha': TrianguloMalha,
  'in-balancas': DuasBalancas,
  'in-lanche': Lanche,
  'in-urna': Urna,
  'in-dias-caixas': DiasCaixas,
  'in-cartas': CartasViradas,
  'in-restos': RestosDeSete,
  'in-falas': FalasVaso,
  'in-vistas': DuasVistas,
  'in-algarismos': TresAlgarismos,
  'in-cerca': CanteiroCerca,
}
