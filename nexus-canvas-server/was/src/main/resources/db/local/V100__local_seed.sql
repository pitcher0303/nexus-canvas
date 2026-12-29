-- 로컬 개발용 사용자 (application-local.yaml의 flyway.locations에 있을 때만 적용된다).
-- 요청에 `X-User-Id: u1` 헤더를 붙이면 그 사용자로 로그인한 것으로 본다.
insert into users (id, login_id, email, name, role, created_at) values
    ('u1', 'admin', 'admin@example.com', '관리자', 'SYSTEM_ADMIN', current_timestamp),
    ('u2', 'seoyeon', 'seoyeon@example.com', '이서연', 'USER', current_timestamp),
    ('u3', 'minjun', 'minjun@example.com', '박민준', 'USER', current_timestamp);
