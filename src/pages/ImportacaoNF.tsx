import React, { useState, useEffect } from 'react';
import { Upload, FileText, X, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import productsData from '../data/products.json';

interface ProductData {
  codigo: string;
  descricao: string;
  valorUSD: number;
}

interface NFeProduct {
  codigo: string;
  descricao: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  descricaoIngles?: string;
  descricaoEspanhol?: string;
  valorUSD?: number;
  traduzindo?: boolean;
}

// Função para formatar número no formato brasileiro (1.234,56)
const formatBrazilianNumber = (value: number, decimals: number = 2): string => {
  if (isNaN(value) || value === 0) {
    return '0,' + '0'.repeat(decimals);
  }
  return value.toFixed(decimals).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

export default function ImportacaoNFPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<NFeProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');

  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      navigate('/login');
    }
  }, [navigate]);

  const translateText = async (text: string, targetLang: 'en' | 'es'): Promise<string> => {
    try {
      if (!text || text.trim() === '') return '';
      
      // Usar a API pública do Google Translate
      const langCode = targetLang === 'en' ? 'en' : 'es';
      const sourceLang = 'pt';
      
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${langCode}&dt=t&q=${encodeURIComponent(text)}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data && data[0] && data[0][0] && data[0][0][0]) {
        return data[0].map((item: any[]) => item[0]).join('');
      }
      
      return '';
    } catch (err) {
      console.error(`Erro ao traduzir para ${targetLang}:`, err);
      return '';
    }
  };

  const translateProducts = async (productsToTranslate: NFeProduct[]): Promise<NFeProduct[]> => {
    setTranslating(true);
    const translatedProducts: NFeProduct[] = [];

    for (const product of productsToTranslate) {
      if (product.descricao && product.descricao.trim() !== '') {
        // Traduzir para inglês e espanhol em paralelo
        const [descricaoIngles, descricaoEspanhol] = await Promise.all([
          translateText(product.descricao, 'en'),
          translateText(product.descricao, 'es')
        ]);

        translatedProducts.push({
          ...product,
          descricaoIngles,
          descricaoEspanhol
        });
      } else {
        translatedProducts.push(product);
      }
    }

    setTranslating(false);
    return translatedProducts;
  };

  const parseNFeXML = (xmlText: string): NFeProduct[] => {
    try {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlText, 'text/xml');

      // Verificar se há erros no parsing
      const parserError = xmlDoc.querySelector('parsererror');
      if (parserError) {
        throw new Error('Erro ao processar o XML. Verifique se o arquivo é válido.');
      }

      // Namespace da NFe
      const ns = 'http://www.portalfiscal.inf.br/nfe';
      
      // Buscar todos os elementos <det> (detalhes dos produtos)
      const detElements = xmlDoc.getElementsByTagNameNS(ns, 'det');
      const parsedProducts: NFeProduct[] = [];

      for (let i = 0; i < detElements.length; i++) {
        const det = detElements[i];
        const prod = det.getElementsByTagNameNS(ns, 'prod')[0];

        if (prod) {
          const codigo = prod.getElementsByTagNameNS(ns, 'cProd')[0]?.textContent || '';
          const descricao = prod.getElementsByTagNameNS(ns, 'xProd')[0]?.textContent || '';
          const quantidade = parseFloat(prod.getElementsByTagNameNS(ns, 'qCom')[0]?.textContent || '0');
          const valorUnitario = parseFloat(prod.getElementsByTagNameNS(ns, 'vUnCom')[0]?.textContent || '0');
          const valorTotal = parseFloat(prod.getElementsByTagNameNS(ns, 'vProd')[0]?.textContent || '0');

          // Buscar dados do produto no JSON pelo código
          const productData = (productsData as ProductData[]).find(p => p.codigo === codigo);

          parsedProducts.push({
            codigo,
            descricao,
            quantidade,
            valorUnitario,
            valorTotal,
            valorUSD: productData?.valorUSD
          });
        }
      }

      if (parsedProducts.length === 0) {
        throw new Error('Nenhum produto encontrado no XML da NFe.');
      }

      return parsedProducts;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Erro ao processar o XML da NFe.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Verificar se é um arquivo XML
    if (!file.name.toLowerCase().endsWith('.xml')) {
      setError('Por favor, selecione um arquivo XML válido.');
      return;
    }

    setLoading(true);
    setError(null);
    setFileName(file.name);

    try {
      const fileText = await file.text();
      const parsedProducts = parseNFeXML(fileText);
      
      // Traduzir as descrições
      const translatedProducts = await translateProducts(parsedProducts);
      setProducts(translatedProducts);
    } catch (err) {
      console.error('Error parsing XML:', err);
      setError(err instanceof Error ? err.message : 'Erro ao processar o arquivo XML.');
      setProducts([]);
      setFileName('');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setProducts([]);
    setFileName('');
    setError(null);
    // Resetar o input file
    const fileInput = document.getElementById('xml-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Importação de Nota Fiscal</h1>
        {products.length > 0 && (
          <button
            onClick={handleClear}
            className="flex items-center space-x-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            <X size={20} />
            <span>Limpar</span>
          </button>
        )}
      </div>

      {/* Upload Area */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-[#62fbca] transition-colors">
          <input
            id="xml-upload"
            type="file"
            accept=".xml"
            onChange={handleFileUpload}
            className="hidden"
            disabled={loading}
          />
          <label
            htmlFor="xml-upload"
            className={`cursor-pointer flex flex-col items-center space-y-4 ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="bg-gray-100 p-4 rounded-full">
              <Upload className="text-gray-600" size={48} />
            </div>
            <div>
              <p className="text-lg font-semibold text-gray-700">
                {loading ? 'Processando XML...' : translating ? 'Traduzindo descrições...' : fileName || 'Clique para fazer upload do XML da NFe'}
              </p>
              {!fileName && (
                <p className="text-sm text-gray-500 mt-2">
                  Selecione um arquivo XML de Nota Fiscal Eletrônica
                </p>
              )}
              {translating && (
                <div className="flex items-center justify-center mt-2">
                  <Loader2 className="animate-spin text-[#62fbca]" size={20} />
                </div>
              )}
            </div>
          </label>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6">
          <span className="block sm:inline">{error}</span>
        </div>
      )}

      {/* Products Table */}
      {products.length > 0 && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-800">
              Produtos da Nota Fiscal ({products.length} {products.length === 1 ? 'produto' : 'produtos'})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Código
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descrição (PT)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descrição (ES)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descrição (EN)
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantidade
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Valor Unitário (R$)
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Valor Total (R$)
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {products.map((product, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {product.codigo}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {product.descricao}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {product.traduzindo ? (
                        <Loader2 className="animate-spin text-gray-400" size={16} />
                      ) : product.descricaoEspanhol ? (
                        product.descricaoEspanhol
                      ) : (
                        <span className="text-gray-400 italic">Traduzindo...</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {product.traduzindo ? (
                        <Loader2 className="animate-spin text-gray-400" size={16} />
                      ) : product.descricaoIngles ? (
                        product.descricaoIngles
                      ) : (
                        <span className="text-gray-400 italic">Traduzindo...</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 text-right">
                      {formatBrazilianNumber(product.quantidade, 4)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 text-right">
                      R$ {formatBrazilianNumber(product.valorUnitario, 2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 text-right">
                      R$ {formatBrazilianNumber(product.valorTotal, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50">
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-right text-sm font-semibold text-gray-700">
                    Total:
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-gray-900">
                    R$ {formatBrazilianNumber(
                      products.reduce((sum, p) => sum + p.valorTotal, 0),
                      2
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {products.length === 0 && !loading && !error && (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <FileText className="mx-auto text-gray-400" size={64} />
          <p className="mt-4 text-lg text-gray-600">
            Nenhum produto importado ainda
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Faça upload de um arquivo XML de Nota Fiscal Eletrônica para visualizar os produtos
          </p>
        </div>
      )}
    </div>
  );
}
