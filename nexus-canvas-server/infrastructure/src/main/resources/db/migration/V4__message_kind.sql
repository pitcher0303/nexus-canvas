-- 메시지 종류: 작성자(author_id)가 null인지로 시스템 메시지를 가리던 것을 kind로 나눈다.
-- 시스템 메시지에도 행동한 사람을 author_id로 남길 수 있게 하려고. system_type은 시스템 메시지의 세부 종류.
alter table messages add column kind varchar(16) default 'USER' not null;
alter table messages add column system_type varchar(32);

update messages set kind = 'SYSTEM' where author_id is null;

-- 예전 시스템 메시지의 세부 종류는 남긴 문장으로 채운다 (ChannelSystemMessageListener·NodeOriginMessageListener의 문장)
update messages set system_type = 'MEMBER_JOINED'
 where kind = 'SYSTEM' and (body like '%님이 들어왔습니다' or body like '%님을 초대했습니다');
update messages set system_type = 'MEMBER_LEFT'
 where kind = 'SYSTEM' and (body like '%님이 나갔습니다' or body like '%님을 내보냈습니다');
update messages set system_type = 'THREAD_CLOSED' where kind = 'SYSTEM' and body = '스레드가 종료되었습니다';
update messages set system_type = 'THREAD_REOPENED' where kind = 'SYSTEM' and body = '스레드가 다시 열렸습니다';
update messages set system_type = 'NODE_CREATED' where kind = 'SYSTEM' and body like '%노드를 만들었습니다';
