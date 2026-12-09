import { putRoom, restoreRoom, storedRoomColumns } from './online-postgres.mjs';

const gameAccount=/^[a-z0-9][a-z0-9_-]{2,23}$/;
const oldAccount=/^studio:[1-9][0-9]*$/;

export async function transferGameAccount(pool,{from,to,developer}) {
  if (!oldAccount.test(from)||!gameAccount.test(to)||!gameAccount.test(developer)||to===developer) {
    throw Error('Use one legacy Studio account and two distinct existing game accounts.');
  }
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout='5s'");
    await client.query('LOCK TABLE myria_accounts,myria_rooms,myria_host_lobbies,myria_completed,myria_offline,myria_presence,myria_sessions IN SHARE ROW EXCLUSIVE MODE');
    const accounts=await client.query(`SELECT username,data FROM myria_accounts
      WHERE username=ANY($1::text[]) AND data->>'active' IS DISTINCT FROM 'false'`,[[to,developer]]);
    if (accounts.rowCount!==2) throw Error('Both active game accounts must exist before the transfer.');
    const player=accounts.rows.find(entry=>entry.username===to);
    const seatName=player.data.displayName||to;
    const {rows}=await client.query(`SELECT ${storedRoomColumns} FROM myria_rooms r WHERE members @> ARRAY[$1]::text[]`,[from]);
    const rooms=rows.map(restoreRoom);
    if (rooms.some(state=>state.seats.some(seat=>seat.user===to))) {
      throw Error('A room already contains both accounts. Resolve its seats before transfer.');
    }
    const {rows:archives}=await client.query('SELECT archive_id,record FROM myria_completed WHERE members @> ARRAY[$1]::text[]',[from]);
    if (archives.some(({record})=>record.players.some(seat=>seat.user===to))) {
      throw Error('A finished run already contains both accounts. Resolve its history before transfer.');
    }
    const hosts=await client.query('SELECT username,room_id FROM myria_host_lobbies WHERE username=ANY($1::text[])',[[from,to]]);
    if (hosts.rowCount>1) throw Error('Close the destination account’s new lobby before transferring the old one.');
    const replace=seat=>seat.user===from?{...seat,user:to,name:seatName,username:to}:seat;
    for (const state of rooms) {
      await putRoom(client,{...state,seats:state.seats.map(replace),revision:state.revision+1});
    }
    await client.query('UPDATE myria_host_lobbies SET username=$2 WHERE username=$1',[from,to]);
    await client.query('UPDATE myria_presence SET username=$2 WHERE username=$1',[from,to]);
    for (const {archive_id,record} of archives) {
      const players=record.players.map(replace);
      await client.query('UPDATE myria_completed SET members=$2,record=$3 WHERE archive_id=$1',
        [archive_id,players.map(seat=>seat.user),JSON.stringify({...record,players})]);
    }
    let offline=0;
    for (const oldOwner of [from,'player:'+to]) {
      const moved=await client.query(`INSERT INTO myria_offline (username,id,display,summary,replay,erased)
        SELECT $2,id,$3,summary,replay,erased FROM myria_offline WHERE username=$1
        ON CONFLICT (username,id) DO UPDATE SET
          erased=myria_offline.erased OR excluded.erased,
          summary=CASE WHEN myria_offline.erased OR excluded.erased THEN NULL
            ELSE COALESCE(myria_offline.summary,excluded.summary) END,
          replay=CASE WHEN myria_offline.erased OR excluded.erased THEN NULL
            ELSE COALESCE(myria_offline.replay,excluded.replay) END`,[oldOwner,to,seatName]);
      offline+=moved.rowCount;
      await client.query('DELETE FROM myria_offline WHERE username=$1',[oldOwner]);
    }
    await client.query('DELETE FROM myria_sessions WHERE username=$1 AND studio IS NOT NULL',[from]);
    await client.query(`UPDATE myria_accounts SET data=jsonb_set(data,'{developer}','true')
      WHERE username=ANY($1::text[])`,[[to,developer]]);
    await client.query('COMMIT');
    return {rooms:rooms.length,archives:archives.length,offline,roles:accounts.rowCount};
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
