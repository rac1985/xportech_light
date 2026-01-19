export interface User {
  id: string;
  name: string;
  email: string;
  senha: string; 
  companiesid?: string;
}

export interface Company {
  id: string;
  companyname: string;
}

export interface Incoterm {
  id: string;
  incoterm: string;
}

export interface Proforma {
  id: string;
  date: string;
  profnumber: string;
  seller: string;
  selleraddress: string;
  buyer: string;
  buyeraddress: string;
  consignee: string;
  consigneeaddress: string;
  notify: string;
  notifyaddress: string;
  pol: string;
  pod: string;
  countryoforigin: string;
  incoterm: string;
  paymentterms: string;
  netweight: number;
  grossweight: number;
  volume: number;
  nrpackages: number;
  meansoftransportation: string;
  maritimefreight?: number;
  insurance?: number;
  totalincoterm: number;
  bankinfo: string;
  note: string;
  companiesid: string;
  logo?: string;
}

export interface ProformaProduct {
  id: string;
  proformaid: string;
  productsku: string;
  productdescription: string;
  productquantity: number;
  productprice: number;
  producttotal: number;
}

export interface Invoice {
  id: string;
  date: string;
  invnumber: string;
  seller: string;
  selleraddress: string;
  buyer: string;
  buyeraddress: string;
  consignee: string;
  consigneeaddress: string;
  notify: string;
  notifyaddress: string;
  pol: string;
  pod: string;
  countryoforigin: string;
  incoterm: string;
  paymentterms: string;
  netweight: number;
  grossweight: number;
  volume: number;
  nrpackages: number;
  meansoftransportation: string;
  maritimefreight?: number;
  insurance?: number;
  totalincoterm: number;
  bankinfo: string;
  note: string;
  companiesid: string;
  logo?: string;
  qtycntr: string;
}

export interface InvoiceProduct {
  id: string;
  invoiceid: string;
  productsku: string;
  productdescription: string;
  productquantity: number;
  productprice: number;
  producttotal: number;
}

export interface PackingList {
  id: string;
  date: string;
  logo?: string;
  invnumber: string;
  seller: string;
  selleraddress: string;
  buyer: string;
  buyeraddress: string;
  consignee: string;
  consigneeaddress: string;
  notify: string;
  notifyaddress: string;
  pol: string;
  pod: string;
  countryoforigin: string;
  meansoftransportation: string;
  containernr: string;
  packingpieces: number;
  packingboxes: number;
  packingnetweight: number;
  packinggrossweight: number;
  packingvolume: number;
  note?: string;
  companiesid: string;
}

export interface PackingProduct {
  id: string;
  packinglistid: string;
  productsku: string;
  productdescription: string;
  productquantity: number;
  boxesquantity: number;
  ncm: string;
  productnetweight: number;
  productgrossweight: number;
  productvolume: number;
}

export interface Financial {
  id: string;
  date: string;
  invoiceid: string;
  companiesid: string;
  clientname: string;
  suppliername: string;
  totalinvoiceusd: number;
  shipmentdate: string;
  paymenttype: string;
  duedate: string;
  currencyrate: number;
  totalpaymentbrl: number;
  downpayment: number;
  balance: number;
}

export interface FinancialOtherCost {
  id: string;
  financialid: string;
  description: string;
  value: number;
  currency: string;
}