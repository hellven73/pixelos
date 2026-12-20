-- PixelChat: private, invitation-only conversations using the existing PixelID session checks.
create schema pixelchat_private;
revoke all on schema pixelchat_private from public, anon, authenticated;
grant usage on schema pixelchat_private to authenticated;
create table pixelchat_private.contacts (
  user_id uuid primary key references auth.users on delete cascade,
  code uuid unique not null default gen_random_uuid()
);
create table pixelchat_private.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  created_at timestamptz not null default now()
);
create table pixelchat_private.members (
  room_id uuid references pixelchat_private.rooms on delete cascade,
  user_id uuid references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(room_id,user_id)
);
create index pixelchat_members_user on pixelchat_private.members(user_id, room_id);
create table pixelchat_private.invites (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references pixelchat_private.rooms on delete cascade,
  sender_id uuid not null references auth.users on delete cascade,
  recipient_id uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now()
);
create index pixelchat_invites_recipient on pixelchat_private.invites(recipient_id,created_at desc);
create index pixelchat_invites_sender on pixelchat_private.invites(sender_id,created_at desc);
create table pixelchat_private.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references pixelchat_private.rooms on delete cascade,
  sender_id uuid not null references auth.users on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index pixelchat_messages_room on pixelchat_private.messages(room_id,created_at desc);
create index pixelchat_messages_sender on pixelchat_private.messages(sender_id,created_at desc);
create table pixelchat_private.blocks (
  blocker uuid references auth.users on delete cascade,
  blocked uuid references auth.users on delete cascade,
  primary key(blocker,blocked)
);
alter table pixelchat_private.contacts enable row level security;
alter table pixelchat_private.rooms enable row level security;
alter table pixelchat_private.members enable row level security;
alter table pixelchat_private.invites enable row level security;
alter table pixelchat_private.messages enable row level security;
alter table pixelchat_private.blocks enable row level security;
revoke all on all tables in schema pixelchat_private from public, anon, authenticated;

create function pixelchat_private.blocked_pair(a uuid,b uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select 1 from pixelchat_private.blocks x where (x.blocker=a and x.blocked=b) or (x.blocker=b and x.blocked=a))
 or exists(select 1 from public.pixelid_blocks x where (x.blocker=a and x.blocked=b) or (x.blocker=b and x.blocked=a))
