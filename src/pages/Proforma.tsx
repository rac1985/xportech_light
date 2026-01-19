import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Printer } from 'lucide-react';
import { supabase, uploadLogo } from '../lib/supabase';
import { format } from 'date-fns';
import type { Proforma, ProformaProduct, Incoterm } from '../types/database';
import { PDFViewer } from '@react-pdf/renderer';
import ProformaPDF from '../components/ProformaPDF';
import { useNavigate } from 'react-router-dom';
import ExcelUploadProforma from '../components/ExcelUploadProforma';

export default function ProformaPage() {
  const navigate = useNavigate();
  const [proformas, setProformas] = useState<Proforma[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [incoterms, setIncoterms] = useState<Incoterm[]>([]);
  const [products, setProducts] = useState<Omit<ProformaProduct, 'id' | 'proformaid'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [selectedProforma, setSelectedProforma] = useState<Proforma | null>(null);
  const [selectedProformaProducts, setSelectedProformaProducts] = useState<ProformaProduct[]>([]);
  const [logo, setLogo] = useState<string>('');
  const [formData, setFormData] = useState<Omit<Proforma, 'id' | 'date' | 'totalincoterm' | 'companiesid'>>({
    profnumber: '',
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
    note: ''
  });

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

  useEffect(() => {
    const checkAuth = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        navigate('/login');
        return;
      }
      fetchProformas();
      fetchIncoterms();
    };

    checkAuth();
  }, [navigate]);

  const fetchProformas = async () => {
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

  const handleAddProduct = () => {
    setProducts(prev => [...prev, {
      productsku: '',
      productdescription: '',
      productquantity: 0,
      productprice: 0,
      producttotal: 0
    }]);
  };

  const handleProductChange = (index: number, field: keyof Omit<ProformaProduct, 'id' | 'proformaid'>, value: string | number) => {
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

  const handleEdit = async (proforma: Proforma) => {
    try {
      setEditingId(proforma.id);
      setFormData({
        profnumber: proforma.profnumber,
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
        note: proforma.note
      });

      if (proforma.logo) {
        setLogo(proforma.logo);
      } else {
        setLogo('');
      }

      const { data: productsData, error: productsError } = await supabase
        .from('prof_products')
        .select('*')
        .eq('proformaid', proforma.id);

      if (productsError) throw productsError;

      setProducts(productsData.map(({ id, proformaid, ...rest }) => rest));
      setShowForm(true);
    } catch (error) {
      console.error('Error loading proforma for editing:', error);
      setError('Failed to load proforma for editing');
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

      const proformaData = {
        ...formData,
        date: new Date().toISOString(),
        totalincoterm: calculateTotal(),
        companiesid: userData.companiesid,
        logo
      };

      let proformaResult;

      if (editingId) {
        const { data: updatedProforma, error: updateError } = await supabase
          .from('proforma')
          .update(proformaData)
          .eq('id', editingId)
          .select()
          .single();

        if (updateError) throw updateError;
        proformaResult = updatedProforma;

        await supabase
          .from('prof_products')
          .delete()
          .eq('proformaid', editingId);
      } else {
        const { data: newProforma, error: insertError } = await supabase
          .from('proforma')
          .insert([proformaData])
          .select()
          .single();

        if (insertError) throw insertError;
        proformaResult = newProforma;
      }

      if (proformaResult) {
        const productsWithProformaId = products.map(product => ({
          ...product,
          proformaid: proformaResult.id
        }));

        const { error: productsError } = await supabase
          .from('prof_products')
          .insert(productsWithProformaId);

        if (productsError) throw productsError;
      }

      setShowForm(false);
      setEditingId(null);
      fetchProformas();
    } catch (error) {
      console.error('Error saving proforma:', error);
      setError('Error saving proforma. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this proforma?')) return;

    try {
      const { error } = await supabase
        .from('proforma')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchProformas();
    } catch (error) {
      console.error('Error deleting proforma:', error);
      setError('Error deleting proforma. Please try again.');
    }
  };

  const handlePrint = async (proforma: Proforma) => {
    try {
      const { data: productsData, error: productsError } = await supabase
        .from('prof_products')
        .select('*')
        .eq('proformaid', proforma.id);

      if (productsError) throw productsError;

      setSelectedProforma(proforma);
      setSelectedProformaProducts(productsData);
      setShowPrintPreview(true);
    } catch (error) {
      console.error('Error preparing print preview:', error);
      setError('Failed to prepare print preview');
    }
  };

  if (showPrintPreview && selectedProforma) {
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
              <ProformaPDF 
                data={{
                  ...selectedProforma,
                  products: selectedProformaProducts
                }}
                incoterm={selectedProforma.incoterm}
              />
            </PDFViewer>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#62fbca]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <p className="text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Proforma Invoices</h1>
        <button
          onClick={() => {
            setEditingId(null);
            setFormData({
              profnumber: '',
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
              note: ''
            });
            setProducts([]);
            setLogo('');
            setShowForm(true);
          }}
          className="bg-[#62fbca] text-gray-800 px-4 py-2 rounded-md hover:bg-[#50e9b8] flex items-center gap-2"
        >
          <Plus size={20} />
          Create New
        </button>
      </div>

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
              <label className="block text-sm font-medium text-gray-700">Proforma Number</label>
              <input
                type="text"
                value={formData.profnumber}
                onChange={e => setFormData(prev => ({ ...prev, profnumber: e.target.value }))}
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

          <div className="grid grid-cols-2 gap-4">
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

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Products</h3>
              <div className="flex items-center gap-4">
                <ExcelUploadProforma onProductsLoad={setProducts} />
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
              <div key={index} className="grid grid-cols-6 gap-4 p-4 bg-gray-50 rounded-md">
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
                  <input
                    type="number"
                    value={product.productprice}
                    onChange={e => handleProductChange(index, 'productprice', Number(e.target.value))}
                    className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                    required
                    step="0.01"
                    min="0"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => {
                      setProducts(prev => prev.filter((_, i) => i !== index));
                    }}
                    className="text-red-600 hover:text-red-900 p-2"
                    title="Delete Product"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            ))}

            <div className="mt-6 p-4 bg-gray-50 rounded-md">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-medium">Subtotal:</span>
                  <span>USD {products.reduce((sum, p) => sum + p.producttotal, 0).toFixed(2)}</span>
                
                </div>

                {formData.incoterm && formData.incoterm !== 'EXW' && formData.incoterm !== 'FOB' && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Maritime Freight:</span>
                      <div className="flex items-center gap-2">
                        <span>USD</span>
                        <input
                          type="number"
                          value={formData.maritimefreight}
                          onChange={e => setFormData(prev => ({ ...prev, maritimefreight: Number(e.target.value) }))}
                          className="w-32 rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                          required
                          step="0.01"
                          min="0"
                        />
                      </div>
                    </div>

                    {formData.incoterm === 'CIF' && (
                      <div className="flex justify-between items-center">
                        <span className="font-medium">Insurance:</span>
                        <div className="flex items-center gap-2">
                          <span>USD</span>
                          <input
                            type="number"
                            value={formData.insurance}
                            onChange={e => setFormData(prev => ({ ...prev, insurance: Number(e.target.value) }))}
                            className="w-32 rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
                            required
                            step="0.01"
                            min="0"
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className="pt-2 mt-2 border-t border-gray-200">
                  <div className="flex justify-between items-center text-lg font-bold">
                    <span>Total {formData.incoterm || ''}:</span>
                    <span>USD {calculateTotal().toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Bank Information</label>
            <textarea
              value={formData.bankinfo}
              onChange={e => setFormData(prev => ({ ...prev, bankinfo: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
              rows={3}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Note</label>
            <textarea
              value={formData.note}
              onChange={e => setFormData(prev => ({ ...prev, note: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-200 shadow-sm focus:border-[#62fbca] focus:ring-[#62fbca]"
              rows={3}
            />
          </div>

          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#62fbca] text-gray-800 rounded-md hover:bg-[#50e9b8]"
              disabled={loading}
            >
              {loading ? 'Saving...' : editingId ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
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
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {proformas.map((proforma) => (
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
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <button
                      onClick={() => handlePrint(proforma)}
                      className="text-gray-600 hover:text-gray-900"
                      title="Print"
                    >
                      <Printer size={20} />
                    </button>
                    <button
                      onClick={() => handleEdit(proforma)}
                      className="text-blue-600 hover:text-blue-900"
                      title="Edit"
                    >
                      <Pencil size={20} />
                    </button>
                    <button
                      onClick={() => handleDelete(proforma.id)}
                      className="text-red-600 hover:text-red-900"
                      title="Delete"
                    >
                      <Trash2 size={20} />
                    </button>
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