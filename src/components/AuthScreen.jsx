import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Heart, Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { auth, db } from '../firebase';
import { DEFAULT_GOALS } from '../utils/habits';
import { generateInviteCode } from '../utils/dates';

function mapFirebaseError(code) {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Ese correo ya tiene una cuenta registrada. Prueba a iniciar sesión.';
    case 'auth/invalid-email':
      return 'El formato del correo no es válido.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Correo o contraseña incorrectos.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.';
    default:
      return 'No se pudo completar el acceso. Revisa tu conexión e inténtalo otra vez.';
  }
}

export default function AuthScreen() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'register') {
        if (!firstName.trim() || !lastName.trim()) {
          setError('Introduce tu nombre y apellidos.');
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        const uid = cred.user.uid;
        const inviteCode = generateInviteCode();

        await setDoc(doc(db, 'users', uid), {
          uid,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim().toLowerCase(),
          inviteCode,
          goals: DEFAULT_GOALS,
          createdAt: serverTimestamp(),
        });

        await setDoc(doc(db, 'inviteCodes', inviteCode), {
          code: inviteCode,
          uid,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          used: false,
          createdAt: serverTimestamp(),
        });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(mapFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-center px-5 py-10 safe-top safe-bottom">
      <div className="max-w-md w-full mx-auto">
        {/* Cabecera */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 rounded-[22px] bg-[#1F201D] flex items-center justify-center shadow-md mb-4">
            <div className="flex items-center -space-x-1.5">
              <span className="w-5 h-5 rounded-full bg-[#DCE5D8] block" />
              <span className="w-5 h-5 rounded-full bg-[#EDD5E2] block" />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#1F201D]">
            HealthDuo
          </h1>
          <p className="text-sm text-[#7B756C] mt-1.5 max-w-xs">
            Hábitos saludables y pique sano cada día con tu pareja.
          </p>
        </div>

        {/* Selector Login / Registro */}
        <div className="bg-[#EFEAE0] p-1 rounded-2xl grid grid-cols-2 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${
              mode === 'login'
                ? 'bg-white text-[#1F201D] shadow-sm'
                : 'text-[#7B756C]'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${
              mode === 'register'
                ? 'bg-white text-[#1F201D] shadow-sm'
                : 'text-[#7B756C]'
            }`}
          >
            Crear cuenta
          </button>
        </div>

        {/* Formulario */}
        <form
          onSubmit={handleSubmit}
          className="bg-white/90 rounded-[28px] p-6 border border-[#EDE7DC] shadow-[0_10px_30px_rgba(31,32,29,0.05)] space-y-4"
        >
          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#6F6A61] mb-1.5">
                  Nombre
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ej. Gabriela"
                  className="w-full px-3.5 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6F6A61] mb-1.5">
                  Apellidos
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ej. Méndez"
                  className="w-full px-3.5 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#6F6A61] mb-1.5">
              Correo electrónico
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full px-3.5 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6F6A61] mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={
                mode === 'register' ? 'new-password' : 'current-password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full px-3.5 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
            />
          </div>

          {error && (
            <div className="bg-[#FCE8E6] text-[#9E2A2B] text-xs font-medium px-3.5 py-2.5 rounded-2xl">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                {mode === 'register' ? 'Crear mi cuenta' : 'Entrar a HealthDuo'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="flex items-center justify-center gap-4 mt-6 text-xs text-[#8C877E]">
          <span className="flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 text-[#C985A8]" /> Enlace en pareja
          </span>
          <span className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#7CA076]" /> Sesión guardada
          </span>
        </div>
      </div>
    </div>
  );
}
