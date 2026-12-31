// 로그인·가입·처음 실행·계정 연결 화면 공용 틀: 왼쪽 소개 + 오른쪽 허브 아이콘.
// 허브에 마우스를 올리거나 누르거나 Tab으로 닿으면 폼 카드로 펼쳐진다. 한 번 열리면 마우스가 나가도 닫지 않고 Esc·바깥 클릭으로 접는다.
// 폼은 접혀 있어도 그려 둔다 (입력칸에 포커스가 가면 펼친다. 비밀번호 관리자 자동 채우기가 칸을 찾을 수 있게)
import { ChartGantt, MessagesSquare, Network } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useSearchParams } from 'react-router'
import { useServerUp } from '@/domain/auth'
import { cx } from '@/design/cx'
import { LogoMark } from '@/design/LogoMark'
import s from './login.module.css'

/** 가운데 허브에서 노드로 선이 뻗어 나가는 그림. 왼쪽 배경과 오른쪽 허브 아이콘이 같이 쓴다 */
function HubArt({ className }: { className?: string }) {
  const nodes: [number, number][] = [[120, 34], [206, 84], [206, 176], [120, 226], [34, 176], [34, 84]]
  return (
    <svg className={className} viewBox="0 0 240 260" aria-hidden="true">
      {nodes.map(([x, y], i) => <line key={`l${i}`} x1={120} y1={130} x2={x} y2={y} className={s.hubLine} style={{ animationDelay: `${i * 0.35}s` }} />)}
      {nodes.map(([x, y], i) => <circle key={`n${i}`} cx={x} cy={y} r={9} className={s.hubNode} style={{ animationDelay: `${i * 0.35}s` }} />)}
      <circle cx={120} cy={130} r={22} className={s.hubCore} />
    </svg>
  )
}

/** 마우스(x, y)에서 허브 가운데(hx, hy) 쪽으로 살짝 휜 화살표를 그린다. 허브 그림 둘레(반지름 약 120px) 앞에서 멈추고,
 *  마우스가 허브 가까이 있거나 show가 false면 숨긴다. 다시 그리지 않고 속성만 바꾼다 */
function drawAim(svg: SVGSVGElement, x: number, y: number, hx: number, hy: number, show: boolean): boolean {
  const dx = hx - x, dy = hy - y, d = Math.hypot(dx, dy)
  if (!show || d <= 190) return false
  const ux = dx / d, uy = dy / d
  const sx = x + ux * 16, sy = y + uy * 16, ex = hx - ux * 132, ey = hy - uy * 132
  const bend = Math.hypot(ex - sx, ey - sy) * 0.18
  svg.dataset.len = `${Math.hypot(ex - sx, ey - sy) * 1.02}`   // 곡선 길이(대략). 서버가 멈췄을 때 끝에서 일정 거리 앞에 멈추는 데 쓴다
  const cx = (sx + ex) / 2 - uy * bend, cy = (sy + ey) / 2 + ux * bend
  // 화살표 선과 가림막은 같은 곡선이다
  svg.querySelectorAll('path[data-aim]').forEach((p) => p.setAttribute('d', `M${sx} ${sy} Q${cx} ${cy} ${ex} ${ey}`))
  // "연결 시작"은 허브에 닿는 끝 바로 앞, 선 위쪽에 띄운다
  const text = svg.querySelector('text')
  text?.setAttribute('x', `${ex - ux * 34}`); text?.setAttribute('y', `${ey - uy * 34 - 14}`)
  return true
}

const AIM_CYCLE = 2800   // ms. 자라남 0~45% → 글자 44~54%에 떠오름 → 78%까지 머묾 → 94%까지 사라짐
const ramp = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)))
/** 되풀이 애니메이션 한 장면. CSS 애니메이션 대신 시간으로 계산한다
 *  (곡선 모양(d)이 마우스를 따라 계속 바뀌어도 자라나던 길이가 처음으로 돌아가지 않게) */
