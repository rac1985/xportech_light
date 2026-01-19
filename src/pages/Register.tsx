import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, signUp } from '../lib/supabase';

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companiesid, setCompaniesid] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [companies, setCompanies] = useState<{ id: string; companyname: string }[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCompanyInput, setShowCompanyInput] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const isAdmin = localStorage.getItem('isAdmin') === 'true';
      if (!isAdmin) {
        navigate('/login');
        return;
      }
      fetchCompanies();
    };

    checkAuth();
  }, [navigate]);

  const fetchCompanies = async () => {
    try {
      setLoadingCompanies(true);
      setError('');
      
      const { data, error } = await supabase
        .from('companies')
        .select('id, companyname')
        .order('companyname');

      if (error) {
        console.error('Error fetching companies:', error);
        throw new Error('Erro ao carregar empresas');
      }

      setCompanies(data || []);
    } catch (err) {
      console.error('Error loading companies:', err);
      setError(err instanceof Error ? err.message : 'Erro ao carregar empresas');
    } finally {
      setLoadingCompanies(false);
    }
  };

  const createCompany = async (companyName: string) => {
    try {
      const { data, error } = await supabase
        .from('companies')
        .insert([{ companyname: companyName }])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new Error('Empresa já cadastrada');
        }
        if (error.code === '42501') {
          throw new Error('Permissão negada para criar empresa');
        }
        throw new Error('Erro ao criar empresa');
      }

      if (!data) {
        throw new Error('Erro ao criar empresa');
      }

      await fetchCompanies(); // Refresh companies list after creating new one
      return data;
    } catch (error) {
      console.error('Error creating company:', error);
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (password.length < 6) {
        throw new Error('A senha deve ter pelo menos 6 caracteres');
      }

      let finalCompaniesId = companiesid;

      // If creating new company
      if (showCompanyInput && newCompany) {
        const newCompanyData = await createCompany(newCompany);
        finalCompaniesId = newCompanyData.id;
      } else if (!finalCompaniesId) {
        throw new Error('Selecione uma empresa');
      }

      await signUp(name, email, password, finalCompaniesId, 'xportech', 'abcd1234');
      navigate('/login');
    } catch (err) {
      console.error('Registration error:', err);
      setError(err instanceof Error ? err.message : 'Erro no cadastro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center">Cadastro de Usuário</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nome</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
              minLength={6}
            />
          </div>
          
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Empresa</label>
              <button
                type="button"
                onClick={() => {
                  setShowCompanyInput(!showCompanyInput);
                  setCompaniesid('');
                  setNewCompany('');
                  setError('');
                }}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                {showCompanyInput ? 'Selecionar existente' : 'Nova empresa'}
              </button>
            </div>
            
            {showCompanyInput ? (
              <input
                type="text"
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                placeholder="Nome da nova empresa"
                required
              />
            ) : (
              <div>
                {loadingCompanies ? (
                  <div className="flex justify-center py-2">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  </div>
                ) : companies.length > 0 ? (
                  <select
                    value={companiesid}
                    onChange={(e) => setCompaniesid(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    required
                  >
                    <option value="">Selecione uma empresa</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.companyname}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-sm text-gray-500 mt-1">
                    Nenhuma empresa encontrada. Por favor, crie uma nova.
                  </p>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4">
              <p className="text-red-700">{error}</p>
            </div>
          )}
          
          <div className="flex space-x-4">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="flex-1 bg-gray-200 text-gray-700 p-2 rounded-md hover:bg-gray-300 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 bg-blue-600 text-white p-2 rounded-md hover:bg-blue-700 transition-colors"
              disabled={loading}
            >
              {loading ? 'Cadastrando...' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}