import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X, Search, DollarSign, Eye } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import type { Invoice, Financial, FinancialOtherCost, InvoiceProduct } from '../types/database';
import { useNavigate } from 'react-router-dom';

// Função para formatar número no formato brasileiro (1.234,56)
const formatBrazilianNumber = (value: number | string, decimals: number = 2): string => {
  const numValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
  if (isNaN(numValue) || numValue === 0) {
    if (decimals === 2) return '0,00';
    if (decimals === 4) return '0,0000';
    return '0,' + '0'.repeat(decimals);
  }
  return numValue.toFixed(decimals).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

// Função para parsear número do formato brasileiro
const parseBrazilianNumber = (value: string): number => {
  if (!value) return 0;
  // Remove todos os pontos (separadores de milhar) e substitui vírgula por ponto
  const cleanValue = value.replace(/\./g, '').replace(',', '.');
  return parseFloat(cleanValue) || 0;
};

// Função para normalizar entrada do usuário (aceita ponto ou vírgula)
const normalizeNumberInput = (value: string): string => {
  // Remove tudo exceto números, ponto e vírgula
  let cleaned = value.replace(/[^\d,.]/g, '');
  
  // Se tem vírgula e ponto, mantém apenas o último
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  
  if (lastComma > lastDot) {
    // Vírgula é o separador decimal, remove pontos
    cleaned = cleaned.replace(/\./g, '');
  } else if (lastDot > lastComma) {
    // Ponto é o separador decimal, converte para vírgula
    cleaned = cleaned.replace(/\./g, '');
    cleaned = cleaned + ',';
  }
  
  // Limita a uma vírgula
  const parts = cleaned.split(',');
  if (parts.length > 2) {
    cleaned = parts[0] + ',' + parts.slice(1).join('');
  }
  
  return cleaned;
};

export default function FinancialPage() {
  const navigate = useNavigate();
  const [financials, setFinancials] = useState<Financial[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInvoiceSelector, setShowInvoiceSelector] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceSearchTerm, setInvoiceSearchTerm] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceProducts, setInvoiceProducts] = useState<InvoiceProduct[]>([]);
  const [showInvoiceDetails, setShowInvoiceDetails] = useState(false);
  const [invoiceCurrency, setInvoiceCurrency] = useState<string>('USD');
  const [otherCosts, setOtherCosts] = useState<Omit<FinancialOtherCost, 'id' | 'financialid'>[]>([]);
  // Estados temporários para edição (valores brutos sem formatação)
  const [editingValues, setEditingValues] = useState<{
    totalinvoiceusd?: string;
    currencyrate?: string;
    downpayment?: string;
    [key: string]: string | undefined;
  }>({});
  const [formData, setFormData] = useState<Omit<Financial, 'id' | 'date' | 'companiesid' | 'invoiceid'>>({
    clientname: '',
    suppliername: '',
    totalinvoiceusd: 0,
    shipmentdate: '',
    paymenttype: '',
    duedate: '',
    currencyrate: 0,
    totalpaymentbrl: 0,
    downpayment: 0,
    balance: 0
  });

  useEffect(() => {
    const checkAuth = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        navigate('/login');
        return;
      }
      fetchFinancials();
    };

    checkAuth();
  }, [navigate]);

  const fetchFinancials = async () => {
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

      const { data, error } = await supabase
        .from('financial')
        .select('*')
        .eq('companiesid', userData.companiesid)
        .order('date', { ascending: false });

      if (error) {
        throw error;
      }

      setFinancials(data || []);
    } catch (err) {
      console.error('Error fetching financials:', err);
      setError('Failed to load financials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchInvoices = async () => {
    try {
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

      const { data, error } = await supabase
        .from('invoice')
        .select('*')
        .eq('companiesid', userData.companiesid)
        .order('date', { ascending: false });

      if (error) {
        throw error;
      }

      setInvoices(data || []);
    } catch (err) {
      console.error('Error fetching invoices:', err);
      setError('Failed to load invoices. Please try again.');
    }
  };

  const handleLoadInvoice = async (invoice: Invoice) => {
    try {
      // Buscar produtos da invoice
      const { data: productsData, error: productsError } = await supabase
        .from('inv_products')
        .select('*')
        .eq('invoiceid', invoice.id);

      if (productsError) throw productsError;
      setInvoiceProducts(productsData || []);

      // Verificar se invoice tem campo de currency (assumindo USD como padrão)
      const currency = (invoice as any).currency || 'USD';
      setInvoiceCurrency(currency);

      setSelectedInvoice(invoice);
      setFormData({
        clientname: invoice.buyer,
        suppliername: invoice.seller,
        totalinvoiceusd: invoice.totalincoterm,
        shipmentdate: '',
        paymenttype: invoice.paymentterms,
        duedate: '',
        currencyrate: 0,
        totalpaymentbrl: 0,
        downpayment: 0,
        balance: 0
      });
      setOtherCosts([]);
      setShowInvoiceSelector(false);
      setShowForm(true);
      setEditingId(null);
    } catch (error) {
      console.error('Error loading invoice products:', error);
      setError('Failed to load invoice products');
    }
  };

  // Handler genérico para campos numéricos - armazena valor bruto durante edição
  const handleNumberInputChange = (field: 'totalinvoiceusd' | 'currencyrate' | 'downpayment', value: string) => {
    // Remove tudo exceto números, ponto e vírgula
    const cleaned = value.replace(/[^\d,.]/g, '');
    setEditingValues(prev => ({ ...prev, [field]: cleaned }));
  };

  // Handler para quando o campo perde o foco - aplica formatação e atualiza estado
  const handleNumberInputBlur = (field: 'totalinvoiceusd' | 'currencyrate' | 'downpayment') => {
    const rawValue = editingValues[field] || '';
    const numValue = parseBrazilianNumber(rawValue);
    
    setEditingValues(prev => {
      const newValues = { ...prev };
      delete newValues[field];
      return newValues;
    });

    if (field === 'currencyrate') {
      setFormData(prev => {
        const totalPaymentBrl = prev.totalinvoiceusd * numValue;
        const balance = totalPaymentBrl - prev.downpayment;
        return {
          ...prev,
          currencyrate: numValue,
          totalpaymentbrl: totalPaymentBrl,
          balance: balance
        };
      });
    } else if (field === 'downpayment') {
      setFormData(prev => {
        const balance = prev.totalpaymentbrl - numValue;
        return {
          ...prev,
          downpayment: numValue,
          balance: balance
        };
      });
    } else if (field === 'totalinvoiceusd') {
      setFormData(prev => {
        const totalPaymentBrl = numValue * prev.currencyrate;
        const balance = totalPaymentBrl - prev.downpayment;
        return {
          ...prev,
          totalinvoiceusd: numValue,
          totalpaymentbrl: totalPaymentBrl,
          balance: balance
        };
      });
    }
  };

  const handleCurrencyRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleNumberInputChange('currencyrate', e.target.value);
  };

  const handleCurrencyRateBlur = () => {
    handleNumberInputBlur('currencyrate');
  };

  const handleDownpaymentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleNumberInputChange('downpayment', e.target.value);
  };

  const handleDownpaymentBlur = () => {
    handleNumberInputBlur('downpayment');
  };

  const handleTotalInvoiceUsdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleNumberInputChange('totalinvoiceusd', e.target.value);
  };

  const handleTotalInvoiceUsdBlur = () => {
    handleNumberInputBlur('totalinvoiceusd');
  };

  const handleAddOtherCost = () => {
    setOtherCosts(prev => [...prev, {
      description: '',
      value: 0,
      currency: 'USD'
    }]);
  };

  const handleOtherCostChange = (index: number, field: keyof Omit<FinancialOtherCost, 'id' | 'financialid'>, value: string | number) => {
    setOtherCosts(prev => {
      const newCosts = [...prev];
      if (field === 'value') {
        // Remove tudo exceto números, ponto e vírgula (armazena bruto)
        const cleaned = (value as string).replace(/[^\d,.]/g, '');
        const key = `otherCost_${index}_value`;
        setEditingValues(prevEdit => ({ ...prevEdit, [key]: cleaned }));
      } else {
        newCosts[index] = {
          ...newCosts[index],
          [field]: value
        };
      }
      return newCosts;
    });
  };

  const handleOtherCostBlur = (index: number) => {
    const key = `otherCost_${index}_value`;
    const rawValue = editingValues[key] || '';
    const numValue = parseBrazilianNumber(rawValue);
    
    setEditingValues(prev => {
      const newValues = { ...prev };
      delete newValues[key];
      return newValues;
    });

    setOtherCosts(prev => {
      const newCosts = [...prev];
      newCosts[index] = {
        ...newCosts[index],
        value: numValue
      };
      return newCosts;
    });
  };

  const handleDeleteOtherCost = (index: number) => {
    setOtherCosts(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const userId = localStorage.getItem('userId');
      if (!userId) throw new Error('No user found');

      const { data: userData } = await supabase
        .from('usuarios')
        .select('companiesid')
        .eq('id', userId)
        .single();

      if (!userData?.companiesid) throw new Error('No company found for user');

      if (!selectedInvoice) throw new Error('No invoice selected');

      const financialData = {
        ...formData,
        date: new Date().toISOString(),
        invoiceid: selectedInvoice.id,
        companiesid: userData.companiesid
      };

      let financialResult;

      if (editingId) {
        const { data: updatedFinancial, error: updateError } = await supabase
          .from('financial')
          .update(financialData)
          .eq('id', editingId)
          .select()
          .single();

        if (updateError) throw updateError;
        financialResult = updatedFinancial;

        await supabase
          .from('financial_other_costs')
          .delete()
          .eq('financialid', editingId);
      } else {
        const { data: newFinancial, error: insertError } = await supabase
          .from('financial')
          .insert([financialData])
          .select()
          .single();

        if (insertError) throw insertError;
        financialResult = newFinancial;
      }

      if (financialResult) {
        const otherCostsWithFinancialId = otherCosts.map(cost => ({
          ...cost,
          financialid: financialResult.id
        }));

        if (otherCostsWithFinancialId.length > 0) {
          const { error: costsError } = await supabase
            .from('financial_other_costs')
            .insert(otherCostsWithFinancialId);

          if (costsError) throw costsError;
        }
      }

      setShowForm(false);
      setEditingId(null);
      setSelectedInvoice(null);
      setEditingValues({}); // Limpar valores em edição
      fetchFinancials();
    } catch (error) {
      console.error('Error saving financial:', error);
      setError('Error saving financial. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this financial record?')) return;

    try {
      // First delete the associated other costs
      const { error: costsError } = await supabase
        .from('financial_other_costs')
        .delete()
        .eq('financialid', id);

      if (costsError) throw costsError;

      // Then delete the financial record
      const { error: financialError } = await supabase
        .from('financial')
        .delete()
        .eq('id', id);

      if (financialError) throw financialError;

      fetchFinancials();
    } catch (error) {
      console.error('Error deleting financial:', error);
      setError('Error deleting financial record. Please try again.');
    }
  };

  const handleEdit = async (financial: Financial) => {
    try {
      setEditingId(financial.id);
      
      // Fetch the invoice
      const { data: invoiceData, error: invoiceError } = await supabase
        .from('invoice')
        .select('*')
        .eq('id', financial.invoiceid)
        .single();

      if (invoiceError) throw invoiceError;
      setSelectedInvoice(invoiceData);

      // Verificar se invoice tem campo de currency (assumindo USD como padrão)
      const currency = (invoiceData as any).currency || 'USD';
      setInvoiceCurrency(currency);

      // Fetch invoice products
      const { data: productsData, error: productsError } = await supabase
        .from('inv_products')
        .select('*')
        .eq('invoiceid', financial.invoiceid);

      if (productsError) throw productsError;
      setInvoiceProducts(productsData || []);

      setFormData({
        clientname: financial.clientname,
        suppliername: financial.suppliername,
        totalinvoiceusd: financial.totalinvoiceusd,
        shipmentdate: financial.shipmentdate,
        paymenttype: financial.paymenttype,
        duedate: financial.duedate,
        currencyrate: financial.currencyrate,
        totalpaymentbrl: financial.totalpaymentbrl,
        downpayment: financial.downpayment,
        balance: financial.balance
      });

      setEditingValues({}); // Limpar valores em edição

      // Fetch other costs
      const { data: costsData, error: costsError } = await supabase
        .from('financial_other_costs')
        .select('*')
        .eq('financialid', financial.id);

      if (costsError) throw costsError;
      setOtherCosts(costsData.map(({ id, financialid, ...rest }) => rest));

      setShowForm(true);
    } catch (error) {
      console.error('Error loading financial for editing:', error);
      setError('Failed to load financial for editing');
    }
  };

  const calculateInvoiceDetails = () => {
    if (!selectedInvoice) return { subtotal: 0, maritimeFreight: 0, insurance: 0, total: 0 };
    
    const subtotal = invoiceProducts.reduce((sum, product) => sum + product.producttotal, 0);
    const maritimeFreight = selectedInvoice.maritimefreight || 0;
    const insurance = selectedInvoice.insurance || 0;
    const total = selectedInvoice.totalincoterm;

    return { subtotal, maritimeFreight, insurance, total };
  };

  const handleNewFinancial = () => {
    fetchInvoices();
    setShowInvoiceSelector(true);
  };

  if (loading && financials.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-[#62fbca]"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Financial</h1>
        <button
          onClick={handleNewFinancial}
          className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-lg hover:bg-[#50e9b8] flex items-center gap-2"
        >
          <Plus size={20} />
          New Financial
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4">
          {error}
        </div>
      )}

      {/* Modal de seleção de invoice */}
      {showInvoiceSelector && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-4xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Select Invoice</h2>
              <button
                onClick={() => setShowInvoiceSelector(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>
            
            {/* Campo de busca */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search by invoice number..."
                  value={invoiceSearchTerm}
                  onChange={(e) => setInvoiceSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#62fbca]"
                />
              </div>
            </div>

            {/* Lista de invoices */}
            <div className="flex-1 overflow-y-auto">
              <div className="bg-white rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Number
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Seller
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Buyer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total (USD)
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {invoices
                      .filter(invoice => 
                        invoice.invnumber.toLowerCase().includes(invoiceSearchTerm.toLowerCase())
                      )
                      .map((invoice) => (
                        <tr key={invoice.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {format(new Date(invoice.date), 'dd/MM/yyyy')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {invoice.invnumber}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {invoice.seller}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {invoice.buyer}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            USD {formatBrazilianNumber(invoice.totalincoterm, 2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => handleLoadInvoice(invoice)}
                              className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-md hover:bg-[#50e9b8]"
                            >
                              Select
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {invoices.filter(invoice => 
                  invoice.invnumber.toLowerCase().includes(invoiceSearchTerm.toLowerCase())
                ).length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No invoices found
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de detalhes da invoice */}
      {showInvoiceDetails && selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Invoice Details</h2>
              <button
                onClick={() => setShowInvoiceDetails(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Invoice Number</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedInvoice.invnumber}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Date</label>
                    <p className="mt-1 text-sm text-gray-900">{format(new Date(selectedInvoice.date), 'dd/MM/yyyy')}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Incoterm</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedInvoice.incoterm}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Payment Terms</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedInvoice.paymentterms}</p>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">Products</h3>
                  <div className="border border-gray-200 rounded-md overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Qty</th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Price</th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {invoiceProducts.map((product) => (
                          <tr key={product.id}>
                            <td className="px-4 py-2 text-sm text-gray-900">{product.productsku}</td>
                            <td className="px-4 py-2 text-sm text-gray-900">{product.productdescription}</td>
                            <td className="px-4 py-2 text-sm text-gray-900 text-right">{product.productquantity}</td>
                            <td className="px-4 py-2 text-sm text-gray-900 text-right">USD {formatBrazilianNumber(product.productprice, 2)}</td>
                            <td className="px-4 py-2 text-sm text-gray-900 text-right">USD {formatBrazilianNumber(product.producttotal, 2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-md">
                  <div className="space-y-2">
                    {(() => {
                      const details = calculateInvoiceDetails();
                      return (
                        <>
                          <div className="flex justify-between items-center">
                            <span className="font-medium">Subtotal:</span>
                            <span>USD {formatBrazilianNumber(details.subtotal, 2)}</span>
                          </div>
                          {selectedInvoice.incoterm && selectedInvoice.incoterm !== 'EXW' && selectedInvoice.incoterm !== 'FOB' && (
                            <>
                              <div className="flex justify-between items-center">
                                <span className="font-medium">Maritime Freight:</span>
                                <span>USD {formatBrazilianNumber(details.maritimeFreight, 2)}</span>
                              </div>
                              {selectedInvoice.incoterm === 'CIF' && (
                                <div className="flex justify-between items-center">
                                  <span className="font-medium">Insurance:</span>
                                  <span>USD {formatBrazilianNumber(details.insurance, 2)}</span>
                                </div>
                              )}
                            </>
                          )}
                          <div className="pt-2 mt-2 border-t border-gray-300">
                            <div className="flex justify-between items-center text-lg font-bold">
                              <span>Total ({selectedInvoice.incoterm}):</span>
                              <span>USD {formatBrazilianNumber(details.total, 2)}</span>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showForm ? (
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-lg shadow">
          {/* Informações da Invoice */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-md">
            <div>
              <label className="block text-sm font-medium text-gray-700">Client Name</label>
              <input
                type="text"
                value={formData.clientname}
                onChange={e => setFormData(prev => ({ ...prev, clientname: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca] bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Supplier Name</label>
              <input
                type="text"
                value={formData.suppliername}
                onChange={e => setFormData(prev => ({ ...prev, suppliername: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca] bg-white"
                required
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Invoice ({invoiceCurrency})</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editingValues.totalinvoiceusd !== undefined 
                    ? editingValues.totalinvoiceusd 
                    : formatBrazilianNumber(formData.totalinvoiceusd, 2)}
                  onChange={handleTotalInvoiceUsdChange}
                  onBlur={handleTotalInvoiceUsdBlur}
                  className="flex-1 rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca] bg-white"
                  required
                />
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Total Invoice (R$):</span>
                  <span className="text-sm font-medium">
                    R$ {formatBrazilianNumber(formData.totalinvoiceusd * formData.currencyrate, 2)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInvoiceDetails(true)}
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
                  title="View Invoice Details"
                >
                  <Eye size={20} />
                </button>
              </div>
            </div>
          </div>

          {/* Campos principais - Primeira linha */}
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Shipment Date</label>
              <input
                type="date"
                value={formData.shipmentdate}
                onChange={e => setFormData(prev => ({ ...prev, shipmentdate: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Payment Type</label>
              <input
                type="text"
                value={formData.paymenttype}
                onChange={e => setFormData(prev => ({ ...prev, paymenttype: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Due Date</label>
              <input
                type="date"
                value={formData.duedate}
                onChange={e => setFormData(prev => ({ ...prev, duedate: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Currency Rate</label>
              <input
                type="text"
                value={editingValues.currencyrate !== undefined 
                  ? editingValues.currencyrate 
                  : formatBrazilianNumber(formData.currencyrate, 2)}
                onChange={handleCurrencyRateChange}
                onBlur={handleCurrencyRateBlur}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
          </div>

          {/* Campos principais - Segunda linha */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Total to be received  (R$)</label>
              <input
                type="text"
                value={formatBrazilianNumber(formData.totalpaymentbrl, 2)}
                readOnly
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm bg-gray-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Downpayment</label>
              <input
                type="text"
                value={editingValues.downpayment !== undefined 
                  ? editingValues.downpayment 
                  : formatBrazilianNumber(formData.downpayment, 2)}
                onChange={handleDownpaymentChange}
                onBlur={handleDownpaymentBlur}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Balance</label>
              <input
                type="text"
                value={formatBrazilianNumber(formData.balance, 2)}
                readOnly
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm bg-gray-100"
              />
            </div>
          </div>

          {/* Other Costs */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Other Costs</h3>
              <button
                type="button"
                onClick={handleAddOtherCost}
                className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-md hover:bg-[#50e9b8] flex items-center gap-2"
              >
                <Plus size={20} />
                Add Cost
              </button>
            </div>
            
            {otherCosts.map((cost, index) => (
              <div key={index} className="grid grid-cols-4 gap-4 p-4 bg-gray-50 rounded-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <input
                    type="text"
                    value={cost.description}
                    onChange={e => handleOtherCostChange(index, 'description', e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Value</label>
                  <input
                    type="text"
                    value={editingValues[`otherCost_${index}_value`] !== undefined
                      ? editingValues[`otherCost_${index}_value`] || ''
                      : formatBrazilianNumber(cost.value, 2)}
                    onChange={e => handleOtherCostChange(index, 'value', e.target.value)}
                    onBlur={() => handleOtherCostBlur(index)}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Currency</label>
                  <select
                    value={cost.currency}
                    onChange={e => handleOtherCostChange(index, 'currency', e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                  >
                    <option value="USD">USD</option>
                    <option value="BRL">BRL</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => handleDeleteOtherCost(index)}
                    className="text-red-600 hover:text-red-900 p-2"
                    title="Delete Cost"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setSelectedInvoice(null);
                setEditingValues({}); // Limpar valores em edição
              }}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-md hover:bg-[#50e9b8]"
              disabled={loading}
            >
              {loading ? 'Saving...' : (editingId ? 'Update' : 'Save')}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total (USD)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total (R$)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {financials.map((financial) => (
                <tr key={financial.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {format(new Date(financial.date), 'dd/MM/yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{financial.clientname}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{financial.suppliername}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">USD {formatBrazilianNumber(financial.totalinvoiceusd, 2)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">R$ {formatBrazilianNumber(financial.totalpaymentbrl, 2)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">R$ {formatBrazilianNumber(financial.balance, 2)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <div className="flex space-x-2 justify-end">
                      <button
                        onClick={() => handleEdit(financial)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Pencil size={20} />
                      </button>
                      <button
                        onClick={() => handleDelete(financial.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
