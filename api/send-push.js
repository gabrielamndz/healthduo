import webpush from 'web-push';

export default async function handler(req, res) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:healthduo@vercel.app';

  if (req.method === 'GET') {
    if (!publicKey) {
      return res.status(500).json({
        error: 'Falta VAPID_PUBLIC_KEY en las variables de entorno de Vercel.',
      });
    }
    return res.status(200).json({ publicKey });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!publicKey || !privateKey) {
    return res.status(500).json({
      error: 'Faltan VAPID_PUBLIC_KEY o VAPID_PRIVATE_KEY en Vercel.',
    });
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  try {
    const payloadBody =
      typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { subscription, title, body, url } = payloadBody;

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Falta la suscripción push.' });
    }

    const notificationPayload = JSON.stringify({
      title: title || 'HealthDuo',
      body: body || 'Nueva actividad en HealthDuo',
      url: url || '/',
    });

    await webpush.sendNotification(subscription, notificationPayload);
    return res.status(200).json({ ok: true });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      ok: false,
      error: err.message || 'No se pudo enviar la notificación.',
      statusCode: status,
    });
  }
}
