-- 전체 공개 스페이스: 모든 사용자가 멤버인 스페이스 (만들 때 관리자가 켠다, 끌 수 없다)
alter table spaces add column open_to_all boolean default false not null;
