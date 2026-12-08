function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isIOSDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

export function isStandalonePWA() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch (e) {
    console.error('Error registrando Service Worker:', e);
    return null;
  }
}

export async function subscribeDeviceToPush() {
  if (isIOSDevice() && !isStandalonePWA()) {
    return {
      ok: false,
      message:
        'En iPhone debes abrir HealthDuo desde el icono de la pantalla de inicio (no desde Safari) para activar notificaciones.',
    };
  }

  if (!isPushSupported()) {
    return {
      ok: false,
      message:
        'Este navegador no admite notificaciones push. Asegúrate de tener iOS 16.4 o superior y abrirla desde el icono instalado.',
    };
  }

  // En iOS, requestPermission DEBE ejecutarse directamente tras el toque del usuario
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      ok: false,
      message:
        'Permiso denegado. Si quieres activarlas luego, ve a Ajustes del iPhone → Notificaciones → HealthDuo.',
    };
  }

  const reg = (await registerServiceWorker()) || (await navigator.serviceWorker.ready);
  await navigator.serviceWorker.ready;

  const res = await fetch('/api/send-push');
  const data = await res.json();
  if (!res.ok || !data.publicKey) {
    return {
      ok: false,
      message:
        data.error ||
        'Falta configurar las claves VAPID en Vercel (Settings → Environment Variables).',
    };
  }

  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    try {
      await sub.unsubscribe();
    } catch {
      // continuar con nueva suscripción
    }
  }

  sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(data.publicKey),
  });

  return {
    ok: true,
    subscription: sub.toJSON(),
  };
}

export async function sendPushNotification({ subscription, title, body, url = '/' }) {
  if (!subscription || !subscription.endpoint) return { ok: false };
  try {
    const res = await fetch('/api/send-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription, title, body, url }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch (err) {
    console.error('Error llamando a /api/send-push:', err);
    return { ok: false, error: err.message };
  }
}
