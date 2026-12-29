-- 노드 형제 순서를 정수(sort_order)에서 문자열 순서 키(sort_rank)로 바꾼다.
-- 키는 0-9a-z 자릿수이고 문자열 사전순이 곧 순서다. 기존 값은 8자리로 0을 채운 홀수(2n+1)로 옮긴다:
-- 끝 자리가 0이 아니고(규칙), 사이에 끼울 키가 항상 있다.
alter table nodes add column sort_rank varchar(64);
update nodes set sort_rank = lpad(cast(sort_order * 2 + 1 as varchar(12)), 8, '0');
alter table nodes alter column sort_rank set not null;
alter table nodes drop column sort_order;
