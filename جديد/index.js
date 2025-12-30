const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;

let players = [];

const wss = new WebSocket.Server({ port: PORT }, () => {
    console.log(`[GameServer] Running on port ${PORT}`);
});

wss.on('connection', (ws, req) => {
    const player = {
        id: Math.random().toString(36).substr(2, 9),
        x: Math.floor(Math.random() * 5000),
        y: Math.floor(Math.random() * 5000),
        size: 30,
        ws: ws
    };
    
    players.push(player);
    console.log(`[Join] Player ${player.id} connected.`);

    ws.send(JSON.stringify({ type: 'welcome', id: player.id }));

    ws.on('message', (data) => {
        try {
            const msg = JSON.parse(data);
            if (msg.type === 'move') {
                player.x = msg.x;
                player.y = msg.y;
            }
            broadcastUpdates();
        } catch (e) {}
    });

    ws.on('close', () => {
        players = players.filter(p => p.id !== player.id);
        console.log(`[Leave] Player ${player.id} disconnected.`);
    });

    ws.on('error', (err) => {
        console.error(`[SocketError] ${err.message}`);
    });
});

function broadcastUpdates() {
    const gameState = players.map(p => ({
        id: p.id,
        x: p.x,
        y: p.y,
        size: p.size
    }));

    const updatePacket = JSON.stringify({ type: 'update', players: gameState });

    players.forEach(p => {
        if (p.ws.readyState === WebSocket.OPEN) {
            p.ws.send(updatePacket);
        }
    });
}

process.on('uncaughtException', (err) => console.error('Critical Error:', err));