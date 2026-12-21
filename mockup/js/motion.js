// 모션: 화면 전환, 방금 바뀐 요소 강조, 펼침, 알림 벨 흔들기
// 전체를 다시 그리는 구조라 "다음 렌더에서 이 요소에 이 효과" 방식으로 표시한다
NX.motion = {
  marks: new Map(),
  // id: 요소의 data-flash 값, cls: flash(강조) | slide(펼침) | drop(놓기) | fresh(새 메시지)
  mark(id, cls = 'flash') { NX.motion.marks.set(String(id), cls); },
  restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); },
  pop(el) { NX.motion.restart(el, 'pop-in'); },
  ring() { const b = NX.$('#bell'); if (b) NX.motion.restart(b, 'ring'); },
  apply(routeChanged) {
    const c = NX.$('.content');
    if (c && routeChanged) c.classList.add('page-enter');
    NX.motion.marks.forEach((cls, id) => NX.$$(`[data-flash="${id}"]`).forEach((el) => el.classList.add(cls)));
    NX.motion.marks.clear();
  },
};
