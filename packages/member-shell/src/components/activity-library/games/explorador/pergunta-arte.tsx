import type { FiguraDaPergunta } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import {
  BrotoArte,
  CachorroArte,
  CasaArte,
  CoelhoArte,
  CoracaoArte,
  EstrelaArte,
  FlorArte,
  GatoArte,
  LuaArte,
  SementeArte,
  SolArte,
} from '../faisca-arte'
import { FiguraPlano } from '../plano-pecas'

/**
 * Os desenhos da pergunta com três cartas (`pergunta`), no flat 2D da família: sem contorno preto,
 * com sombra e brilho. A criança ainda não lê, então cada figura diz sozinha o que é.
 */
const PELE = '#f0b88a'
const PELE_SOMBRA = '#d99a68'
const TINTA = '#24345c'

/** O aparelho com a tela em cima (o conteúdo da tela entra por `children`). */
function Aparelho({ luz = '#e6f1ff', children }: Readonly<{ luz?: string; children?: ReactNode }>) {
  return (
    <g>
      <rect x="12" y="18" width="96" height="78" rx="12" fill={TINTA} />
      <rect x="20" y="26" width="80" height="62" rx="7" fill={luz} />
      <circle cx="60" cy="92" r="2.4" fill="#8aa0c2" stroke="none" />
      {children}
    </g>
  )
}
const Sino = () => (
  <g>
    <path d="M60 34q-17 2-17 22v10q0 4-6 9h46q-6-5-6-9V56q0-20-17-22Z" fill="#ffc928" />
    <path d="M60 34q17 2 17 22v10q0 4 6 9H69q4-26-9-41Z" fill="#eda91c" />
    <circle cx="60" cy="34" r="5" fill="#eda91c" />
    <circle cx="60" cy="80" r="6" fill="#b9783f" />
  </g>
)
/** A mão que toca: o indicador estendido para cima, os outros dedos dobrados. */
const Dedo = () => (
  <g>
    <path d="M50 66V26a9 9 0 0 1 18 0v36" fill={PELE} />
    <path d="M30 70q0-10 9-10h41q12 0 12 13v14q0 23-24 23h-9Q30 110 30 84Z" fill={PELE} />
    <path d="M68 58a7 7 0 0 1 14 0v12H68Zm13 5a6 6 0 0 1 12 0v12H81Z" fill={PELE} />
    <path d="M68 62v12m13-8v10" stroke={PELE_SOMBRA} strokeWidth="3" />
    <path d="M59 20q-3 2-3 7" stroke="#fff" strokeWidth="3" opacity=".7" />
  </g>
)
/** A tecla com a estrela. */
const Tecla = () => (
  <g>
    <rect x="16" y="24" width="88" height="84" rx="18" fill="#8aa0c2" />
    <rect x="16" y="16" width="88" height="82" rx="18" fill="#f1f6fd" />
    <path
      d="m60 30 8 17 19 2-14 13 4 18-17-9-17 9 4-18-14-13 19-2Z"
      fill="#ffc928"
      stroke="#eda91c"
      strokeWidth="3"
    />
  </g>
)
function Robo({ aceso, botao = true }: Readonly<{ aceso: boolean; botao?: boolean }>) {
  const corpo = aceso ? '#4f8df5' : '#8aa0c2'
  const sombra = aceso ? '#2f6bea' : '#6f84a6'
  return (
    <g>
      {aceso ? <path d="M60 4v-1M34 10l-5-6M86 10l5-6" stroke="#ffc928" strokeWidth="6" /> : null}
      <path d="M60 20v-8" stroke={sombra} strokeWidth="5" />
      <circle cx="60" cy="11" r="6" fill={aceso ? '#ffc928' : '#5c6d8c'} />
      <rect x="28" y="20" width="64" height="42" rx="14" fill={corpo} />
      <rect x="36" y="28" width="48" height="26" rx="9" fill={aceso ? '#fff3c4' : '#46536e'} />
      {aceso ? (
        <>
          <circle cx="50" cy="39" r="4" fill={TINTA} />
          <circle cx="70" cy="39" r="4" fill={TINTA} />
          <path d="M53 46q7 6 14 0" stroke={TINTA} strokeWidth="3" />
        </>
      ) : (
        <path d="M45 41h9m12 0h9" stroke="#8aa0c2" strokeWidth="4" />
      )}
      <rect x="34" y="66" width="52" height="40" rx="12" fill={corpo} />
      <path d="M86 78v16q0 12-12 12H60q18-4 18-40h-4q12 0 12 12Z" fill={sombra} opacity=".55" />
      <path d="M26 72v18m68-18v18" stroke={sombra} strokeWidth="9" />
      <path d="M46 108v5m28-5v5" stroke={sombra} strokeWidth="10" />
      {botao ? (
        <>
          <circle cx="60" cy="86" r="11" fill="#b91c1c" />
          <circle cx="60" cy="84" r="11" fill="#ef4444" />
          <path d="M54 80q3-3 6-3" stroke="#fff" strokeWidth="3" opacity=".8" />
        </>
      ) : (
        <circle
          cx="60"
          cy="85"
          r="11"
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          strokeDasharray="5 5"
        />
      )}
    </g>
  )
}
/** Um rosto da família dentro de outro desenho. */
const Rosto = ({
  quem,
  x,
  y,
  lado,
}: Readonly<{ quem: 'lia' | 'leo'; x: number; y: number; lado: number }>) => (
  <g transform={`translate(${x} ${y})`}>
    <FiguraPlano icon={quem} size={lado} />
  </g>
)
const Foto = ({ x = 0, y = 0, e = 1, gira = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${e}) rotate(${gira} 60 60)`}>
    <rect x="14" y="14" width="92" height="94" rx="7" fill="#c3d0e4" />
    <rect x="14" y="10" width="92" height="94" rx="7" fill="#fff" />
    <rect x="22" y="18" width="76" height="62" rx="4" fill="#bfe3ff" />
    <path d="M22 66h76v10q0 4-4 4H26q-4 0-4-4Z" fill="#7bd08f" />
    <Rosto quem="lia" x={22} y={36} lado={42} />
    <Rosto quem="leo" x={56} y={36} lado={42} />
  </g>
)

const ARTE: Partial<Record<FiguraDaPergunta, ReactNode>> = {
  /** Na tela do jogo, alguém sem rosto pergunta. */
  desconhecido: (
    <Aparelho>
      <path d="M26 88q0-20 20-20t20 20Z" fill="#8aa0c2" stroke="none" />
      <circle cx="46" cy="54" r="14" fill="#8aa0c2" stroke="none" />
      <path
        d="M66 34h24q6 0 6 6v14q0 6-6 6H80l-8 8v-8h-6q-6 0-6-6V40q0-6 6-6Z"
        fill="#fff"
        stroke="none"
      />
      <text
        x="78"
        y="55"
        textAnchor="middle"
        fontSize="20"
        fontWeight="800"
        fill="#8b5cf6"
        stroke="none"
      >
        ?
      </text>
    </Aparelho>
  ),
  cores: (
    <g stroke="none">
      <path
        d="M60 14c-28 0-48 20-48 46s20 46 44 46c10 0 12-6 9-13-3-8 2-13 11-13h12c14 0 20-9 20-22 0-26-22-44-48-44Z"
        fill="#e8c08c"
      />
      <circle cx="38" cy="46" r="10" fill="#ef4444" />
      <circle cx="62" cy="34" r="10" fill="#ffc928" />
      <circle cx="86" cy="48" r="10" fill="#37b36c" />
      <circle cx="34" cy="74" r="10" fill="#2f7df6" />
    </g>
  ),
  senha: (
    <g>
      <path d="M38 56V40a22 22 0 0 1 44 0v16" stroke="#8aa0c2" strokeWidth="11" />
      <rect x="24" y="52" width="72" height="56" rx="14" fill="#ffc928" stroke="none" />
      <path d="M24 88h72v6q0 14-14 14H38q-14 0-14-14Z" fill="#eda91c" stroke="none" />
      <circle cx="42" cy="78" r="5" fill="#24345c" stroke="none" />
      <circle cx="60" cy="78" r="5" fill="#24345c" stroke="none" />
      <circle cx="78" cy="78" r="5" fill="#24345c" stroke="none" />
    </g>
  ),
  'nota-de-dois': (
    <g stroke="none">
      <rect x="2" y="30" width="116" height="62" rx="8" fill="#5b8ff0" />
      <rect x="9" y="37" width="102" height="48" rx="5" fill="#cfe0ff" />
      <circle cx="60" cy="61" r="19" fill="#8fb4ff" />
      <text x="60" y="72" textAnchor="middle" fontSize="32" fontWeight="800" fill="#1343b8">
        2
      </text>
      <text x="22" y="52" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1343b8">
        2
      </text>
      <text x="98" y="80" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1343b8">
        2
      </text>
    </g>
  ),
  'moeda-de-um': (
    <g stroke="none">
      <circle cx="60" cy="64" r="46" fill="#c98a0c" />
      <circle cx="60" cy="60" r="46" fill="#ffc02e" />
      <circle cx="60" cy="60" r="34" fill="#dfe6f0" />
      <text x="60" y="77" textAnchor="middle" fontSize="48" fontWeight="800" fill="#24345c">
        1
      </text>
    </g>
  ),
  buraco: (
    <g>
      <path d="M6 58q54-16 108 0v46q0 8-8 8H14q-8 0-8-8Z" fill="#b9783f" />
      <path d="M6 58q54-16 108 0v13q-54-15-108 0Z" fill="#4cbf73" />
      <ellipse cx="60" cy="76" rx="31" ry="13" fill="#8a5128" />
      <path d="M31 80q3 25 29 25t29-25q-12 9-29 9t-29-9Z" fill="#5b3417" />
      <ellipse cx="60" cy="80" rx="28" ry="9" fill="#3f220d" />
      <path d="M20 96h10m62-4h10" stroke="#8a5128" strokeWidth="5" />
    </g>
  ),
  terra: (
    <g>
      <path d="M8 106q8-44 44-44 14 0 22 10 22-2 38 34Z" fill="#b9783f" />
      <path d="M52 62q14 0 22 10 22-2 38 34H76q-2-32-24-44Z" fill="#8a5128" opacity=".55" />
      <path d="M26 92h9m10-13h8m12 18h10" stroke="#8a5128" strokeWidth="5" />
      <path d="M86 12 62 60" stroke="#e6a052" strokeWidth="8" />
      <path d="M78 6l16 8" stroke="#c47a31" strokeWidth="8" />
      <path d="M53 52l22 11q0 18-19 25-10-15-3-36Z" fill="#8aa0c2" />
      <path d="M75 63q0 18-19 25l8-31Z" fill="#6f84a6" />
    </g>
  ),
  palma: (
    <g>
      <path d="M18 14l8 12M60 4v14M102 14l-8 12" stroke="#ffc928" strokeWidth="7" />
      <g transform="rotate(-14 42 74)">
        <path
          d="M26 54V40a6 6 0 0 1 12 0v-6a6 6 0 0 1 12 0v6a6 6 0 0 1 11 2v44q0 24-20 24T22 86Z"
          fill={PELE}
        />
        <path d="M22 74q-9-13-2-17 5-2 10 9Z" fill={PELE} />
        <path d="M38 40v20m12-20v20" stroke={PELE_SOMBRA} strokeWidth="3" />
      </g>
      <g transform="translate(120 0) scale(-1 1) rotate(-14 42 74)">
        <path
          d="M26 54V40a6 6 0 0 1 12 0v-6a6 6 0 0 1 12 0v6a6 6 0 0 1 11 2v44q0 24-20 24T22 86Z"
          fill="#dc9d6c"
        />
        <path d="M22 74q-9-13-2-17 5-2 10 9Z" fill="#dc9d6c" />
        <path d="M38 40v20m12-20v20" stroke="#bd7f4f" strokeWidth="3" />
      </g>
    </g>
  ),
  pe: (
    <g>
      <path d="M34 6h30v42H34Z" fill="#4f8df5" />
      <path d="M34 42h30v18H34Z" fill={PELE} />
      <path d="M30 56h38q4 14 24 16 18 2 18 20v4H30Z" fill="#ef4444" />
      <path d="M30 90h80v6q0 6-6 6H36q-6 0-6-6Z" fill="#fff" />
      <path d="M30 96h80q0 8-6 8H36q-6 0-6-8Z" fill="#c3d0e4" />
      <path d="M62 66l10-5m-3 13 10-5" stroke="#fff" strokeWidth="4" />
      <path d="M12 114h20m12 2h32m12-2h22" stroke="#ffc928" strokeWidth="6" />
    </g>
  ),
  girar: (
    <g>
      <path d="M97 40A44 40 0 0 0 20 46" stroke="#8b5cf6" strokeWidth="10" />
      <path d="M12 28l6 22 20-8" stroke="#8b5cf6" strokeWidth="10" />
      <path d="M23 80a44 40 0 0 0 77-6" stroke="#f9669f" strokeWidth="10" />
      <path d="M108 92l-6-22-20 8" stroke="#f9669f" strokeWidth="10" />
      <Rosto quem="leo" x={35} y={32} lado={50} />
    </g>
  ),
  'robo-aceso': <Robo aceso />,
  'robo-apagado': <Robo aceso={false} />,
  'robo-sem-botao': <Robo aceso botao={false} />,
  'dedo-no-botao': (
    <g>
      <ellipse cx="60" cy="36" rx="40" ry="18" fill="#6f84a6" />
      <ellipse cx="60" cy="32" rx="40" ry="18" fill="#a9bcd8" />
      <path d="M36 24h48v8q0 11-24 11T36 32Z" fill="#b91c1c" />
      <ellipse cx="60" cy="23" rx="24" ry="10" fill="#ef4444" />
      <g transform="translate(23 22) scale(.76)">
        <Dedo />
      </g>
    </g>
  ),
  'sino-na-tela': (
    <Aparelho>
      <g transform="translate(9 6) scale(.85)">
        <Sino />
      </g>
    </Aparelho>
  ),
  dedo: <Dedo />,
  'dedo-nao': (
    <g>
      <Dedo />
      <circle cx="60" cy="62" r="50" stroke="#ef4444" strokeWidth="9" fill="none" />
      <path d="M25 27l70 70" stroke="#ef4444" strokeWidth="9" />
    </g>
  ),
  'tecla-estrela': <Tecla />,
  mesa: (
    <g>
      <g transform="translate(26 2) scale(.56)">
        <Aparelho>
          <g transform="translate(9 6) scale(.85)">
            <Sino />
          </g>
        </Aparelho>
      </g>
      <rect x="10" y="56" width="100" height="12" rx="6" fill="#e6a052" />
      <path d="M10 64h100q0 6-6 6H16q-6 0-6-6Z" fill="#c47a31" />
      <path d="M24 70v38m72-38v38" stroke="#c47a31" strokeWidth="10" />
      <path
        d="M8 40q-6 8 0 16m-2 24q-6 8 0 16M112 40q6 8 0 16m2 24q6 8 0 16"
        stroke="#8b5cf6"
        strokeWidth="5"
      />
    </g>
  ),
  esperar: (
    <g>
      <rect x="26" y="8" width="68" height="13" rx="6" fill="#c47a31" />
      <rect x="26" y="99" width="68" height="13" rx="6" fill="#c47a31" />
      <path d="M34 21h52q0 24-20 39 20 15 20 39H34q0-24 20-39-20-15-20-39Z" fill="#dff1ff" />
      <path d="M42 38h36q-4 12-18 20-14-8-18-20Zm-4 61q3-17 22-24 19 7 22 24Z" fill="#ffc928" />
      <path d="M60 58v18" stroke="#ffc928" strokeWidth="4" />
    </g>
  ),
  foto: <Foto />,
  album: (
    <g>
      <path d="M14 20q0-10 10-10h72q10 0 10 10v80q0 10-10 10H24q-10 0-10-10Z" fill="#8b5cf6" />
      <path d="M14 20q0-10 10-10h12v100H24q-10 0-10-10Z" fill="#6d3bf5" />
      <Foto x={38} y={20} e={0.52} gira={-6} />
      <rect x="60" y="82" width="26" height="20" rx="5" fill="#ffc928" />
      <path d="M65 82v-5a8 8 0 0 1 16 0v5" stroke="#eda91c" strokeWidth="5" />
      <circle cx="73" cy="91" r="3" fill="#8a5a1c" />
    </g>
  ),
  mural: (
    <g>
      <rect x="4" y="8" width="112" height="86" rx="9" fill="#8a5a2b" />
      <rect x="12" y="16" width="96" height="70" rx="5" fill="#e0ab6a" />
      <Foto x={32} y={17} e={0.5} gira={4} />
      <circle cx="63" cy="22" r="5" fill="#ef4444" />
      <rect x="18" y="24" width="20" height="24" rx="3" fill="#fff3c4" />
      <rect x="84" y="50" width="18" height="24" rx="3" fill="#bfe3ff" />
      <path d="M22 94v20M98 94v20" stroke="#8a5a2b" strokeWidth="8" />
    </g>
  ),
  mostrar: (
    <g>
      <Rosto quem="leo" x={0} y={42} lado={62} />
      <Foto x={60} y={10} e={0.46} gira={8} />
      <path d="M26 30q14-20 38-14m-10-9 11 9-12 9" stroke="#8b5cf6" strokeWidth="6" />
    </g>
  ),
  'olhos-cansados': (
    <g>
      <path d="M20 112Q20 88 60 86T100 112Z" fill="#37b36c" />
      <circle cx="60" cy="52" r="42" fill="#7a4327" />
      <circle cx="60" cy="58" r="36" fill={PELE} />
      <path d="M26 46q6-28 34-28t34 28q-16-4-26-14-14 16-42 14Z" fill="#7a4327" />
      <path d="M36 58q9 9 18 0M66 58q9 9 18 0" stroke={TINTA} strokeWidth="5" />
      <path d="M38 69q7 4 14 0M68 69q7 4 14 0" stroke="#d9805f" strokeWidth="4" />
      <path d="M53 82q7-5 14 0" stroke="#8c3a22" strokeWidth="4" />
      <path d="M96 12h14l-14 14h14" stroke="#8aa0c2" strokeWidth="5" />
    </g>
  ),
  jarra: (
    <g>
      <path d="M84 40q24-2 24 22t-26 24" stroke="#8aa0c2" strokeWidth="9" />
      <path d="M26 16h60l-3 88q0 8-8 8H38q-8 0-8-8L26 16Z" fill="#e6f1ff" />
      <path d="M27 34h58l-2 70q0 8-8 8H38q-8 0-8-8Z" fill="#7cc4f8" />
      <path d="M26 16h60l-1 9H27l-13-7q4-4 12-2Z" fill="#c3d0e4" />
      <path d="M38 46v44" stroke="#fff" strokeWidth="5" opacity=".7" />
    </g>
  ),
  balde: (
    <g>
      <path d="M18 46Q22 6 60 6t42 40" stroke="#8aa0c2" strokeWidth="6" />
      <path d="M12 44h96l-11 60q-2 9-11 9H34q-9 0-11-9Z" fill="#ff8a3d" />
      <path d="M78 44h30l-11 60q-2 9-11 9H70q10-30 8-69Z" fill="#e56f22" />
      <ellipse cx="60" cy="44" rx="48" ry="11" fill="#ffb27d" />
      <ellipse cx="60" cy="46" rx="41" ry="8" fill="#7cc4f8" />
      <path d="M30 64l6 34" stroke="#fff" strokeWidth="5" opacity=".6" />
    </g>
  ),
  copo: (
    <g>
      <path d="M26 14h68l-8 90q-1 8-9 8H43q-8 0-9-8Z" fill="#e6f1ff" />
      <path d="M28 34h64l-6 70q-1 8-9 8H43q-8 0-9-8Z" fill="#7cc4f8" />
      <path d="M26 14h68" stroke="#c3d0e4" strokeWidth="7" />
      <path d="M41 46l4 46" stroke="#fff" strokeWidth="5" opacity=".7" />
    </g>
  ),
  lata: (
    <g>
      <path d="M22 24v72q0 16 38 16t38-16V24Z" fill="#ef6a5b" />
      <path d="M74 24h24v72q0 11-24 15Z" fill="#d24a3c" />
      <path d="M22 46q38 16 76 0v32q-38 16-76 0Z" fill="#fff3c4" />
      <circle cx="54" cy="70" r="11" fill="#37b36c" />
      <ellipse cx="60" cy="24" rx="38" ry="14" fill="#c3d0e4" />
      <ellipse cx="60" cy="24" rx="29" ry="9" fill="#e6edf7" />
    </g>
  ),
  'chapeu-de-festa': (
    <g>
      <path d="M60 14 98 98q-38 20-76 0Z" fill="#8b5cf6" />
      <path d="M60 14 98 98q-12 7-26 9Z" fill="#6d3bf5" />
      <path
        d="M48 41q12 8 24 0l8 17q-20 12-40 0Zm-17 37q29 16 58 0l9 20q-38 20-76 0Z"
        fill="#ffc928"
      />
      <circle cx="60" cy="13" r="10" fill="#f9669f" />
      <circle cx="54" cy="69" r="4" fill="#fff" />
      <circle cx="70" cy="72" r="4" fill="#fff" />
    </g>
  ),
  janela: (
    <g>
      <rect x="8" y="8" width="104" height="98" rx="10" fill="#c47a31" />
      <rect x="17" y="17" width="86" height="80" rx="5" fill="#bfe3ff" />
      <circle cx="84" cy="35" r="11" fill="#ffc928" />
      <path d="M17 76q22-16 44-4 20-14 42 0v20q0 5-5 5H22q-5 0-5-5Z" fill="#7bd08f" />
      <path d="M38 78V60" stroke="#8a5a2b" strokeWidth="6" />
      <circle cx="38" cy="50" r="15" fill="#37b36c" />
      <path d="M60 17v80M17 56h86" stroke="#e6a052" strokeWidth="6" />
      <rect x="4" y="102" width="112" height="11" rx="5" fill="#e6a052" />
    </g>
  ),
  'perto-da-tela': (
    <g>
      <rect x="66" y="14" width="22" height="92" rx="8" fill={TINTA} />
      <rect x="64" y="22" width="9" height="76" rx="4" fill="#bfe3ff" />
      <Rosto quem="leo" x={0} y={24} lado={76} />
      <path d="M96 40l12-6M96 60h14M96 80l12 6" stroke="#ef4444" strokeWidth="6" />
    </g>
  ),
  'luz-da-tela': (
    <g>
      <g transform="translate(16 26) scale(.74)">
        <Aparelho luz="#fff3c4">
          <circle cx="60" cy="57" r="15" fill="#ffc928" />
          <path
            d="M60 33v5m0 38v5M36 57h5m38 0h5M43 40l4 4m26 26 4 4M77 40l-4 4M47 70l-4 4"
            stroke="#eda91c"
            strokeWidth="5"
          />
        </Aparelho>
      </g>
      <path d="M60 16V4M20 24l-9-8M100 24l9-8M8 62H1M112 62h7" stroke="#ffc928" strokeWidth="7" />
    </g>
  ),
}

const DA_FAMILIA: Partial<Record<FiguraDaPergunta, (lado: string) => ReactNode>> = {
  semente: (c) => <SementeArte className={c} />,
  broto: (c) => <BrotoArte className={c} />,
  flor: (c) => <FlorArte className={c} />,
  estrela: (c) => <EstrelaArte className={c} />,
  lua: (c) => <LuaArte className={c} />,
  sol: (c) => <SolArte className={c} />,
  coracao: (c) => <CoracaoArte className={c} />,
  casa: (c) => <CasaArte className={c} />,
  gato: (c) => <GatoArte className={c} />,
  cachorro: (c) => <CachorroArte className={c} />,
  coelho: (c) => <CoelhoArte className={c} />,
}

const DO_PLANO = {
  bola: 'bola',
  carrinho: 'carrinho',
  maca: 'maca',
  banana: 'banana',
  debinha: 'lia',
  dede: 'leo',
} as Partial<Record<FiguraDaPergunta, 'bola' | 'carrinho' | 'maca' | 'banana' | 'lia' | 'leo'>>

/** Uma figura da pergunta, no lado pedido (em px). */
export function FiguraPergunta({ nome, lado }: Readonly<{ nome: FiguraDaPergunta; lado: number }>) {
  const arte = DA_FAMILIA[nome]
  if (arte)
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center"
        style={{ width: lado, height: lado }}
        aria-hidden="true"
      >
        {arte('size-full')}
      </span>
    )
  const plano = DO_PLANO[nome]
  if (plano) return <FiguraPlano icon={plano} size={lado} />
  return (
    <svg
      width={lado}
      height={lado}
      viewBox="0 0 120 120"
      fill="none"
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, overflow: 'visible' }}
      aria-hidden="true"
    >
      {ARTE[nome]}
    </svg>
  )
}
