// 로그인: 자체 계정 + GitLab / Keycloak OAuth
NX.views.login = {
  bare: true,
  render: () => `<div class="login-wrap"><div class="login-art">
      ${NX.logo(true)}
      <h2>대화에서 시작해<br>티켓과 일정으로 이어지는 협업 공간</h2>
      <ul class="login-feat">
        <li>${NX.icon('chat', 18)}<span><b>채팅 중심</b> 대화 속에서 바로 티켓을 만들고 공유합니다</span></li>
        <li>${NX.icon('layers', 18)}<span><b>무제한 하위 티켓</b> 대표 티켓 아래로 단계를 계속 나눕니다</span></li>
        <li>${NX.icon('gantt', 18)}<span><b>간트 ↔ 스프린트</b> 같은 일정을 두 가지로 보고 바로 옮깁니다</span></li>
      </ul>
    </div><div class="login-side"><div class="login-card">
      <h1>로그인</h1><p class="muted">사내 계정으로 로그인하세요</p>
      <form data-act="login">
        <label>아이디<input value="minjun.kim" required></label>
        <label>비밀번호<input type="password" value="password" required></label>
        <button class="btn primary block lg">로그인</button>
      </form>
      <div class="divider"><span>또는</span></div>
      <button class="btn block oauth" data-act="oauth" data-p="GitLab">${NX.icon('gitlab', 18, 'gl')}GitLab으로 계속하기</button>
      <button class="btn block oauth" data-act="oauth" data-p="Keycloak">${NX.icon('key', 18, 'kc')}Keycloak (사내 SSO)으로 계속하기</button>
      <p class="muted small center">계정이 없으면 시스템 관리자에게 문의하세요</p>
    </div></div></div>`,
};
NX.on('submit', '[data-act=login]', (e) => { e.preventDefault(); location.hash = '#/dashboard'; });
NX.on('click', '[data-act=oauth]', (e, el) => {
  el.classList.add('loading');
  NX.ui.toast(`${el.dataset.p} 인증 페이지로 이동합니다 (목업)`);
  setTimeout(() => { location.hash = '#/dashboard'; }, 800);
});
