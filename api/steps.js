const PROJECT_ID = 'healthduo-b8e94';

function getTodayMadridKey() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

function parseFirestoreFields(fields = {}) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    if ('stringValue' in v) out[k] = v.stringValue;
    else if ('integerValue' in v) out[k] = Number(v.integerValue);
    else if ('doubleValue' in v) out[k] = Number(v.doubleValue);
    else if ('booleanValue' in v) out[k] = Boolean(v.booleanValue);
  }
  return out;
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const body =
      typeof req.body === 'string'
        ? JSON.parse(req.body || '{}')
        : req.body || {};
    const token = String(req.query?.token || body.token || '').trim();
    const rawSteps = req.query?.pasos ?? req.query?.steps ?? body.pasos ?? body.steps;
    const customDate = String(req.query?.date || body.date || '').trim();

    if (!token) {
      return res.status(400).json({ ok: false, error: 'Falta el parámetro token.' });
    }

    const stepsNum = Math.max(0, Math.round(Number(rawSteps) || 0));
    const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(customDate)
      ? customDate
      : getTodayMadridKey();

    const docUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/shortcutTokens/${encodeURIComponent(
      token
    )}`;

    const getRes = await fetch(docUrl);
    if (!getRes.ok) {
      return res.status(404).json({
        ok: false,
        error: 'Token no encontrado. Abre HealthDuo en el iPhone para activarlo.',
      });
    }

    const docJson = await getRes.json();
    const tokenData = parseFirestoreFields(docJson.fields || {});

    const patchUrl = `${docUrl}?updateMask.fieldPaths=lastSteps&updateMask.fieldPaths=lastDate&updateMask.fieldPaths=updatedAtMs`;
    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          lastSteps: { integerValue: String(stepsNum) },
          lastDate: { stringValue: dateKey },
          updatedAtMs: { integerValue: String(Date.now()) },
        },
      }),
    });

    if (!patchRes.ok) {
      const errTxt = await patchRes.text();
      return res.status(500).json({
        ok: false,
        error: 'No se pudo guardar en Firestore. Revisa las reglas de shortcutTokens.',
        detail: errTxt,
      });
    }

    // Enviar aviso push si alcanzó la meta y existe suscripción de pareja
    const goal = Number(tokenData.stepsGoal) || 10000;
    if (
      stepsNum >= goal &&
      tokenData.partnerPushJson &&
      tokenData.lastNotifiedDate !== dateKey
    ) {
      try {
        const webpush = (await import('web-push')).default;
        const publicKey = process.env.VAPID_PUBLIC_KEY;
        const privateKey = process.env.VAPID_PRIVATE_KEY;
        const subject = process.env.VAPID_SUBJECT || 'mailto:healthduo@vercel.app';
        if (publicKey && privateKey) {
          webpush.setVapidDetails(subject, publicKey, privateKey);
          const sub = JSON.parse(tokenData.partnerPushJson);
          const name = tokenData.firstName || 'Tu pareja';
          await webpush.sendNotification(
            sub,
            JSON.stringify({
              title: 'HealthDuo 👟🔥',
              body: `${name} ha completado ${stepsNum.toLocaleString('es-ES')} pasos en Apple Salud`,
              url: '/',
            })
          );
          await fetch(`${docUrl}?updateMask.fieldPaths=lastNotifiedDate`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fields: { lastNotifiedDate: { stringValue: dateKey } },
            }),
          });
        }
      } catch {
        // Ignorar fallo opcional de push en background
      }
    }

    return res.status(200).json({
      ok: true,
      date: dateKey,
      steps: stepsNum,
      goal,
      goalReached: stepsNum >= goal,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || 'Error interno en /api/steps',
    });
  }
}
