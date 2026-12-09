CREATE TABLE myria_room_updates (
  room_id text NOT NULL REFERENCES myria_rooms(id) ON DELETE CASCADE,
  revision bigint NOT NULL,
  patch jsonb NOT NULL,
  PRIMARY KEY (room_id, revision)
);