function paintAim(svg: SVGSVGElement, elapsed: number, down: boolean, visible: boolean) {
  // 보임·멈춤 표시도 매 장면 직접 넣는다. 클래스로 두면 React가 다시 그릴 때(서버 상태가 바뀔 때 등) 지워져 화살표가 다시 안 나왔다
  svg.style.opacity = visible ? '1' : '0'
  svg.dataset.down = down ? 'true' : 'false'
  const p = (Math.max(0, elapsed) % AIM_CYCLE) / AIM_CYCLE
  // 서버가 멈췄으면 선이 허브 바로 앞(끝에서 약 56px)에서 멈춰 닿지 못한다. 마우스가 멀어도 중간에서 끊기지 않는다 (화살촉도 보이지 않는다)
  const len = Number(svg.dataset.len) || 0
  const reach = down ? Math.max(0.3, 1 - 56 / Math.max(len, 1)) : 1
  const grow = (1 - (1 - ramp(p, 0, 0.45)) ** 3) * reach   // 끝에서 느려지게
  const fade = 1 - ramp(p, 0.8, 0.94)
  const say = Math.min(ramp(p, 0.44, 0.54), 1 - ramp(p, 0.78, 0.92))
  const reveal = svg.querySelector<SVGPathElement>('mask path'), line = svg.querySelector<SVGGElement>('g'), text = svg.querySelector<SVGTextElement>('text')
  reveal?.style.setProperty('stroke-dashoffset', `${1 - grow}`)
  line?.style.setProperty('opacity', `${fade}`)
  text?.style.setProperty('opacity', `${say}`)
  text?.style.setProperty('transform', `translateY(${(1 - ramp(p, 0.44, 0.54)) * 4}px)`)
}

/** 서버가 멈췄다가 다시 응답하면, 멈춘 동안 실패한 조회(처음 실행 여부·외부 로그인 목록)를 다시 부른다 */
function useServerBack(up: boolean) {
  const qc = useQueryClient()
  const wasDown = useRef(false)
  useEffect(() => {
    if (!up) { wasDown.current = true; return }
    if (!wasDown.current) return
    wasDown.current = false
    void qc.invalidateQueries({ queryKey: ['auth', 'setup'] }); void qc.invalidateQueries({ queryKey: ['auth', 'providers'] })
  }, [up, qc])
}

/** 펼침 상태. 오류가 있거나 다른 인증 화면에서 넘어왔으면 처음부터 펼친다 */
function useReveal(defaultOpen: boolean) {
  const location = useLocation()
  const [params] = useSearchParams()
  const fromAuth = (location.state as { authOpen?: boolean } | null)?.authOpen === true
  const [open, setOpen] = useState(defaultOpen || fromAuth || params.has('error'))
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  return { open, setOpen, box }
}

