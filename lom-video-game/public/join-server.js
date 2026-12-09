document.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();
  try {
    const url=new URL(document.querySelector('#address').value.trim());
    const local=/^(?:localhost|127\.0\.0\.1|\[::1\]|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})$/;
    if (url.username||url.password||!(url.protocol==='https:'||url.protocol==='http:'&&local.test(url.hostname))) {
      throw new Error('Enter an HTTPS link or a local network address.');
    }
    if (!['/','/lom/game','/lom/game/'].includes(url.pathname)) {
      throw new Error('Enter the game address shown in LOM Server.');
    }
    const room=url.searchParams.get('room');
    if (room&&!/^[\w-]{12}$/.test(room)) throw new Error('That invite link has an invalid room code.');
    const game=new URL('/lom/game/',url.origin);
    if (room) game.searchParams.set('room',room);
    location.assign(game);
  } catch (error) {
    document.querySelector('[role=alert]').textContent=error.message;
  }
});
