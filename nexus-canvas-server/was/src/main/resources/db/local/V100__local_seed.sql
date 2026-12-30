-- 로컬 개발용 사용자 (application-local.yaml의 flyway.locations에 있을 때만 적용된다).
-- 요청에 `X-User-Id: u1` 헤더를 붙이면 그 사용자로 로그인한 것으로 본다.
-- 비밀번호 로그인(POST /api/auth/login)은 아이디와 같은 값이다 (admin/admin, seoyeon/seoyeon, minjun/minjun).
insert into users (id, login_id, email, name, role, created_at) values
    ('u1', 'admin', 'admin@example.com', '관리자', 'SYSTEM_ADMIN', current_timestamp),
    ('u2', 'seoyeon', 'seoyeon@example.com', '이서연', 'USER', current_timestamp),
    ('u3', 'minjun', 'minjun@example.com', '박민준', 'USER', current_timestamp);

-- bcrypt 해시 (비밀번호 = 아이디)
insert into user_credentials (user_id, password_hash, version) values
    ('u1', '$2a$10$S74yZx0V2Y.AvCI.AT47r.EFEfUSQkiAL5PBftzSkEsePtZrZPg5S', 0),
    ('u2', '$2a$10$AJzzqwNSGCVl/tBjk1/MuenzMDKGliw8HoL7Oglguv8vfHfd4lGcS', 0),
    ('u3', '$2a$10$6NjnTuRYTT/BrX77extTluSXs6XcHDXDX2i7EfahbH/FMDLcgJ1S2', 0);