export function AuthLayout({ title, lead, label, defaultOpen = false, onSubmit, children }: {
  title: string; lead?: string; label?: string; defaultOpen?: boolean; onSubmit: (e: FormEvent) => void; children: ReactNode
}) {
  const { open: wanted, setOpen: setWanted, box } = useReveal(defaultOpen)
  // 서버가 멈춰 있으면 카드를 열지 않고(열려 있었으면 접고) 허브가 "끊긴" 모습으로 알린다. 다시 응답하면 원래대로
  const up = useServerUp()
  const open = wanted && up
  const setOpen = (v: boolean) => { if (!v || up) setWanted(v) }
  useServerBack(up)
  const hub = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)   // Esc로 접고 허브에 포커스를 돌려줄 때는 다시 펼치지 않는다
  const close = () => { setOpen(false); closing.current = true; hub.current?.focus(); closing.current = false }
  // 마우스를 따라가는 빛 번짐: 다시 그리지 않고 CSS 변수만 바꾼다
  const page = useRef<HTMLDivElement>(null)
  const follow = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = page.current, r = el?.getBoundingClientRect()
    if (!el || !r) return
    const x = e.clientX - r.left, y = e.clientY - r.top
    el.style.setProperty('--mx', `${x}px`); el.style.setProperty('--my', `${y}px`)
    el.classList.add(s.pointerIn!)
    const icon = hub.current?.querySelector('svg')?.getBoundingClientRect()
    const svg = aim.current
    if (svg && icon) {
      const on = drawAim(svg, x, y, icon.left + icon.width / 2 - r.left, icon.top + icon.height / 2 - r.top, !open)
      if (on && svg.dataset.visible !== 'true') aimStart.current = performance.now()   // 새로 보일 때만 처음부터. 움직이는 동안은 이어 간다
      svg.setAttribute('data-visible', on ? 'true' : 'false')   // 보임 여부는 DOM에 둔다 (React가 다시 그려도 지워지지 않는다)
    }
  }
  // 마우스에서 허브(로그인 노드)로 이어지는 화살표와 "연결 시작". 펼치면 숨긴다. 장면은 매 프레임 paintAim이 그린다
  const aim = useRef<SVGSVGElement>(null)
  const aimStart = useRef(0)
  useEffect(() => {
    const svg = aim.current
    if (!svg) return
    if (open) svg.setAttribute('data-visible', 'false')
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches   // 움직임 없이 다 보인 장면
    let frame = 0
    const tick = (now: number) => {
      paintAim(svg, still ? AIM_CYCLE * 0.6 : now - aimStart.current, !up, svg.dataset.visible === 'true')
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [open, up])
  const leave = () => { page.current?.classList.remove(s.pointerIn!); aim.current?.setAttribute('data-visible', 'false') }
  return (
    <div ref={page} className={s.page} onPointerMove={follow} onPointerLeave={leave}>
      <div className={s.dots} aria-hidden="true" /><div className={s.spot} aria-hidden="true" /><div className={s.dotsLit} aria-hidden="true" />
      <svg ref={aim} className={s.aim} aria-hidden="true">
        <defs>
          <marker id="aim-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10Z" className={s.aimHead} /></marker>
          {/* 점선이 마우스에서 허브 쪽으로 자라나게 보이는 가림막. 같은 곡선을 굵은 흰 선으로 그려 길이 0→1로 늘린다 */}
          <mask id="aim-reveal" maskUnits="userSpaceOnUse"><path data-aim="" pathLength={1} className={s.aimReveal} /></mask>
        </defs>
        <g className={s.aimLine} mask="url(#aim-reveal)"><path data-aim="" className={s.aimPath} markerEnd="url(#aim-head)" /></g>
        <text className={s.aimText} textAnchor="middle">{up ? '연결 시작' : '연결할 수 없어요'}</text>
      </svg>
      <section className={s.intro} aria-hidden="true">
        <HubArt className={s.hubArt} />
        <div className={s.logo}><LogoMark size={24} /><b>Nexus <em>Canvas</em></b></div>
        <h1>대화에서 시작해<br />노드와 일정으로 이어지는 협업 공간</h1>
        <ul className={s.feat}>
          <li><MessagesSquare size={18} /><span><b>채팅 중심</b>대화 속에서 바로 노드를 만들고 스레드로 이어 갑니다</span></li>
          <li><Network size={18} /><span><b>끝없는 하위 노드</b>큰 일을 단계별로 나누고 진행률을 봅니다</span></li>
          <li><ChartGantt size={18} /><span><b>캔버스 · 타임라인</b>같은 노드를 칸반과 간트로 보고 바로 옮깁니다</span></li>
        </ul>
      </section>
      <section className={s.formWrap}>
        <div ref={box} className={cx(s.stage, open && s.open)}
          onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); close() } }}>
          <button ref={hub} type="button" className={cx(s.hub, !up && s.offline)} aria-label={`${title} 열기`} aria-expanded={open} tabIndex={open ? -1 : 0}
            aria-disabled={!up} aria-describedby={up ? undefined : 'server-down'}
            onMouseEnter={() => setOpen(true)} onClick={() => setOpen(true)} onFocus={() => { if (!closing.current) setOpen(true) }}>
            <HubArt className={s.hubIcon} />
            {/* 서버가 멈췄을 때 허브에 마우스를 올리면(또는 Tab으로 닿으면) 허브 가운데에 떠오른다 */}
            <span className={s.offlineHint} aria-hidden="true">서버와 연결이 안 되고 있어요</span>
          </button>
          <form className={s.form} onSubmit={onSubmit} aria-label={label ?? title} noValidate onFocus={() => setOpen(true)}>
            <span className={s.mark} aria-hidden="true"><LogoMark size={24} /></span>
            <h2>{title}</h2>
            {lead && <p className={s.lead}>{lead}</p>}
            {children}
          </form>
        </div>
        {/* 화면에는 허브·화살표 모양으로만 알리고, 글로는 화면 읽기 프로그램에만 알린다 */}
        <p id="server-down" role="status" className={s.srOnly}>{up ? '' : '서버와 연결이 끊겼어요. 다시 연결되면 열 수 있어요'}</p>
      </section>
    </div>
  )
}
