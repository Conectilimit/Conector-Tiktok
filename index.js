const { WebcastPushConnection } = require('tiktok-live-connector');
const { WebSocketServer } = require('ws');

const username = process.env.USERNAME || process.argv[2];
const wss = new WebSocketServer({ port: process.env.PORT || 8080 });

function broadcast(event) {
  const payload = JSON.stringify({
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    ...event
  });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
}

if (!username) {
  console.error('Erro: informe o usuário da live via USERNAME ou argumento.');
  process.exit(1);
}

const tiktok = new WebcastPushConnection(username);

tiktok.connect()
  .then(state => console.log(`Conectado à live, roomId: ${state.roomId}`))
  .catch(err => console.error('Erro ao conectar:', err));

tiktok.on('chat', data => {
  broadcast({
    tipo: 'comentario',
    usuario: data.uniqueId,
    texto: data.comment,
    avatar_url: data.profilePictureUrl || ''
  });
});

tiktok.on('like', data => {
  broadcast({
    tipo: 'curtida',
    usuario: data.uniqueId,
    quantidade: data.likeCount || 1,
    avatar_url: data.profilePictureUrl || ''
  });
});

tiktok.on('gift', data => {
  // Evita disparar várias vezes em presentes com combo antes de finalizar
  if (data.giftType === 1 && !data.repeatEnd) return;

  const totalAmount = (data.diamondCount || 1) * (data.repeatCount || 1);
  broadcast({
    tipo: 'presente',
    usuario: data.uniqueId,
    quantidade: totalAmount,
    gift_nome: data.giftName || '',
    avatar_url: data.profilePictureUrl || ''
  });
});
      
