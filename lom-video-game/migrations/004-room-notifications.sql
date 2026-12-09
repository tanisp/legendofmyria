CREATE FUNCTION myria_notify_room_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.revision IS DISTINCT FROM OLD.revision OR NEW.closed IS DISTINCT FROM OLD.closed THEN
    PERFORM pg_notify('myria_room_revision', TG_TABLE_SCHEMA || ':' || NEW.id || ':' || NEW.revision);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER myria_room_revision_updated
AFTER UPDATE OF revision, closed ON myria_rooms
FOR EACH ROW EXECUTE FUNCTION myria_notify_room_revision();
