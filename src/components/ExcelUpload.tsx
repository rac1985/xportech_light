import React, { useRef } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { PackingProduct } from '../types/database';

interface ExcelUploadProps {
  onProductsLoad: (products: Omit<PackingProduct, 'id' | 'packinglistid'>[]) => void;
}

export default function ExcelUpload({ onProductsLoad }: ExcelUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const products = jsonData.map((row: any) => ({
          productsku: row['Code'] || '',
          productdescription: row['Description'] || '',
          productquantity: Number(row['Quantity']) || 0,
          boxesquantity: Number(row['Boxes']) || 0,
          ncm: row['NCM'] || '',
          productnetweight: Number(row['Net Weight']) || 0,
          productgrossweight: Number(row['Gross Weight']) || 0,
          productvolume: Number(row['Volume']) || 0
        }));

        onProductsLoad(products);

        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } catch (error) {
        console.error('Error parsing Excel file:', error);
        alert('Error parsing Excel file. Please make sure it follows the correct format.');
      }
    };

    reader.onerror = () => {
      alert('Error reading file');
    };

    reader.readAsBinaryString(file);
  };

  const handleDownloadTemplate = () => {
    const template = [
      {
        'Code': 'SKU123',
        'Description': 'Sample Product',
        'NCM': '12345678',
        'Quantity': 100,
        'Boxes': 10,
        'Net Weight': 500.00,
        'Gross Weight': 550.00,
        'Volume': 2.500
      }
    ];

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, 'packing-list-template.xlsx');
  };

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={handleDownloadTemplate}
        className="text-blue-600 hover:text-blue-800 flex items-center gap-2"
      >
        <FileSpreadsheet size={20} />
        Download Template
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFileUpload}
        className="hidden"
        id="excel-upload"
      />
      <label
        htmlFor="excel-upload"
        className="cursor-pointer bg-[#62fbca] text-gray-800 px-4 py-2 rounded-md hover:bg-[#50e9b8] flex items-center gap-2"
      >
        <FileSpreadsheet size={20} />
        Upload Excel
      </label>
    </div>
  );
}