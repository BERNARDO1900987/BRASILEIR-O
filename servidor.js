const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { WebcastPushConnection } = require('tiktok-live-connector');

const TIKTOK_USER = "bhzin_19";

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.get('/', (req, res) => res.send('Robo da batalha online'));

let times = [];
let pendente = {};
let timeDoUsuario = {};

io.on('connection', (socket) => {
  socket.on('novaRodada', (novosTimes) => {
    times = novosTimes;
    pendente = {};
    timeDoUsuario = {};
    console.log('Nova rodada:', times);
  });
});

function somar(usuario, time, pontos) {
  io.emit('somar', { time, pontos, usuario });
  console.log(usuario, 'somou', pontos, 'pro', time);
}

const tiktok = new WebcastPushConnection(TIKTOK_USER);

tiktok.on('chat', (data) => {
  const usuario = data.uniqueId;
  const msg = data.comment.trim().toLowerCase();
  const time = times.find(t => t.toLowerCase() === msg);
  if (!time) return;
  timeDoUsuario[usuario] = time;
  if (pendente[usuario] > 0) {
    somar(usuario, time, pendente[usuario]);
    pendente[usuario] = 0;
  }
});

tiktok.on('gift', (data) => {
  if (data.giftType === 1 && !data.repeatEnd) return;
  const usuario = data.uniqueId;
  const pontos = data.diamondCount * (data.repeatCount || 1);
  const time = timeDoUsuario[usuario];
  if (time) somar(usuario, time, pontos);
  else pendente[usuario] = (pendente[usuario] || 0) + pontos;
});

tiktok.connect()
  .then(() => console.log('Conectado na live de', TIKTOK_USER))
  .catch(err => console.log('Live offline ou erro:', err.message));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Servidor na porta', PORT));
