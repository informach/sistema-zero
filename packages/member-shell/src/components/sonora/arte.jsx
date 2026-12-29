const happy = '/zappy/happy.webp'
const festa = '/zappy/celebrating.webp'

import { Music, Music2 } from 'lucide-react'

export function Foguete() {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 60" className="rocket">
      <path d="M9 37Q3 34 3 26L10 25L12 18L15 25L21 27L14 30Z" fill="#ffbd22" />
      <path d="M48 41l2 5 6 2-5 2-2 6-3-6-5-2 5-2z" fill="#ffc323" />
      <g transform="rotate(43 30 30)">
        <path d="M22 35Q16 49 30 60Q43 50 38 35" fill="#fa7237" />
        <path d="M26 38Q22 46 30 54Q37 46 34 38" fill="#ffe857" />
        <path d="M18 25Q6 31 11 46L23 40H37L49 46Q54 31 41 25" fill="#e83954" />
        <path d="M15 38L19 30M45 38L42 32" stroke="#ff7582" strokeWidth="3" strokeLinecap="round" />
        <rect x="20" y="36" width="20" height="9" rx="4" fill="#424984" />
        <path d="M19 40Q10 15 30 0Q50 15 41 40Z" fill="#b7c8eb" />
        <path d="M19 40Q10 15 30 0Q42 14 34 40Z" fill="#fff" />
        <path d="M18 14Q22 5 30 0Q38 5 42 14Z" fill="#fc4b5b" />
        <circle cx="30" cy="25" r="8.8" fill="#334c94" />
        <circle cx="30" cy="25" r="6.3" fill="#39bffd" />
        <path
          d="M26.6 25q0-3 3.4-3.5"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  )
}
export function Arte({ n = 0 }) {
  return (
    <svg className="instrument" aria-hidden="true" viewBox="0 0 84 68" fill="none">
      {n === 0 && (
        <g transform="rotate(-8 42 32)">
          <rect x="5" y="10" width="74" height="49" rx="8" fill="#15203e" />
          <rect x="5" y="7" width="74" height="47" rx="7" fill="#374465" />
          <path d="M11 12H73" stroke="#556788" strokeWidth="3" strokeLinecap="round" />
          <rect x="9" y="21" width="66" height="32" rx="3" fill="#91a1c1" />
          {Array.from(Array(7).keys()).map((i) => (
            <rect key={i + 1} x={9 + i * 9.5} y="20" width="8.7" height="30" rx="1.7" fill="#fff" />
          ))}
          {[0, 1, 3, 4, 5].map((i) => (
            <g key={i + 1}>
              <rect x={15 + i * 9.5} y="19" width="6.5" height="19" rx="1.5" fill="#121d3a" />
              <rect x={16.3 + i * 9.5} y="20" width="3.8" height="14" rx="1" fill="#303d56" />
            </g>
          ))}
          <path d="M12 15H29" stroke="#ffbe2e" strokeWidth="3.8" strokeLinecap="round" />
          <circle fill="#34d8ac" cx="69" cy="15" r="2.2" />
          <circle fill="#ff667c" cx="62" cy="15" r="2.2" />
        </g>
      )}
      {n === 1 && (
        <g transform="translate(42 34) rotate(47)">
          <path
            d="M-16 10Q-24-6-11-10Q1-16 13-8Q19-3 16 9C15 15 28 15 25 28C23 42-15 46-22 31Q-28 19-16 10"
            fill="#9e4317"
          />
          <path
            d="M-15 7Q-21-6-10-11Q0-17 11-10Q18-6 15 5C13 13 23 12 23 23C23 40-19 40-22 25Q-24 15-15 7"
            fill="#ff8b27"
            stroke="#c75e1e"
            strokeWidth="1.5"
          />
          <path
            d="M-13 7Q-19-4-9-9Q0-15 10-8Q15-4 13 5C11 14 21 13 21 23C20 36-17 37-20 24Q-21 16-13 7"
            fill="#ffc34b"
          />
          <rect x="-5" y="-32" width="10" height="34" rx="1" fill="#86432b" />
          <path
            d="M-10-30h20m-20-5h20m-20-5h20"
            stroke="#424871"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect x="-7" y="-43" width="14" height="16" rx="4" fill="#ad5429" />
          <circle cy="7" r="9" fill="#ffeb9d" stroke="#b65c2b" strokeWidth="2" />
          <circle cy="7" r="6.8" fill="#512933" />
          <rect x="-10" y="21" width="20" height="5" rx="2" fill="#783a24" />
          <path
            d="M-2.7 23V-36M0 23V-36M2.7 23V-36"
            stroke="white"
            opacity=".79"
            strokeWidth=".9"
          />
          <path d="M-17 20q-1 6 5 8" stroke="#ffe69a" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {n === 2 && (
        <g transform="rotate(-10 42 34)">
          <path d="M8 24L77 30M8 50L77 46" stroke="#964727" strokeWidth="5" strokeLinecap="round" />
          {['#ff5060', '#ff9939', '#ffd238', '#43c252', '#24c4cb', '#307afa', '#9c52fa'].map(
            (c, i) => (
              <g key={c} transform={`translate(${8 + i * 10},${13 + i * 2})`}>
                <rect width="8.8" height={47 - i * 4} rx="3" fill="#693728" />
                <rect width="8.8" height={44 - i * 4} rx="3" fill={c} />
                <circle cx="4.3" cy="5" r="1.5" fill="white" />
                <circle cx="4.3" cy={39 - i * 4} r="1.4" fill="#25335d" opacity=".54" />
              </g>
            ),
          )}
          <path d="M37 19L72 4" stroke="#cc7233" strokeWidth="4" />
          <circle cx="37" cy="19" r="6.3" fill="#ff5167" stroke="white" strokeWidth="1.4" />
        </g>
      )}
      {n === 3 && (
        <g transform="rotate(-7 42 34)">
          <rect x="4" y="11" width="76" height="49" rx="9" fill="#3b207c" />
          <rect x="4" y="7" width="76" height="48" rx="8" fill="#8552e7" />
          <rect x="9" y="11" width="29" height="17" rx="4" fill="#1e235a" />
          <path
            d="M12 20h4l3-5 4 9 4-7 4 4h4"
            stroke="#57f5d5"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {[0, 1, 2].map((i) => (
            <g key={i + 1}>
              <circle cx={46 + i * 11.8} cy="18" r="5" fill="#412581" />
              <circle
                cx={46 + i * 11.8}
                cy="16"
                r="4.1"
                fill={['#ffd35b', '#ff7891', '#55f8ca'][i]}
              />
            </g>
          ))}
          <rect x="10" y="32" width="64" height="19" rx="2" fill="white" />
          {Array.from(Array(8).keys()).map((i) => (
            <path key={i + 1} d={`M${17 + i * 7} 32v19`} stroke="#847ab3" strokeWidth="1" />
          ))}
          {[0, 1, 3, 4, 5, 7].map((i) => (
            <rect
              key={i + 1}
              x={14.7 + i * 7}
              y="32"
              width="4.8"
              height="11"
              rx="1"
              fill="#242452"
            />
          ))}
        </g>
      )}
    </svg>
  )
}
export function Zappy({ playing = false }) {
  return (
    <div className={`bee ${playing ? 'dance' : ''}`} aria-hidden="true">
      {/* biome-ignore lint/performance/noImgElement: WebP local compartilhado entre os hosts do editor. */}
      <img src={playing ? festa : happy} alt="" />
      <svg aria-hidden="true" viewBox="0 0 384 384" fill="none">
        <path d="M89 182C78 18 306 18 295 182" stroke="#19265f" strokeWidth="26" />
        <path d="M89 171C79 18 305 18 295 171" stroke="#7853ff" strokeWidth="18" />
        <path
          d="M97 124C122 45 244 34 281 122"
          stroke="#c0aaff"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {[0, 1].map((i) => (
          <g key={i + 1} transform={i ? 'translate(384 0) scale(-1 1)' : ''}>
            <rect x="74" y="146" width="38" height="79" rx="18" fill="#1e2b59" />
            <rect x="61" y="150" width="34" height="68" rx="16" fill="#ff921e" />
            <rect x="62" y="151" width="26" height="59" rx="13" fill="#ffcf33" />
            <rect x="63" y="161" width="9" height="36" rx="4" fill="#fff38b" />
          </g>
        ))}
      </svg>
    </div>
  )
}
export function Espaco({ playing }) {
  return (
    <div className="space" aria-hidden="true">
      <svg
        aria-hidden="true"
        className="spacebg"
        viewBox="0 0 280 156"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="ceu" x2=".75" y2="1">
            <stop stopColor="#172580" />
            <stop offset="1" stopColor="#6940e3" />
          </linearGradient>
          <linearGradient id="planet" x1="0" x2=".36" y2="1">
            <stop stopColor="#ffad61" />
            <stop offset=".6" stopColor="#ff6587" />
            <stop offset="1" stopColor="#ac48dc" />
          </linearGradient>
        </defs>
        <path d="M0 0h280v156H0z" fill="url(#ceu)" />
        <path d="M-3 134Q180 98 293 13V160H0" fill="#6577ff" opacity=".21" />
        {Array.from(Array(45).keys()).map((i) => (
          <circle
            key={i + 1}
            cx={(i * 93.34 + i * i * 11) % 278}
            cy={(i * 7 + i * i * 8) % 154}
            r={i % 4 === 0 ? 1.6 : 0.9}
            fill="#fff"
            opacity={((i % 4) + 2) / 6}
          />
        ))}
        {[
          [17, 29, 5],
          [74, 68, 6],
          [251, 45, 7],
          [205, 14, 4],
          [213, 86, 4],
          [27, 94, 4],
        ].map(([x, y, s]) => (
          <path
            key={x}
            d="M0-1Q.14-.1 1 0Q.1.13 0 1Q-.14.13-1 0Q-.14-.1 0-1"
            transform={`translate(${x} ${y})scale(${s})`}
            fill="#fff6ab"
          />
        ))}
        <g transform="translate(229 99) rotate(-24)">
          <circle r="24" fill="url(#planet)" />
          <path
            d="M-21 -10Q0-4 21-10M-16 14Q0 19 16 14"
            fill="none"
            stroke="#f697b7"
            strokeWidth="4"
            opacity=".65"
          />
          <path
            d="M-24-5C-81 9 80 11 24-5"
            fill="none"
            stroke="#ffd671"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M0 121Q18 95 42 124Q80 114 98 148Q143 133 179 150Q205 126 245 136Q260 117 281 111V158H0"
          fill="#9b83ff"
          opacity=".65"
        />
        <path
          d="M0 137Q22 116 49 140Q66 130 86 156H0M206 156Q231 135 253 145Q269 129 280 130V156"
          fill="#b0a2ff"
        />
      </svg>
      <Music className="floating n1" />
      <Music2 className="floating n2" />
      <Music2 className="floating n3" />
      <Zappy playing={playing} />
    </div>
  )
}
