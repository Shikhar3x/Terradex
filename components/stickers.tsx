import type { Entry } from '@/lib/schema'
const ink = '#191828'
const smile = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`} fill={ink}>
    <ellipse rx="1.6" ry="2.5" cx="-7" />
    <ellipse rx="1.6" ry="2.5" cx="7" />
    <path d="M-3 3q3 4 6 0" fill="none" strokeWidth="2.2" />
  </g>
)
const drawings: Record<Entry['category'], React.ReactNode> = {
  Plants: (
    <>
      <path
        fill="#39c967"
        d="M38 52Q44 31 28 23Q18 18 7 20Q7 42 31 41M39 43Q32 10 67 9Q69 34 48 36L39 43Z"
      />
      <path d="m20 30 14 9m5 3 15-20" />
      <path fill="#ff8559" d="M17 47h43l-5 24H23Z" />
      <rect x="13" y="41" width="51" height="10" rx="4" fill="#ffac6a" />
      {smile(38, 59)}
    </>
  ),
  Animals: (
    <>
      <path
        fill="#ff954c"
        d="M14 37Q5 18 10 9q13 2 23 13h13Q62 9 69 10q3 15-5 29l9 12-6 1 4 5Q60 70 40 70 18 70 6 56l6-4-7-1Z"
      />
      <path fill="#fff4d3" d="M7 55Q20 41 38 55Q53 41 70 55Q60 69 39 70Q15 68 7 55Z" />
      <path d="m18 21 4 7m39-7-5 7M34 53h9l-4 4Z" fill={ink} />
      <g fill={ink}>
        <ellipse cx="25" cy="41" rx="2" ry="3" />
        <ellipse cx="53" cy="41" rx="2" ry="3" />
      </g>
      <path d="M32 59q4 5 7-1 3 6 7 1" strokeWidth="2.1" />
    </>
  ),
  Minerals: (
    <>
      <path d="m25 62-2-39 16-19 15 19-3 39Z" fill="#b984ff" />
      <path d="m39 4 5 23-2 34M23 23l21 4 10-4" fill="#e4caff" strokeWidth="2.5" />
      <path fill="#9662eb" d="M24 69 7 47l3-20 19 11 8 30ZM43 67l5-23 20-17 3 22-14 19Z" />
      <path d="m10 28 9 21 13 17m36-38-8 22-11 17" strokeWidth="2.4" />
      <path fill="#e1b7ff" d="m11 67 11-9 9 3 10-10 9 9 13-3 6 11Z" />
      <path d="M62 7v12m-6-6h12" />
    </>
  ),
  Food: (
    <>
      <path d="M38 28Q39 12 53 7" strokeWidth="5" />
      <path fill="#68d451" d="M39 22Q25 24 19 7Q36 4 39 22Z" />
      <path d="M39 25C13 12 0 38 18 63Q25 74 39 68Q55 74 62 61C79 28 59 13 39 25Z" fill="#ff5658" />
      <path d="M19 41q0-7 7-9" stroke="white" strokeWidth="5" />
      {smile(39, 48)}
    </>
  ),
  Technology: (
    <>
      <path d="M22 25l5-11h22l6 11" fill="#7d85f8" />
      <path d="M15 24v-7h8v7" fill="#ff7560" />
      <rect x="6" y="23" width="66" height="42" rx="9" fill="#569bff" />
      <path d="M6 35h66M6 54h66" />
      <circle cx="39" cy="44" r="20" fill="white" />
      <circle cx="39" cy="44" r="14" fill="#5655bb" />
      <path d="M33 41q1-4 6-5" stroke="#fff" strokeWidth="5" />
      <path d="M60 29h5" stroke="#ffdc3f" strokeWidth="4" />
    </>
  ),
  Architecture: (
    <>
      <path fill="#ffb359" d="M10 27h58v34H10z" />
      {[14, 29, 44, 59].map((x) => (
        <rect key={x} x={x} y="30" width="7" height="34" fill="#fff2c7" strokeWidth="2.2" />
      ))}
      <path d="M6 29V24L39 6l33 18v5ZM11 59h56v6h5v5H6v-5h5Z" fill="#ffdb91" />
      <path d="M22 22h34L39 13Z" fill="#ff8b55" strokeWidth="2.5" />
    </>
  ),
  Insects: (
    <>
      <path fill="#ff4d54" d="M41 18C4 11-1 66 32 70S75 33 52 23Z" />
      <path d="M53 26 20 64M41 21q0-13 15-12t12 21q-3 7-9 6Z" fill={ink} />
      <g fill={ink}>
        <circle cx="23" cy="39" r="4" />
        <circle cx="33" cy="29" r="3" />
        <circle cx="40" cy="58" r="4" />
        <circle cx="54" cy="47" r="4" />
      </g>
      <path d="m56 12 5-8m5 13 8-3" />
      <circle cx="56" cy="21" r="4" fill="white" stroke="none" />
    </>
  ),
  Nature: (
    <>
      <circle cx="54" cy="21" r="12" fill="#ffcb30" />
      <path fill="#44c087" d="M4 62 30 11l17 33 9-13 18 31Z" />
      <path fill="white" d="m18 35 12-24 13 25-10-4-5 6-5-7Z" />
      <path d="m37 62 11-19M8 68h62" />
    </>
  ),
  Fungi: (
    <>
      <rect x="24" y="29" width="31" height="41" rx="14" fill="#ffe9b3" />
      <path fill="#ff4d51" d="M6 40C9 2 62-11 72 39Q74 47 6 40Z" />
      <g fill="white">
        <circle cx="40" cy="22" r="7" />
        <circle cx="20" cy="32" r="4" />
        <circle cx="58" cy="32" r="4" />
      </g>
      {smile(39, 54)}
    </>
  ),
  Materials: (
    <>
      <path fill="#feb75c" d="m9 29 36-19 24 16v23L34 69 9 53Z" />
      <path fill="#ffe7be" d="m9 29 25 17 35-20-23-16Z" />
      <path d="M34 46v23M20 36l35-19" />
    </>
  ),
  Vehicles: (
    <>
      <path d="m11 37 9-16q3-5 10-5h19q6 0 9 5l10 17 5 5v15H5V44Z" fill="#fc6e54" />
      <path fill="#b3f4ff" d="M18 36l8-14h25l9 14ZM39 22v14" />
      <circle cx="21" cy="56" r="9" fill="#615c87" />
      <circle cx="57" cy="56" r="9" fill="#615c87" />
    </>
  ),
  Artifacts: (
    <>
      <path d="M25 30Q1 23 12 46l14 6m28-22q24-7 13 16l-14 6" />
      <path fill="#fcab72" d="M25 9h28l-6 18Q68 39 49 69H29Q10 39 31 27Z" />
      <path d="M25 39h28M24 50h29M29 17h20" />
    </>
  ),
  Everyday: (
    <>
      <path fill="white" d="M49 30q25-9 22 7t-21 13Z" />
      <path fill="#ffcf4a" d="M10 24h44v31q-1 12-22 12T10 55Z" />
      {smile(32, 43)}
      <path d="M23 16q-5-4 0-10m16 10q-5-4 0-10" />
    </>
  ),
  Other: (
    <>
      <path fill="#ffce38" d="m39 5 11 22 24 3-18 17 4 24-21-12-22 12 4-24L4 30l25-3Z" />
      {smile(39, 39)}
    </>
  ),
}
export function Sticker({ subject }: { subject: Entry['category'] }) {
  return (
    <svg
      className="sticker"
      viewBox="0 0 78 78"
      fill="none"
      stroke={ink}
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {drawings[subject]}
    </svg>
  )
}
