// Nexus Canvas 로고 그림: 가운데 허브에 노드 셋이 이어진 모양 (public/favicon.svg와 같은 그림).
// 색은 currentColor라 감싸는 쪽이 정한다 (사이드바는 보라 그라데이션 칸 위에 흰색)
export function LogoMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
      <path d="M12 12 12 5.2M12 12 6 16.6M12 12 18 16.6" strokeWidth={1.9} fill="none" />
      <path d="M12 5.2 6 16.6 18 16.6Z" strokeWidth={1.2} fill="none" opacity={0.45} />
      <circle cx={12} cy={12} r={2.9} stroke="none" />
      <circle cx={12} cy={4.6} r={2.3} stroke="none" />
      <circle cx={5.6} cy={17} r={2.3} stroke="none" />
      <circle cx={18.4} cy={17} r={2.3} stroke="none" />
    </svg>
  )
}
