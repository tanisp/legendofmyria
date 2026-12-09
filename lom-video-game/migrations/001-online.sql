CREATE TABLE myria_accounts (
  username text PRIMARY KEY,
  data jsonb NOT NULL
);
CREATE TABLE myria_sessions (
  token_hash text PRIMARY KEY,
  username text NOT NULL,
  expires bigint NOT NULL,
  guest boolean NOT NULL
);
CREATE INDEX myria_sessions_account ON myria_sessions(username);
CREATE INDEX myria_sessions_expiry ON myria_sessions(expires);
CREATE TABLE myria_attempts (
  key text PRIMARY KEY,
  data jsonb NOT NULL
);
CREATE TABLE myria_rooms (
  id text PRIMARY KEY,
  host text NOT NULL,
  members text[] NOT NULL,
  revision bigint NOT NULL,
  phase text,
  closed boolean NOT NULL,
  listed boolean NOT NULL,
  directory jsonb NOT NULL,
  state jsonb NOT NULL
);
CREATE INDEX myria_rooms_host ON myria_rooms(host);
CREATE INDEX myria_rooms_members ON myria_rooms USING gin(members);
CREATE INDEX myria_rooms_open ON myria_rooms(id) WHERE listed AND NOT closed AND phase IS NULL;
CREATE TABLE myria_host_lobbies (
  username text PRIMARY KEY,
  room_id text NOT NULL
);
CREATE TABLE myria_action_receipts (
  room_id text NOT NULL REFERENCES myria_rooms(id) ON DELETE CASCADE,
  run_id bigint NOT NULL,
  action_key text NOT NULL,
  receipt jsonb NOT NULL,
  PRIMARY KEY (room_id, run_id, action_key)
);
CREATE TABLE myria_replay_frames (
  room_id text NOT NULL REFERENCES myria_rooms(id) ON DELETE CASCADE,
  run_id bigint NOT NULL,
  ordinal integer NOT NULL,
  frame jsonb NOT NULL,
  PRIMARY KEY (room_id, run_id, ordinal)
);
CREATE TABLE myria_presence (
  room_id text NOT NULL REFERENCES myria_rooms(id) ON DELETE CASCADE,
  username text NOT NULL,
  expires bigint NOT NULL,
  data jsonb NOT NULL,
  PRIMARY KEY(room_id,username)
);
CREATE INDEX myria_presence_expiry ON myria_presence(expires);
CREATE TABLE myria_completed (
  archive_id text PRIMARY KEY,
  members text[] NOT NULL,
  record jsonb NOT NULL
);
CREATE INDEX myria_completed_members ON myria_completed USING gin(members);
CREATE TABLE myria_offline (
  username text NOT NULL,
  id text NOT NULL,
  display text NOT NULL,
  summary jsonb,
  replay jsonb,
  erased boolean NOT NULL DEFAULT false,
  PRIMARY KEY(username,id)
);
