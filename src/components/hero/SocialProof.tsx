import { forwardRef, useImperativeHandle, useRef } from 'react'
import { gsap, type IntroHandle } from '../../lib/gsap'
import a1 from '../../assets/img/avatar-1.webp'
import a2 from '../../assets/img/avatar-2.webp'
import a3 from '../../assets/img/avatar-3.webp'
import './SocialProof.css'

const AVATARS = [a1, a2, a3]
const USERS = 450

export const SocialProof = forwardRef<IntroHandle>(function SocialProof(_, ref) {
  const root = useRef<HTMLDivElement>(null)
  const count = useRef<HTMLSpanElement>(null)

  useImperativeHandle(ref, () => ({
    intro: () => {
      const q = gsap.utils.selector(root)
      const n = { v: 0 }
      const tl = gsap.timeline()
      tl.fromTo(
        q('.proof__avatar'),
        { x: -14, scale: 0.6, autoAlpha: 0 },
        { x: 0, scale: 1, autoAlpha: 1, duration: 0.7, ease: 'back.out(1.4)', stagger: 0.09 },
        0,
      )
        .fromTo(
          q('.proof__text > *'),
          { y: 12, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08 },
          0.15,
        )
        .fromTo(
          n,
          { v: 0 },
          {
            v: USERS,
            duration: 1.2,
            ease: 'power2.out',
            onUpdate: () => {
              if (count.current) count.current.textContent = String(Math.round(n.v))
            },
          },
          0.15,
        )
      return tl
    },
  }))

  return (
    <div className="proof" ref={root}>
      <ul className="proof__avatars" aria-hidden="true">
        {AVATARS.map((src, i) => (
          <li className="proof__avatar" key={src} style={{ zIndex: AVATARS.length - i }}>
            <img src={src} alt="" width={50} height={50} />
          </li>
        ))}
      </ul>
      <p className="proof__text">
        <span className="proof__count tabular">
          <span ref={count}>{USERS}</span>+
        </span>
        <span className="proof__caption">User in 2024</span>
      </p>
    </div>
  )
})
