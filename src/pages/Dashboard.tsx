import React, { useState, useEffect } from 'react';
import { FileText, Package, DollarSign, TrendingUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

// Função para formatar número no formato brasileiro (1.234,56)
const formatBrazilianNumber = (value: number, decimals: number = 2): string => {
  if (isNaN(value) || value === 0) {
    return '0,' + '0'.repeat(decimals);
  }
  return value.toFixed(decimals).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    proformasCount: 0,
    invoicesCount: 0,
    packingListsCount: 0,
    proformasTotal: 0,
    invoicesTotal: 0
  });

  useEffect(() => {
    const checkAuth = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        navigate('/login');
        return;
      }
      fetchDashboardData();
    };

    checkAuth();
  }, [navigate]);

  const fetchDashboardData = async () => {
    try {
      setError(null);
      const userId = localStorage.getItem('userId');
      if (!userId) {
        navigate('/login');
        return;
      }

      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .select('companiesid')
        .eq('id', userId)
        .single();

      if (userError) {
        throw userError;
      }

      if (!userData?.companiesid) {
        setError('No company associated with your account');
        return;
      }

      // Buscar proformas
      const { data: proformasData, error: proformasError } = await supabase
        .from('proforma')
        .select('totalincoterm')
        .eq('companiesid', userData.companiesid);

      if (proformasError) throw proformasError;

      // Buscar invoices
      const { data: invoicesData, error: invoicesError } = await supabase
        .from('invoice')
        .select('totalincoterm')
        .eq('companiesid', userData.companiesid);

      if (invoicesError) throw invoicesError;

      // Buscar packing lists
      const { data: packingListsData, error: packingListsError } = await supabase
        .from('packinglist')
        .select('id')
        .eq('companiesid', userData.companiesid);

      if (packingListsError) throw packingListsError;

      // Calcular estatísticas
      const proformasCount = proformasData?.length || 0;
      const invoicesCount = invoicesData?.length || 0;
      const packingListsCount = packingListsData?.length || 0;
      
      const proformasTotal = proformasData?.reduce((sum, p) => sum + (p.totalincoterm || 0), 0) || 0;
      const invoicesTotal = invoicesData?.reduce((sum, i) => sum + (i.totalincoterm || 0), 0) || 0;

      setStats({
        proformasCount,
        invoicesCount,
        packingListsCount,
        proformasTotal,
        invoicesTotal
      });
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-[#62fbca]"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4">
          {error}
        </div>
      )}

      {/* Cards de Contagem */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Card Proformas */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium mb-1">Proformas</p>
              <p className="text-3xl font-bold text-gray-800">{stats.proformasCount}</p>
              <p className="text-xs text-gray-500 mt-1">Total criadas</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <FileText className="text-blue-600" size={32} />
            </div>
          </div>
        </div>

        {/* Card Invoices */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium mb-1">Invoices</p>
              <p className="text-3xl font-bold text-gray-800">{stats.invoicesCount}</p>
              <p className="text-xs text-gray-500 mt-1">Total criadas</p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <FileText className="text-green-600" size={32} />
            </div>
          </div>
        </div>

        {/* Card Packing Lists */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium mb-1">Packing Lists</p>
              <p className="text-3xl font-bold text-gray-800">{stats.packingListsCount}</p>
              <p className="text-xs text-gray-500 mt-1">Total criados</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-full">
              <Package className="text-purple-600" size={32} />
            </div>
          </div>
        </div>
      </div>

      {/* Cards de Valores Totais */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card Total Proformas */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow-md p-6 border border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-500 p-3 rounded-lg">
                <TrendingUp className="text-white" size={24} />
              </div>
              <div>
                <p className="text-gray-700 text-sm font-medium">Total Proformas</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">
                  USD {formatBrazilianNumber(stats.proformasTotal, 2)}
                </p>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-blue-200">
            <p className="text-xs text-gray-600">
              Soma de todos os valores totais das proformas
            </p>
          </div>
        </div>

        {/* Card Total Invoices */}
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg shadow-md p-6 border border-green-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="bg-green-500 p-3 rounded-lg">
                <DollarSign className="text-white" size={24} />
              </div>
              <div>
                <p className="text-gray-700 text-sm font-medium">Total Invoices</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">
                  USD {formatBrazilianNumber(stats.invoicesTotal, 2)}
                </p>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-green-200">
            <p className="text-xs text-gray-600">
              Soma de todos os valores totais das invoices
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
