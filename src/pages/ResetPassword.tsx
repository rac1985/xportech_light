import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);
  const [validating, setValidating] = useState(true);

  useEffect(() => {
    validateToken();
  }, []);

  const validateToken = async () => {
    const token = searchParams.get('token');
    const email = searchParams.get('email');

    if (!token || !email) {
      setError('Link de redefinição inválido');
      setValidating(false);
      return;
    }

    try {
      // Check if token exists and is valid
      const { data: tokenData, error: tokenError } = await supabase
        .from('password_reset_tokens')
        .select('user_id, expires_at, used')
        .eq('token', token)
        .single();

      if (tokenError || !tokenData) {
        throw new Error('Token inválido ou expirado');
      }

      if (tokenData.used) {
        throw new Error('Este link já foi utilizado');
      }

      if (new Date(tokenData.expires_at) < new Date()) {
        throw new Error('Este link expirou');
      }

      // Verify user email matches
      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .select('email')
        .eq('id', tokenData.user_id)
        .single();

      if (userError || !userData || userData.email !== email) {
        throw new Error('Link de redefinição inválido');
      }

      setTokenValid(true);
    } catch (err) {
      console.error('Token validation error:', err);
      setError(err instanceof Error ? err.message : 'Link de redefinição inválido');
    } finally {
      setValidating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (newPassword !== confirmPassword) {
        throw new Error('As senhas não coincidem');
      }

      if (newPassword.length < 6) {
        throw new Error('A senha deve ter pelo menos 6 caracteres');
      }

      const token = searchParams.get('token');
      const email = searchParams.get('email');

      if (!token || !email) {
        throw new Error('Link de redefinição inválido');
      }

      // Get user ID from token
      const { data: tokenData, error: tokenError } = await supabase
        .from('password_reset_tokens')
        .select('user_id')
        .eq('token', token)
        .single();

      if (tokenError || !tokenData) {
        throw new Error('Token inválido');
      }

      // Update password using the reset_password function
      const { error: updateError } = await supabase.rpc('reset_password', {
        p_user_id: tokenData.user_id,
        p_token: token,
        p_new_password: newPassword
      });

      if (updateError) {
        throw updateError;
      }

      navigate('/login', { 
        state: { message: 'Senha alterada com sucesso. Por favor, faça login com sua nova senha.' }
      });
    } catch (err) {
      console.error('Password reset error:', err);
      setError(err instanceof Error ? err.message : 'Erro ao redefinir senha');
    } finally {
      setLoading(false);
    }
  };

  if (validating) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#62fbca]"></div>
      </div>
    );
  }

  if (!tokenValid) {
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
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4 text-red-600">Link Inválido</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={() => navigate('/login')}
              className="bg-[#62fbca] text-gray-800 px-6 py-2 rounded-md hover:bg-[#50e9b8]"
            >
              Voltar ao Login
            </button>
          </div>
        </div>
      </div>
    );
  }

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
        <h2 className="text-2xl font-bold mb-6 text-center">Nova Senha</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nova Senha</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
              required
              minLength={6}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Confirmar Nova Senha</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
              required
              minLength={6}
            />
          </div>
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
            {loading ? 'Alterando...' : 'Alterar Senha'}
          </button>
        </form>
      </div>
    </div>
  );
}