import s from './loading.module.css'

// Keep the animated parts separate so the scene starts before hydration.
export function Scout() {
  return (
    <svg
      className={s.scene}
      viewBox="0 0 288 166"
      fill="none"
      stroke="#191828"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path fill="#a5e5ff" stroke="none" d="M48 147a98 98 0 0 1 196 0Z" />
      <g fill="#fffdf4" strokeWidth="2.4">
        <path d="M45 84c-12 0-11-15 0-15 3-14 23-13 26 0 14-2 15 15 3 15Z" />
        <path d="M213 108c-11 0-12-14-1-15 1-14 23-16 26-2 13-3 17 17 3 17Z" />
      </g>
      <path fill="#9cea85" stroke="none" d="M31 147q39-24 112-13 64-19 113 13Z" />
      <path fill="#50c988" d="M57 147q-17-4-20-19 14-1 21 11-1-15 12-21 6 17-5 29Z" />
      <path fill="#70e99e" d="M218 147q-12-14-6-25 13 3 14 17 5-14 20-13-3 17-18 21Z" />
      <path d="M18 147h9m8 0h217m8 0h7" />
      <ellipse cx="137" cy="151" rx="59" ry="4.2" fill="#594638" opacity=".14" stroke="none" />
      <g className={s.walk}>
        <g className={s.tail}>
          <path fill="#ff9136" d="m84 119 8-12q3-4 6 0l8 10-16 9Z" />
          <path fill="#6ce79b" d="M126 130q-41 16-57-27c-1-4 3-6 6-3q18 19 43 4Z" />
          <path d="M82 116q12 14 31 10" stroke="#39bf80" strokeWidth="4" />
        </g>
        <path className={s.farFoot} fill="#3fc283" d="M137 119h16l1 12c13-1 16 14 8 14h-17q-9 0-8-8Z" />
        <path fill="#359df7" d="M118 83q-20-9-28 5l-6 20q-3 13 10 16l19 4 15-37Z" />
        <path fill="#1572d4" d="M87 98q5-3 16 2l-3 12-15-3Z" />
        <circle cx="94" cy="105" r="3.5" fill="#ffda3e" strokeWidth="2" />
        <path fill="#71e99d" d="M109 98c4-19 32-24 42-4 10 18 11 38-10 41-24 5-44-8-32-37Z" />
        <path fill="#ffe7aa" strokeWidth="2" d="M145 99q11 8 11 22-4 15-22 13-3-19 11-35Z" />
        <path stroke="#ba7839" strokeWidth="2" d="m139 114 14 2m-16 8 15 2" />
        <path
          className={s.nearFoot}
          fill="#72eaa1"
          d="M113 117q-8 8-2 22 2 6 9 6h16c6-1 4-13-8-13l1-7"
        />
        <path fill="#ff5d3c" d="M120 88q-22-15-38-3l11 5-7 8q13 2 34-10Z" />
        <path fill="#39a6ff" d="M108 92q19-2 22 27l-10 2q-2-20-16-19Z" />
        <path fill="#ff5235" d="M108 80q16 9 42 3l3 13q-23 10-45-4Z" />
        <path fill="#ff6c35" d="M144 95q-4 8 7 16 5-8-1-15Z" />
        <g className={s.head}>
          <path fill="#ff9339" d="m110 46-17 7q-5 3 6 13l-4 6q-2 6 16 8l6-23Z" />
          <path
            fill="#7ceda2"
            d="M103 59c0-23 17-38 39-37 20 0 34 13 34 32 19 0 23 24 3 33-10 5-24 6-37 6-22 0-39-13-39-34Z"
          />
          <path
            fill="#36b879"
            stroke="none"
            d="M109 56a4 4 0 1 0 8 0 4 4 0 0 0-8 0m6-8a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0"
          />
          <g className={s.eyes} fill="white" strokeWidth="2.5">
            <ellipse cx="137" cy="56" rx="11" ry="14" />
            <ellipse cx="164" cy="52" rx="8" ry="12" />
            <g fill="#191828" stroke="none">
              <ellipse cx="141" cy="58" rx="6" ry="9" />
              <ellipse cx="167" cy="53" rx="4.5" ry="7.5" />
            </g>
            <circle cx="142" cy="54" r="2.3" stroke="none" />
            <circle cx="168" cy="50" r="2" stroke="none" />
          </g>
          <ellipse cx="123" cy="73" rx="8" ry="5.5" fill="#ff8780" stroke="none" />
          <path fill="#7ceda2" strokeWidth="2.5" d="M149 66q10-17 29-11" />
          <path d="m165 63 1 2m10-3 1 2" strokeWidth="3.6" />
          <path fill="#812e38" d="M137 73q18 9 38 1c-10 17-29 17-38-1Z" />
          <path fill="white" strokeWidth="1.6" d="m144 76 4 6 4-4Z" />
          <path fill="#ff9091" stroke="none" d="M151 85q7-6 14-4-5 5-14 4Z" />
          <g transform="rotate(-10 134 37)">
            <path fill="#ffce27" d="M96 37c4-39 68-41 76 0Z" />
            <path strokeWidth="2.2" d="M134 7q-14 4-16 22m16-22q14 4 16 22" />
            <path fill="#ff8125" d="M99 25q36-10 69 0l4 12H96Z" />
            <path fill="#ffdb37" d="M85 38c11-14 90-14 100-1 2 3 0 6-5 6q-44-8-89 1-9 1-6-6Z" />
          </g>
        </g>
        <g className={s.lens}>
          <path strokeWidth="12" d="m181 112 15-24" />
          <path stroke="#2382ed" strokeWidth="6" d="m181 112 15-24" />
          <circle cx="204" cy="76" r="22" fill="#319cf9" />
          <circle cx="204" cy="76" r="16.5" fill="#bcf1ff" strokeWidth="2.5" />
          <path d="M193 76q0-8 10-11m10 17-2 2" stroke="white" strokeWidth="4" />
          <path fill="#7ceda2" d="M151 102q11 4 20-2 4-11 11-8 5 2 1 7 12 2 6 12-3 6-13 3-12 12-19 4" />
          <path d="M181 105q7-2 9 3" strokeWidth="2.2" />
        </g>
        <path fill="#7ceda2" d="M110 105q-9 16 10 19 12 1 13-10 0-7-7-6 0-7-6-6-4-1-7 3Z" />
        <path d="m126 108-4 1m9 5-5 1" strokeWidth="2" />
      </g>
      <g className={s.butterfly} strokeWidth="2.5">
        <path
          className={s.wing}
          fill="#ff9844"
          d="M232 43c-31-13 2-39 2-3 15-31 32 2 4 4 17 11-4 16-5 3-11 12-17-5-1-4Z"
        />
        <path d="m231 46 4-9m-1 2q-1-7-5-8m6 7q5-6 9-4" strokeWidth="2" />
      </g>
      <path
        className={s.glint}
        fill="#ffdb40"
        strokeWidth="2.5"
        d="M63 22q1 12 12 14-11 2-12 14-2-12-13-14 11-2 13-14Z"
      />
      <path
        className={s.glint}
        fill="#ffdb40"
        strokeWidth="2"
        d="M254 62q1 8 9 10-8 1-9 9-2-8-9-9 7-2 9-10Z"
      />
      <path d="M53 99H36m20 9h-9" />
    </svg>
  )
}
