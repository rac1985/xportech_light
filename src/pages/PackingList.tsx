import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Printer, X, Search } from 'lucide-react';
import { supabase, uploadLogo } from '../lib/supabase';
import { format } from 'date-fns';
import type { PackingList, PackingProduct, Invoice, InvoiceProduct } from '../types/database';
import { PDFViewer } from '@react-pdf/renderer';
import PackingListPDF from '../components/PackingListPDF';
import { useNavigate } from 'react-router-dom';
import ExcelUpload from '../components/ExcelUpload';

export default function PackingListPage() {
  const navigate = useNavigate();
  const [packingLists, setPackingLists] = useState<PackingList[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [products, setProducts] = useState<Omit<PackingProduct, 'id' | 'packinglistid'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [selectedPackingList, setSelectedPackingList] = useState<PackingList | null>(null);
  const [selectedPackingListProducts, setSelectedPackingListProducts] = useState<PackingProduct[]>([]);
  const [logo, setLogo] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInvoiceSelector, setShowInvoiceSelector] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceSearchTerm, setInvoiceSearchTerm] = useState('');
  const [formData, setFormData] = useState<Omit<PackingList, 'id' | 'date' | 'companiesid'>>({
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
    meansoftransportation: '',
    containernr: '',
    packingpieces: 0,
    packingboxes: 0,
    packingnetweight: 0,
    packinggrossweight: 0,
    packingvolume: 0,
    note: ''
  });

  useEffect(() => {
    const checkAuth = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        navigate('/login');
        return;
      }
      fetchPackingLists();
    };

    checkAuth();
  }, [navigate]);

  const fetchPackingLists = async () => {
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
        .from('packinglist')
        .select('*')
        .eq('companiesid', userData.companiesid)
        .order('date', { ascending: false });

      if (error) {
        throw error;
      }

      setPackingLists(data || []);
    } catch (err) {
      console.error('Error fetching packing lists:', err);
      setError('Failed to load packing lists. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        if (file.size > 250 * 1024) {
          throw new Error('Logo file size must be less than 250KB');
        }
        
        const publicUrl = await uploadLogo(file);
        setLogo(publicUrl);
      } catch (error) {
        console.error('Error uploading logo:', error);
        alert(error instanceof Error ? error.message : 'Error uploading logo');
      }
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

      // Mapear dados da invoice para o packing list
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
        meansoftransportation: invoice.meansoftransportation,
        containernr: '', // Campo não existe na invoice, deixar vazio
        packingpieces: 0, // Será calculado automaticamente
        packingboxes: 0, // Será calculado automaticamente
        packingnetweight: 0, // Será calculado automaticamente
        packinggrossweight: 0, // Será calculado automaticamente
        packingvolume: 0, // Será calculado automaticamente
        note: invoice.note || ''
      });

      // Mapear produtos da invoice para packing products
      // InvoiceProduct: productsku, productdescription, productquantity, productprice, producttotal
      // PackingProduct: productsku, productdescription, productquantity, boxesquantity, ncm, productnetweight, productgrossweight, productvolume
      setProducts(productsData.map(({ id, invoiceid, productprice, producttotal, ...rest }) => ({
        productsku: rest.productsku,
        productdescription: rest.productdescription,
        productquantity: rest.productquantity,
        boxesquantity: 0, // Campo não existe na invoice, deixar como 0 para preencher
        ncm: '', // Campo não existe na invoice, deixar vazio para preencher
        productnetweight: 0, // Campo não existe na invoice, deixar como 0 para preencher
        productgrossweight: 0, // Campo não existe na invoice, deixar como 0 para preencher
        productvolume: 0 // Campo não existe na invoice, deixar como 0 para preencher
      })));
      
      // Carregar logo se existir
      if (invoice.logo) {
        setLogo(invoice.logo);
      } else {
        setLogo('');
      }

      // Fechar modais e abrir formulário
      setShowInvoiceSelector(false);
      setShowCreateModal(false);
      setShowForm(true);
      setEditingId(null);
    } catch (error) {
      console.error('Error loading invoice:', error);
      setError('Failed to load invoice data. Please try again.');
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
      meansoftransportation: '',
      containernr: '',
      packingpieces: 0,
      packingboxes: 0,
      packingnetweight: 0,
      packinggrossweight: 0,
      packingvolume: 0,
      note: ''
    });
    setProducts([]);
    setLogo('');
    setShowCreateModal(false);
    setShowForm(true);
    setEditingId(null);
  };

  const handleCreateFromInvoice = () => {
    setShowCreateModal(false);
    fetchInvoices();
    setShowInvoiceSelector(true);
  };

  const handleAddProduct = () => {
    setProducts(prev => [...prev, {
      productsku: '',
      productdescription: '',
      productquantity: 0,
      boxesquantity: 0,
      ncm: '',
      productnetweight: 0,
      productgrossweight: 0,
      productvolume: 0
    }]);
  };

  const handleProductChange = (index: number, field: keyof Omit<PackingProduct, 'id' | 'packinglistid'>, value: string | number) => {
    setProducts(prev => {
      const newProducts = [...prev];
      newProducts[index] = {
        ...newProducts[index],
        [field]: value
      };
      return newProducts;
    });
  };

  const calculateTotals = () => {
    const totals = products.reduce((acc, product) => ({
      pieces: acc.pieces + product.productquantity,
      boxes: acc.boxes + product.boxesquantity,
      netWeight: acc.netWeight + product.productnetweight,
      grossWeight: acc.grossWeight + product.productgrossweight,
      volume: acc.volume + product.productvolume
    }), {
      pieces: 0,
      boxes: 0,
      netWeight: 0,
      grossWeight: 0,
      volume: 0
    });

    setFormData(prev => ({
      ...prev,
      packingpieces: totals.pieces,
      packingboxes: totals.boxes,
      packingnetweight: totals.netWeight,
      packinggrossweight: totals.grossWeight,
      packingvolume: totals.volume
    }));
  };

  useEffect(() => {
    calculateTotals();
  }, [products]);

  const handleEdit = async (packingList: PackingList) => {
    try {
      setEditingId(packingList.id);
      setFormData({
        invnumber: packingList.invnumber,
        seller: packingList.seller,
        selleraddress: packingList.selleraddress,
        buyer: packingList.buyer,
        buyeraddress: packingList.buyeraddress,
        consignee: packingList.consignee,
        consigneeaddress: packingList.consigneeaddress,
        notify: packingList.notify,
        notifyaddress: packingList.notifyaddress,
        pol: packingList.pol,
        pod: packingList.pod,
        countryoforigin: packingList.countryoforigin,
        meansoftransportation: packingList.meansoftransportation,
        containernr: packingList.containernr,
        packingpieces: packingList.packingpieces,
        packingboxes: packingList.packingboxes,
        packingnetweight: packingList.packingnetweight,
        packinggrossweight: packingList.packinggrossweight,
        packingvolume: packingList.packingvolume,
        note: packingList.note || ''
      });

      if (packingList.logo) {
        setLogo(packingList.logo);
      } else {
        setLogo('');
      }

      const { data: productsData, error: productsError } = await supabase
        .from('packing_products')
        .select('*')
        .eq('packinglistid', packingList.id);

      if (productsError) throw productsError;

      setProducts(productsData.map(({ id, packinglistid, ...rest }) => rest));
      setShowForm(true);
    } catch (error) {
      console.error('Error loading packing list for editing:', error);
      setError('Failed to load packing list for editing');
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

      const packingListData = {
        ...formData,
        date: new Date().toISOString(),
        companiesid: userData.companiesid,
        logo
      };

      let packingListResult;

      if (editingId) {
        const { data: updatedPackingList, error: updateError } = await supabase
          .from('packinglist')
          .update(packingListData)
          .eq('id', editingId)
          .select()
          .single();

        if (updateError) throw updateError;
        packingListResult = updatedPackingList;

        await supabase
          .from('packing_products')
          .delete()
          .eq('packinglistid', editingId);
      } else {
        const { data: newPackingList, error: insertError } = await supabase
          .from('packinglist')
          .insert([packingListData])
          .select()
          .single();

        if (insertError) throw insertError;
        packingListResult = newPackingList;
      }

      if (packingListResult) {
        const productsWithPackingListId = products.map(product => ({
          ...product,
          packinglistid: packingListResult.id
        }));

        const { error: productsError } = await supabase
          .from('packing_products')
          .insert(productsWithPackingListId);

        if (productsError) throw productsError;
      }

      setShowForm(false);
      setEditingId(null);
      fetchPackingLists();
    } catch (error) {
      console.error('Error saving packing list:', error);
      setError('Error saving packing list. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this packing list?')) return;

    try {
      const { error } = await supabase
        .from('packinglist')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchPackingLists();
    } catch (error) {
      console.error('Error deleting packing list:', error);
      setError('Error deleting packing list. Please try again.');
    }
  };

  const handlePrint = async (packingList: PackingList) => {
    try {
      const { data: productsData, error: productsError } = await supabase
        .from('packing_products')
        .select('*')
        .eq('packinglistid', packingList.id);

      if (productsError) throw productsError;

      setSelectedPackingList(packingList);
      setSelectedPackingListProducts(productsData);
      setShowPrintPreview(true);
    } catch (error) {
      console.error('Error preparing print preview:', error);
      setError('Failed to prepare print preview');
    }
  };

  if (showPrintPreview && selectedPackingList) {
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
              <PackingListPDF 
                data={{
                  ...selectedPackingList,
                  products: selectedPackingListProducts
                }}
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
        <h1 className="text-2xl font-bold">Packing Lists</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-lg hover:bg-[#50e9b8] flex items-center gap-2"
        >
          <Plus size={20} />
          New Packing List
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
              <h2 className="text-xl font-bold">Create New Packing List</h2>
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
                <div className="text-sm text-gray-600">Start with a blank packing list form</div>
              </button>
              <button
                onClick={handleCreateFromInvoice}
                className="w-full bg-gray-100 text-gray-800 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors text-left"
              >
                <div className="font-semibold">Create from Invoice</div>
                <div className="text-sm text-gray-600">Select an existing invoice to use as a template</div>
              </button>
            </div>
          </div>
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

      {showForm ? (
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-lg shadow">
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
              <label className="block text-sm font-medium text-gray-700">Container Number</label>
              <input
                type="text"
                value={formData.containernr}
                onChange={e => setFormData(prev => ({ ...prev, containernr: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
          </div>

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
              />
            </div>
          </div>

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
              />
            </div>
          </div>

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
              />
            </div>
          </div>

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
              />
            </div>
          </div>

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
              <label className="block text-sm font-medium text-gray-700">Country of Origin</label>
              <input
                type="text"
                value={formData.countryoforigin}
                onChange={e => setFormData(prev => ({ ...prev, countryoforigin: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                required
              />
            </div>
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

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Products</h3>
              <div className="flex items-center gap-4">
                <ExcelUpload onProductsLoad={setProducts} />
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
              <div key={index} className="grid grid-cols-8 gap-4 p-4 bg-gray-50 rounded-md">
                <div className="col-span-1">
                  <label className="block text-sm font-medium text-gray-700">Code</label>
                  <input
                    type="text"
                    value={product.productsku}
                    onChange={e => handleProductChange(index, 'productsku', e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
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
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">NCM</label>
                  <input
                    type="text"
                    value={product.ncm}
                    onChange={e => handleProductChange(index, 'ncm', e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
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
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Boxes</label>
                  <input
                    type="number"
                    value={product.boxesquantity}
                    onChange={e => handleProductChange(index, 'boxesquantity', Number(e.target.value))}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Net Weight</label>
                  <input
                    type="number"
                    value={product.productnetweight}
                    onChange={e => handleProductChange(index, 'productnetweight', Number(e.target.value))}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Gross Weight</label>
                  <input
                    type="number"
                    value={product.productgrossweight}
                    onChange={e => handleProductChange(index, 'productgrossweight', Number(e.target.value))}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Volume</label>
                  <input
                    type="number"
                    value={product.productvolume}
                    onChange={e => handleProductChange(index, 'productvolume', Number(e.target.value))}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                    step="0.01"
                  />
                </div>
                <div className="flex flex-col">
                  <label className="block text-sm font-medium text-gray-700">Actions</label>
                  <button
                    type="button"
                    onClick={() => {
                      setProducts(prev => prev.filter((_, i) => i !== index));
                    }}
                    className="mt-1 text-red-600 hover:text-red-900 p-2"
                    title="Delete Product"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-gray-50 p-4 rounded-md">
            <h3 className="text-lg font-semibold mb-4">Totals</h3>
            <div className="grid grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Total Pieces</label>
                <input
                  type="number"
                  value={formData.packingpieces}
                  readOnly
                  className="mt-1 block w-full rounded-md bg-gray-100 border-gray-200"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Total Boxes</label>
                <input
                  type="number"
                  value={formData.packingboxes}
                  readOnly
                  className="mt-1 block w-full rounded-md bg-gray-100 border-gray-200"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Net Weight (kg)</label>
                <input
                  type="number"
                  value={formData.packingnetweight}
                  readOnly
                  className="mt-1 block w-full rounded-md bg-gray-100 border-gray-200"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Gross Weight (kg)</label>
                <input
                  type="number"
                  value={formData.packinggrossweight}
                  readOnly
                  className="mt-1 block w-full rounded-md bg-gray-100 border-gray-200"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Volume (m³)</label>
                <input
                  type="number"
                  value={formData.packingvolume}
                  readOnly
                  className="mt-1 block w-full rounded-md bg-gray-100 border-gray-200"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Notes</label>
            <textarea
              value={formData.note}
              onChange={e => setFormData(prev => ({ ...prev, note: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
              rows={4}
            />
          </div>

          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4  py-2 bg-[#62fbca] text-gray-800 rounded-md hover:bg-[#50e9b8]"
              disabled={loading}
            >
              {loading ? 'Saving...' : (editingId ? 'Update' : 'Create')}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Container</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Seller</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Buyer</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {packingLists.map((packingList) => (
                <tr key={packingList.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {format(new Date(packingList.date), 'dd/MM/yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {packingList.invnumber}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {packingList.containernr}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {packingList.seller}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {packingList.buyer}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => handlePrint(packingList)}
                        className="text-gray-600 hover:text-gray-900"
                        title="Print"
                      >
                        <Printer size={20} />
                      </button>
                      <button
                        onClick={() => handleEdit(packingList)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Pencil size={20} />
                      </button>
                      <button
                        onClick={() => handleDelete(packingList.id)}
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