$$;
revoke all on function pixelchat_private.blocked_pair(uuid,uuid) from public, anon, authenticated;
create function pixelchat_private.action(operation text, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid := pixelid_private.portal_user();
 room uuid; other uuid; item uuid; txt text; v_code uuid; result jsonb; inv pixelchat_private.invites%rowtype;
begin
 if me is null then raise exception 'Sign in to PixelID and complete account verification.'; end if;
 if operation <> 'snapshot' then
   perform pg_advisory_xact_lock(hashtextextended(me::text,0));
 end if;
 if operation='snapshot' then
   insert into pixelchat_private.contacts(user_id) values(me) on conflict(user_id) do nothing;
   room := nullif(payload->>'room','')::uuid;
   select jsonb_build_object(
     'code',(select c.code from pixelchat_private.contacts c where c.user_id=me),
     'rooms',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'title',r.title,'owner',r.owner_id=me,'count',(select count(*) from pixelchat_private.members m2 where m2.room_id=r.id)) order by r.created_at desc)
       from pixelchat_private.rooms r join pixelchat_private.members m on m.room_id=r.id where m.user_id=me),'[]'::jsonb),
     'invites',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'room',r.title,'sender',coalesce(p.display_name,'PixelID member'),'senderId',i.sender_id) order by i.created_at desc)
       from pixelchat_private.invites i join pixelchat_private.rooms r on r.id=i.room_id left join public.pixelid_profiles p on p.id=i.sender_id
       where i.recipient_id=me and i.status='pending' and i.created_at>now()-interval '7 days' and not pixelchat_private.blocked_pair(me,i.sender_id)
       and exists(select 1 from pixelchat_private.members owner_member where owner_member.room_id=i.room_id and owner_member.user_id=i.sender_id)),'[]'::jsonb),
     'messages',coalesce((select jsonb_agg(to_jsonb(v) order by v.created_at,v.id) from
       (select m.id,m.body,m.created_at,m.sender_id,coalesce(p.display_name,'PixelID member') as sender,m.sender_id=me as mine
       from pixelchat_private.messages m left join public.pixelid_profiles p on p.id=m.sender_id
       where m.room_id=room and exists(select 1 from pixelchat_private.members mm where mm.room_id=room and mm.user_id=me)
       and not pixelchat_private.blocked_pair(me,m.sender_id) order by m.created_at desc,m.id desc limit 100) v),'[]'::jsonb)
   ) into result;
   return result;
 elsif operation='create' then
   txt := trim(coalesce(payload->>'title',''));
   if char_length(txt) not between 1 and 60 then raise exception 'Enter a name of 1–60 characters.'; end if;
   if (select count(*) from pixelchat_private.members where user_id=me)>=30 then raise exception 'You can join up to 30 rooms.'; end if;
   insert into pixelchat_private.rooms(owner_id,title) values(me,txt) returning id into room;
   insert into pixelchat_private.members values(room,me,now());
   return jsonb_build_object('room',room);
 elsif operation='rotate' then
   insert into pixelchat_private.contacts(user_id) values(me) on conflict(user_id) do update set code=gen_random_uuid();
 elsif operation='invite' then
   room := (payload->>'room')::uuid; v_code := (payload->>'code')::uuid;
   if not exists(select 1 from pixelchat_private.rooms r join pixelchat_private.members m on r.id=m.room_id where r.id=room and r.owner_id=me and m.user_id=me) then raise exception 'Only a room owner can send invitations.'; end if;
   if (select count(*) from pixelchat_private.invites where sender_id=me and created_at>now()-interval '1 day')>=10 then raise exception 'Daily invitation limit reached.'; end if;
   select c.user_id into other from pixelchat_private.contacts c where c.code=v_code for update;
   if other is null or other=me or pixelchat_private.blocked_pair(me,other) or exists(select 1 from pixelchat_private.members where room_id=room and user_id=other) then raise exception 'Invitation code is not available.'; end if;
   if (select count(*) from pixelchat_private.members where room_id=room)>=12 then raise exception 'Room is full.'; end if;
   insert into pixelchat_private.invites(room_id,sender_id,recipient_id) values(room,me,other);
   update pixelchat_private.contacts set code=gen_random_uuid() where user_id=other;
 elsif operation in ('accept','decline') then
   item := (payload->>'id')::uuid;
   select * into inv from pixelchat_private.invites where id=item and recipient_id=me and status='pending' and created_at>now()-interval '7 days' for update;
   if not found then raise exception 'Invitation is no longer available.'; end if;
   if operation='accept' then
     perform 1 from pixelchat_private.rooms where id=inv.room_id for update;
     if pixelchat_private.blocked_pair(me,inv.sender_id) or not exists(select 1 from pixelchat_private.members where room_id=inv.room_id and user_id=inv.sender_id) then raise exception 'Invitation is no longer available.'; end if;
     if (select count(*) from pixelchat_private.members where room_id=inv.room_id)>=12 or (select count(*) from pixelchat_private.members where user_id=me)>=30 then raise exception 'Room or account limit reached.'; end if;
     insert into pixelchat_private.members values(inv.room_id,me,now()) on conflict do nothing;
     update pixelchat_private.invites set status='accepted' where id=item;
     return jsonb_build_object('room',inv.room_id);
   end if;
   update pixelchat_private.invites set status='declined' where id=item;
 elsif operation='send' then
   room := (payload->>'room')::uuid; txt := trim(coalesce(payload->>'body',''));
   if not exists(select 1 from pixelchat_private.members where room_id=room and user_id=me) then raise exception 'This room is not available.'; end if;
   if char_length(txt) not between 1 and 2000 then raise exception 'Message must contain 1–2000 characters.'; end if;
   if (select count(*) from pixelchat_private.messages where sender_id=me and created_at>now()-interval '1 minute')>=30 then raise exception 'Please wait before sending more messages.'; end if;
   insert into pixelchat_private.messages(room_id,sender_id,body) values(room,me,txt);
 elsif operation='leave' then
   room := (payload->>'room')::uuid;
   delete from pixelchat_private.members where room_id=room and user_id=me;
   update pixelchat_private.invites set status='declined' where room_id=room and sender_id=me and status='pending';
 elsif operation in ('block','report') then
   item := (payload->>'id')::uuid;
   select m.sender_id into other from pixelchat_private.messages m join pixelchat_private.members mm on mm.room_id=m.room_id and mm.user_id=me where m.id=item;
   if other is null or other=me then raise exception 'Message is not available.'; end if;
   if operation='block' then
     insert into pixelchat_private.blocks values(me,other) on conflict do nothing;
     update pixelchat_private.invites set status='declined' where recipient_id=me and sender_id=other and status='pending';
   else
     txt := trim(coalesce(payload->>'reason',''));
     if char_length(txt) not between 1 and 300 then raise exception 'Enter a report reason.'; end if;
     if (select count(*) from public.pixelid_reports where reporter=me and created_at>now()-interval '1 day')>=10 then raise exception 'Daily report limit reached.'; end if;
     insert into public.pixelid_reports(reporter,subject,reason,status) values(me,other,'PixelChat message '||item::text||': '||txt,'pending');
   end if;
 else raise exception 'Unknown action.';
 end if;
 return '{"ok":true}'::jsonb;
end
$$;
revoke all on function pixelchat_private.action(text,jsonb) from public, anon, authenticated;
grant execute on function pixelchat_private.action(text,jsonb) to authenticated;
create function public.pixelchat_action(operation text,payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select pixelchat_private.action(operation,payload) $$;
revoke all on function public.pixelchat_action(text,jsonb) from public, anon, authenticated;
grant execute on function public.pixelchat_action(text,jsonb) to authenticated;
