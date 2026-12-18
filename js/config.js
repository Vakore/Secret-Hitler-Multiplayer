// When the game is hosted on a static site (e.g. GitHub Pages) multiplayer needs the Node server running elsewhere.
// Put its address here, e.g. 'wss://secret-hitler-multiplayer.onrender.com'. Leave empty if the server hosts the page itself.
window.SH_SERVER = 'wss://secret-hitler-multiplayer.onrender.com';

// Optional: extra ICE servers for voice chat. Players on different networks (e.g. phone + laptop) often need a TURN relay.
// Get free credentials at https://www.metered.ca/tools/openrelay/ (or any TURN provider), then e.g.:
// window.SH_ICE = [{ urls: ['turn:YOUR-HOST:80', 'turn:YOUR-HOST:443?transport=tcp'], username: 'USER', credential: 'PASS' }];
window.SH_ICE = [{ urls: ['turn:standard.relay.metered.ca:80', 'turn:standard.relay.metered.ca:80?transport=tcp', 'turn:standard.relay.metered.ca:443', 'turns:standard.relay.metered.ca:443?transport=tcp'], username: 'bd613293330d457706e0b38a', credential: '1C23FvWAsOs84spu' }];
