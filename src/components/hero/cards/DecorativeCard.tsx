/* Empty glass card with the baked-in perspective outline from Figma ("Vector 6" / "Vector 5"). */
const SHAPES = {
  left: {
    w: 261,
    h: 237,
    d: 'M256.258 220.735L260.5 12.6277C260.5 5.69693 254.702 0.175749 247.779 0.514843L15.7172 11.8823C7.19514 12.2997 0.5 19.3309 0.5 27.8631V213.618C0.5 222.265 7.37102 229.348 16.0146 229.61L239.776 236.401C248.671 236.671 256.077 229.632 256.258 220.735Z',
  },
  right: {
    w: 261,
    h: 233,
    d: 'M4.73685 216.769L0.500122 12.4328C0.500122 5.61729 6.199 0.186249 13.0066 0.514091L245.27 11.6994C253.797 12.11 260.5 19.1435 260.5 27.6809V209.761C260.5 218.411 253.624 225.495 244.977 225.753L21.2106 232.43C12.3211 232.695 4.9212 225.661 4.73685 216.769Z',
  },
} as const

export function DecorativeCard({ side }: { side: 'left' | 'right' }) {
  const s = SHAPES[side]
  return (
    <div className="deco" style={{ width: s.w, height: s.h }} aria-hidden="true">
      <div className="deco__glass" style={{ clipPath: `path('${s.d}')` }} />
      <svg className="deco__outline" width={s.w} height={s.h} viewBox={`0 0 ${s.w} ${s.h}`} fill="none">
        <path d={s.d} fill="#909090" fillOpacity="0.08" stroke="white" strokeOpacity="0.16" />
        <path className="deco__highlight" d={s.d} stroke="white" strokeOpacity="0.32" />
      </svg>
    </div>
  )
}
