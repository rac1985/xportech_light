import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Printer, X, Search } from 'lucide-react';
import { supabase, uploadLogo } from '../lib/supabase';
import { format } from 'date-fns';
import type { Invoice, InvoiceProduct, Incoterm, Proforma, ProformaProduct } from '../types/database';
import { PDFViewer } from '@react-pdf/renderer';
import InvoicePDF from '../components/InvoicePDF';
import { useNavigate } from 'react-router-dom';
import ExcelUploadInvoice from '../components/ExcelUploadInvoice';

export default function InvoicePage() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [incoterms, setIncoterms] = useState<Incoterm[]>([]);
  const [products, setProducts] = useState<Omit<InvoiceProduct, 'id' | 'invoiceid'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedInvoiceProducts, setSelectedInvoiceProducts] = useState<InvoiceProduct[]>([]);
  const [logo, setLogo] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProformaSelector, setShowProformaSelector] = useState(false);
  const [proformas, setProformas] = useState<Proforma[]>([]);
  const [proformaSearchTerm, setProformaSearchTerm] = useState('');
  const [formData, setFormData] = useState<Omit<Invoice, 'id' | 'date' | 'totalincoterm' | 'companiesid'>>({
    invnumber: '',
    seller: '',
    selleraddress: '',
    buyer: '',
    buyeraddress: '',
    consignee: '',
    consigneeaddress: '',
    notify: '',
    notifyaddress: '',
    pol: '',
    pod: '',
    countryoforigin: '',
    incoterm: '',
    paymentterms: '',
    netweight: 0,
    grossweight: 0,
    volume: 0,
    nrpackages: 0,
    meansoftransportation: '',
    maritimefreight: 0,
    insurance: 0,
    bankinfo: '',
    note: '',
    qtycntr: ''
  });

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        if (file.size > 250 * 1024) { // 250KB limit
          throw new Error('Logo file size must be less than 250KB');
        }
        
        // Upload the file and get the public URL
        const publicUrl = await uploadLogo(file);
        
        // Set the logo URL in the state
        setLogo(publicUrl);
      } catch (error) {
        console.error('Error uploading logo:', error);
        alert(error instanceof Error ? error.message : 'Error uploading logo');
      }
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        navigate('/login');
        return;
      }
      fetchInvoices();
      fetchIncoterms();
    };

    checkAuth();
  }, [navigate]);

  const fetchInvoices = async () => {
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
    } finally {
      setLoading(false);
    }
  };

  const fetchIncoterms = async () => {
    try {
      const { data, error } = await supabase
        .from('incoterms')
        .select('*');

      if (error) throw error;
      setIncoterms(data || []);
    } catch (error) {
      console.error('Error fetching incoterms:', error);
    }
  };

  const fetchProformas = async () => {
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
        .from('proforma')
        .select('*')
        .eq('companiesid', userData.companiesid)
        .order('date', { ascending: false });

      if (error) {
        throw error;
      }

      setProformas(data || []);
    } catch (err) {
      console.error('Error fetching proformas:', err);
      setError('Failed to load proformas. Please try again.');
    }
  };

  const handleLoadProforma = async (proforma: Proforma) => {
    try {
      // Buscar produtos da proforma
      const { data: productsData, error: productsError } = await supabase
        .from('prof_products')
        .select('*')
        .eq('proformaid', proforma.id);

      if (productsError) throw productsError;

      // Mapear dados da proforma para a invoice
      setFormData({
        invnumber: '', // Invoice number fica vazio para ser preenchido
        seller: proforma.seller,
        selleraddress: proforma.selleraddress,
        buyer: proforma.buyer,
        buyeraddress: proforma.buyeraddress,
        consignee: proforma.consignee,
        consigneeaddress: proforma.consigneeaddress,
        notify: proforma.notify,
        notifyaddress: proforma.notifyaddress,
        pol: proforma.pol,
        pod: proforma.pod,
        countryoforigin: proforma.countryoforigin,
        incoterm: proforma.incoterm,
        paymentterms: proforma.paymentterms,
        netweight: proforma.netweight,
        grossweight: proforma.grossweight,
        volume: proforma.volume,
        nrpackages: proforma.nrpackages,
        meansoftransportation: proforma.meansoftransportation,
        maritimefreight: proforma.maritimefreight || 0,
        insurance: proforma.insurance || 0,
        bankinfo: proforma.bankinfo,
        note: proforma.note,
        qtycntr: '' // Campo não existe na proforma, deixar vazio
      });

      // Mapear produtos (remover id e proformaid, adicionar producttotal se necessário)
      setProducts(productsData.map(({ id, proformaid, ...rest }) => rest));
      
      // Carregar logo se existir
      if (proforma.logo) {
        setLogo(proforma.logo);
      } else {
        setLogo('');
      }

      // Fechar modais e abrir formulário
      setShowProformaSelector(false);
      setShowCreateModal(false);
      setShowForm(true);
      setEditingId(null);
    } catch (error) {
      console.error('Error loading proforma:', error);
      setError('Failed to load proforma data. Please try again.');
    }
  };

  const handleCreateFromScratch = () => {
    setFormData({
      invnumber: '',
      seller: '',
      selleraddress: '',
      buyer: '',
      buyeraddress: '',
      consignee: '',
      consigneeaddress: '',
      notify: '',
      notifyaddress: '',
      pol: '',
      pod: '',
      countryoforigin: '',
      incoterm: '',
      paymentterms: '',
      netweight: 0,
      grossweight: 0,
      volume: 0,
      nrpackages: 0,
      meansoftransportation: '',
      maritimefreight: 0,
      insurance: 0,
      bankinfo: '',
      note: '',
      qtycntr: ''
    });
    setProducts([]);
    setLogo('');
    setShowCreateModal(false);
    setShowForm(true);
    setEditingId(null);
  };

  const handleCreateFromProforma = () => {
    setShowCreateModal(false);
    fetchProformas();
    setShowProformaSelector(true);
  };

  const handleAddProduct = () => {
    setProducts(prev => [...prev, {
      productsku: '',
      productdescription: '',
      productquantity: 0,
      productprice: 0,
      producttotal: 0
    }]);
  };

  const handleProductChange = (index: number, field: keyof Omit<InvoiceProduct, 'id' | 'invoiceid'>, value: string | number) => {
    setProducts(prev => {
      const newProducts = [...prev];
      newProducts[index] = {
        ...newProducts[index],
        [field]: value,
        producttotal: field === 'productquantity' || field === 'productprice'
          ? Number(value) * (field === 'productquantity' 
              ? newProducts[index].productprice 
              : newProducts[index].productquantity)
          : newProducts[index].producttotal
      };
      return newProducts;
    });
  };

  const calculateTotal = () => {
    const subtotal = products.reduce((sum, product) => sum + product.producttotal, 0);
    const selectedIncoterm = formData.incoterm;
    
    if (!selectedIncoterm) return subtotal;

    switch (selectedIncoterm) {
      case 'FOB':
      case 'EXW':
        return subtotal;
      case 'CFR':
        return subtotal + (formData.maritimefreight || 0);
      case 'CIF':
        return subtotal + (formData.maritimefreight || 0) + (formData.insurance || 0);
      default:
        return subtotal;
    }
  };

  const handleEdit = async (invoice: Invoice) => {
    try {
      setEditingId(invoice.id);
      setFormData({
        invnumber: invoice.invnumber,
        seller: invoice.seller,
        selleraddress: invoice.selleraddress,
        buyer: invoice.buyer,
        buyeraddress: invoice.buyeraddress,
        consignee: invoice.consignee,
        consigneeaddress: invoice.consigneeaddress,
        notify: invoice.notify,
        notifyaddress: invoice.notifyaddress,
        pol: invoice.pol,
        pod: invoice.pod,
        countryoforigin: invoice.countryoforigin,
        incoterm: invoice.incoterm,
        paymentterms: invoice.paymentterms,
        netweight: invoice.netweight,
        grossweight: invoice.grossweight,
        volume: invoice.volume,
        nrpackages: invoice.nrpackages,
        meansoftransportation: invoice.meansoftransportation,
        maritimefreight: invoice.maritimefreight || 0,
        insurance: invoice.insurance || 0,
        bankinfo: invoice.bankinfo,
        note: invoice.note,
        qtycntr: invoice.qtycntr
      });

      if (invoice.logo) {
        setLogo(invoice.logo);
      } else {
        setLogo('');
      }

      const { data: productsData, error: productsError } = await supabase
        .from('inv_products')
        .select('*')
        .eq('invoiceid', invoice.id);

      if (productsError) throw productsError;

      setProducts(productsData.map(({ id, invoiceid, ...rest }) => rest));
      setShowForm(true);
    } catch (error) {
      console.error('Error loading invoice for editing:', error);
      setError('Failed to load invoice for editing');
    }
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

      const invoiceData = {
        ...formData,
        date: new Date().toISOString(),
        totalincoterm: calculateTotal(),
        companiesid: userData.companiesid,
        logo
      };

      let invoiceResult;

      if (editingId) {
        const { data: updatedInvoice, error: updateError } = await supabase
          .from('invoice')
          .update(invoiceData)
          .eq('id', editingId)
          .select()
          .single();

        if (updateError) throw updateError;
        invoiceResult = updatedInvoice;

        await supabase
          .from('inv_products')
          .delete()
          .eq('invoiceid', editingId);
      } else {
        const { data: newInvoice, error: insertError } = await supabase
          .from('invoice')
          .insert([invoiceData])
          .select()
          .single();

        if (insertError) throw insertError;
        invoiceResult = newInvoice;
      }

      if (invoiceResult) {
        const productsWithInvoiceId = products.map(product => ({
          ...product,
          invoiceid: invoiceResult.id
        }));

        const { error: productsError } = await supabase
          .from('inv_products')
          .insert(productsWithInvoiceId);

        if (productsError) throw productsError;
      }

      setShowForm(false);
      setEditingId(null);
      fetchInvoices();
    } catch (error) {
      console.error('Error saving invoice:', error);
      setError('Error saving invoice. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;

    try {
      // First delete the associated products
      const { error: productsError } = await supabase
        .from('inv_products')
        .delete()
        .eq('invoiceid', id);

      if (productsError) throw productsError;

      // Then delete the invoice
      const { error: invoiceError } = await supabase
        .from('invoice')
        .delete()
        .eq('id', id);

      if (invoiceError) throw invoiceError;

      fetchInvoices();
    } catch (error) {
      console.error('Error deleting invoice:', error);
      setError('Error deleting invoice. Please try again.');
    }
  };

  const handlePrint = async (invoice: Invoice) => {
    try {
      const { data: productsData, error: productsError } = await supabase
        .from('inv_products')
        .select('*')
        .eq('invoiceid', invoice.id);

      if (productsError) throw productsError;

      setSelectedInvoice(invoice);
      setSelectedInvoiceProducts(productsData);
      setShowPrintPreview(true);
    } catch (error) {
      console.error('Error preparing print preview:', error);
      setError('Failed to prepare print preview');
    }
  };

  if (showPrintPreview && selectedInvoice) {
    return (
      <div className="fixed inset-0 bg-white z-50">
        <div className="flex flex-col h-full">
          <div className="p-4 bg-gray-100 flex justify-between items-center">
            <h2 className="text-xl font-bold">Print Preview</h2>
            <div className="space-x-4">
              <button
                onClick={() => setShowPrintPreview(false)}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-[#62fbca] text-gray-800 rounded hover:bg-[#50e9b8] flex items-center gap-2"
              >
                <Printer size={20} />
                Print
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto">
            <PDFViewer style={{ width: '100%', height: '100%' }}>
              <InvoicePDF 
                data={{
                  ...selectedInvoice,
                  products: selectedInvoiceProducts
                }}
                incoterm={selectedInvoice.incoterm}
              />
            </PDFViewer>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-[#62fbca]"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Invoices</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-lg hover:bg-[#50e9b8] flex items-center gap-2"
        >
          <Plus size={20} />
          New Invoice
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4">
          {error}
        </div>
      )}

      {/* Modal de criação */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Create New Invoice</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <button
                onClick={handleCreateFromScratch}
                className="w-full bg-[#62fbca] text-gray-800 px-4 py-3 rounded-lg hover:bg-[#50e9b8] transition-colors text-left"
              >
                <div className="font-semibold">Create from Scratch</div>
                <div className="text-sm text-gray-600">Start with a blank invoice form</div>
              </button>
              <button
                onClick={handleCreateFromProforma}
                className="w-full bg-gray-100 text-gray-800 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors text-left"
              >
                <div className="font-semibold">Create from Proforma</div>
                <div className="text-sm text-gray-600">Select an existing proforma to use as a template</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de seleção de proforma */}
      {showProformaSelector && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-4xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Select Proforma</h2>
              <button
                onClick={() => setShowProformaSelector(false)}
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
                  placeholder="Search by proforma number..."
                  value={proformaSearchTerm}
                  onChange={(e) => setProformaSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#62fbca]"
                />
              </div>
            </div>

            {/* Lista de proformas */}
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
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {proformas
                      .filter(proforma => 
                        proforma.profnumber.toLowerCase().includes(proformaSearchTerm.toLowerCase())
                      )
                      .map((proforma) => (
                        <tr key={proforma.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {format(new Date(proforma.date), 'dd/MM/yyyy')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {proforma.profnumber}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {proforma.seller}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {proforma.buyer}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => handleLoadProforma(proforma)}
                              className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-md hover:bg-[#50e9b8]"
                            >
                              Select
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {proformas.filter(proforma => 
                  proforma.profnumber.toLowerCase().includes(proformaSearchTerm.toLowerCase())
                ).length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No proformas found
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showForm ? (
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-lg shadow">
          {/* Logo Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Company Logo</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoChange}
              className="mt-1 block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-md file:border-0
                file:text-sm file:font-semibold
                file:bg-[#62fbca] file:text-gray-800
                hover:file:bg-[#50e9b8]"
            />
            {logo && (
              <div className="mt-2">
                <img src={logo} alt="Company Logo" className="h-20 object-contain" />
              </div>
            )}
          </div>

          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Invoice Number</label>
              <input
                type="text"
                value={formData.invnumber}
                onChange={e => setFormData(prev => ({ ...prev, invnumber: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Incoterms</label>
              <select
                value={formData.incoterm}
                onChange={e => setFormData(prev => ({ ...prev, incoterm: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              >
                <option value="">Select Incoterm</option>
                {incoterms.map(incoterm => (
                  <option key={incoterm.id} value={incoterm.incoterm}>
                    {incoterm.incoterm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Seller Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Seller</label>
              <input
                type="text"
                value={formData.seller}
                onChange={e => setFormData(prev => ({ ...prev, seller: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Seller Address</label>
              <textarea
                value={formData.selleraddress}
                onChange={e => setFormData(prev => ({ ...prev, selleraddress: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                rows={3}
                required
                placeholder="Limit 3 lines"
              />
            </div>
          </div>

          {/* Buyer Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Buyer</label>
              <input
                type="text"
                value={formData.buyer}
                onChange={e => setFormData(prev => ({ ...prev, buyer: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Buyer Address</label>
              <textarea
                value={formData.buyeraddress}
                onChange={e => setFormData(prev => ({ ...prev, buyeraddress: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                rows={3}
                required
                placeholder="Limit 3 lines"
              />
            </div>
          </div>

          {/* Consignee Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Consignee</label>
              <input
                type="text"
                value={formData.consignee}
                onChange={e => setFormData(prev => ({ ...prev, consignee: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Consignee Address</label>
              <textarea
                value={formData.consigneeaddress}
                onChange={e => setFormData(prev => ({ ...prev, consigneeaddress: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                rows={3}
                required
                placeholder="Limit 3 lines"
              />
            </div>
          </div>

          {/* Notify Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Notify</label>
              <input
                type="text"
                value={formData.notify}
                onChange={e => setFormData(prev => ({ ...prev, notify: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Notify Address</label>
              <textarea
                value={formData.notifyaddress}
                onChange={e => setFormData(prev => ({ ...prev, notifyaddress: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                rows={3}
                required
                placeholder="Limit 3 lines"
              />
            </div>
          </div>

          {/* Shipping Information */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Port of Loading</label>
              <input
                type="text"
                value={formData.pol}
                onChange={e => setFormData(prev => ({ ...prev, pol: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Port of Discharge</label>
              <input
                type="text"
                value={formData.pod}
                onChange={e => setFormData(prev => ({ ...prev, pod: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Container Qty</label>
              <input
                type="text"
                value={formData.qtycntr}
                onChange={e => setFormData(prev => ({ ...prev, qtycntr: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
                placeholder="e.g., 1x40HC"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Country of Origin</label>
              <input
                type="text"
                value={formData.countryoforigin}
                onChange={e => setFormData(prev => ({ ...prev, countryoforigin: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Payment Terms</label>
              <input
                type="text"
                value={formData.paymentterms}
                onChange={e => setFormData(prev => ({ ...prev, paymentterms: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Means of Transportation</label>
              <input
                type="text"
                value={formData.meansoftransportation}
                onChange={e => setFormData(prev => ({ ...prev, meansoftransportation: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
          </div>

          {/* Weight and Package Information */}
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Net Weight (kg)</label>
              <input
                type="number"
                value={formData.netweight}
                onChange={e => setFormData(prev => ({ ...prev, netweight: Number(e.target.value) }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Gross Weight (kg)</label>
              <input
                type="number"
                value={formData.grossweight}
                onChange={e => setFormData(prev => ({ ...prev, grossweight: Number(e.target.value) }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Volume (m³)</label>
              <input
                type="number"
                value={formData.volume}
                onChange={e => setFormData(prev => ({ ...prev, volume: Number(e.target.value) }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Number of Packages</label>
              <input
                type="number"
                value={formData.nrpackages}
                onChange={e => setFormData(prev => ({ ...prev, nrpackages: Number(e.target.value) }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
          </div>

          {/* Products Section */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Products</h3>
              <div className="flex items-center gap-4">
                <ExcelUploadInvoice onProductsLoad={setProducts} />
                <button
                  type="button"
                  onClick={handleAddProduct}
                  className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-md hover:bg-[#50e9b8] flex items-center gap-2"
                >
                  <Plus size={20} />
                  Add Product
                </button>
              </div>
            </div>
            
            {products.map((product, index) => (
              <div key={index} className="grid grid-cols-5 gap-4 p-4 bg-gray-50 rounded-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700">SKU</label>
                  <input
                    type="text"
                    value={product.productsku}
                    onChange={e => handleProductChange(index, 'productsku', e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                    maxLength={10}
                    placeholder="Max 10 characters"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <input
                    type="text"
                    value={product.productdescription}
                    onChange={e => handleProductChange(index, 'productdescription', e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                    maxLength={55}
                    placeholder="Max 55 characters"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Quantity</label>
                  <input
                    type="number"
                    value={product.productquantity}
                    onChange={e => handleProductChange(index, 'productquantity', Number(e.target.value))}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                    min="1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Price (USD)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={product.productprice}
                      onChange={e => handleProductChange(index, 'productprice', Number(e.target.value))}
                      className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                      required
                      step="0.01"
                      min="0"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setProducts(prev => prev.filter((_, i) => i !== index));
                      }}
                      className="mt-1 text-red-600 hover:text-red-900"
                      title="Delete Product"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Freight and Insurance */}
          {formData.incoterm && formData.incoterm !== 'EXW' && formData.incoterm !== 'FOB' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Maritime Freight (USD)</label>
                <input
                  type="number"
                  value={formData.maritimefreight}
                  onChange={e => setFormData(prev => ({ ...prev, maritimefreight: Number(e.target.value) }))}
                  className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                  required
                  step="0.01"
                  min="0"
                />
              </div>
              {formData.incoterm === 'CIF' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Insurance (USD)</label>
                  <input
                    type="number"
                    value={formData.insurance}
                    onChange={e => setFormData(prev => ({ ...prev, insurance: Number(e.target.value) }))}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                    step="0.01"
                    min="0"
                  />
                </div>
              )}
            </div>
          )}

          {/* Bank Information */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Bank Information</label>
            <textarea
              value={formData.bankinfo}
              onChange={e => setFormData(prev => ({ ...prev, bankinfo: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
              rows={8}
              required
              placeholder="Limit 8 lines"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Notes</label>
            <textarea
              value={formData.note}
              onChange={e => setFormData(prev => ({ ...prev, note: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
              rows={8}
              placeholder="Limit 8 lines"
            />
          </div>

          {/* Total */}
          <div className="flex justify-end">
            <div className="bg-gray-50 p-4 rounded-md">
              <p className="text-lg font-semibold">
                Total {formData.incoterm}: USD {calculateTotal().toFixed(2)}
              </p>
            </div>
          </div>

          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Number</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Seller</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Buyer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {invoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {format(new Date(invoice.date), 'dd/MM/yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{invoice.invnumber}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{invoice.seller}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{invoice.buyer}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(invoice)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Pencil size={20} />
                      </button>
                      <button
                        onClick={() => handlePrint(invoice)}
                        className="text-gray-600 hover:text-gray-900"
                        title="Print"
                      >
                        <Printer size={20} />
                      </button>
                      <button
                        onClick={() => handleDelete(invoice.id)}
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