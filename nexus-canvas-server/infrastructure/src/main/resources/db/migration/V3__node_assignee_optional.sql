-- 노드 담당자는 없을 수 있다 (담당자 없는 노드 = 백로그). null이면 담당자 없음.
alter table nodes alter column assignee_id drop not null;
