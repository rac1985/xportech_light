import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signIn, sendPasswordResetEmail } from '../lib/supabase';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Check if admin credentials
      if (email === 'xportech' && password === 'abcd1234') {
        localStorage.setItem('isAdmin', 'true');
        navigate('/admin');
        return;
      }

      const { user } = await signIn(email, password);
      localStorage.setItem('userId', user.id);
      localStorage.setItem('isAdmin', 'false');
      
      if (user.first_access) {
        navigate('/change-password');
      } else {
        const from = (location.state as any)?.from?.pathname || '/';
        navigate(from);
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Email ou senha inválidos');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await sendPasswordResetEmail(email);
      setSuccess('Email de redefinição enviado. Por favor, verifique sua caixa de entrada.');
      setIsResetMode(false);
    } catch (err) {
      console.error('Password reset error:', err);
      setError(err instanceof Error ? err.message : 'Erro ao enviar email de redefinição');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <div className="flex justify-center mb-8">
          <img 
            src="https://xportechsolutions.com.br/wp-content/uploads/elementor/thumbs/XPORTECH_LOGO-qllgjyqtuygfv8tz011cx50eg8d8ewdwqk8box74ic.png" 
            alt="Xportech Solutions" 
            className="h-24 object-contain"
          />
        </div>
        <h2 className="text-2xl font-bold mb-6 text-center">
          {isResetMode ? 'Recuperar Senha' : 'Login'}
        </h2>

        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-4">
            <p className="text-green-700">{success}</p>
          </div>
        )}

        <form onSubmit={isResetMode ? handlePasswordReset : handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
              required
            />
          </div>
          
          {!isResetMode && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
          )}

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-[#62fbca] text-gray-800 p-2 rounded-md hover:bg-[#50e9b8] transition-colors"
            disabled={loading}
          >
            {loading 
              ? (isResetMode ? 'Enviando...' : 'Entrando...') 
              : (isResetMode ? 'Enviar Email' : 'Entrar')}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setIsResetMode(!isResetMode);
                setError('');
                setSuccess('');
              }}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {isResetMode ? 'Voltar ao Login' : 'Esqueceu sua senha?'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}