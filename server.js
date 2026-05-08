const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static(path.join(__dirname, 'public')));

const rooms = new Map();

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, { task: '', users: new Map(), revealed: false });
  }
  return rooms.get(roomId);
}

function roomState(room, forUserId) {
  const users = [];
  for (const [id, u] of room.users) {
    users.push({
      id,
      name: u.name,
      voted: u.vote !== null,
      vote: room.revealed ? u.vote : null,
      isYou: id === forUserId,
    });
  }

  let average = null;
  if (room.revealed) {
    const votes = [...room.users.values()].map(u => u.vote).filter(v => v !== null);
    if (votes.length) average = votes.reduce((a, b) => a + b, 0) / votes.length;
  }

  return { task: room.task, users, revealed: room.revealed, average };
}

function broadcast(room) {
  for (const [id, u] of room.users) {
    if (u.ws.readyState === 1) {
      u.ws.send(JSON.stringify({ type: 'state', state: roomState(room, id) }));
    }
  }
}

function allVoted(room) {
  return room.users.size > 0 && [...room.users.values()].every(u => u.vote !== null);
}

wss.on('connection', (ws, req) => {
  const params = new URL(req.url, 'http://x');
  const roomId = (params.searchParams.get('room') || 'default').toUpperCase();
  const userId = uuidv4();
  let room = null;

  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'join') {
      room = getOrCreateRoom(roomId);
      room.users.set(userId, { name: String(msg.name).slice(0, 30), vote: null, ws });
      broadcast(room);
      return;
    }

    if (!room) return;

    if (msg.type === 'setTask') {
      room.task = String(msg.task || '').slice(0, 200);
      broadcast(room);
    }

    if (msg.type === 'vote' && !room.revealed) {
      const val = Number(msg.value);
      if (Number.isInteger(val) && val >= 0 && val <= 10) {
        const u = room.users.get(userId);
        if (u) u.vote = val;
        if (allVoted(room)) room.revealed = true;
        broadcast(room);
      }
    }

    if (msg.type === 'reveal') {
      room.revealed = true;
      broadcast(room);
    }

    if (msg.type === 'reset') {
      room.revealed = false;
      for (const u of room.users.values()) u.vote = null;
      broadcast(room);
    }
  });

  ws.on('close', () => {
    if (!room) return;
    room.users.delete(userId);
    if (room.users.size === 0) {
      rooms.delete(roomId);
    } else {
      if (allVoted(room) && !room.revealed) room.revealed = true;
      broadcast(room);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Planning Poker → http://localhost:${PORT}`));
