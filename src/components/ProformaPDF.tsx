import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  PDFViewer,
  Font
} from '@react-pdf/renderer';
import { format } from 'date-fns';

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  logo: {
    width: 100,
    height: 'auto',
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  section: {
    marginBottom: 15,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 5,
  },
  col: {
    flex: 1,
  },
  label: {
    fontWeight: 'bold',
    marginBottom: 3,
  },
  table: {
    marginVertical: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    paddingVertical: 5,
    backgroundColor: '#f3f4f6',
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 5,
    minHeight: 25,
    alignItems: 'center',
  },
  cell: {
    flex: 1,
    padding: 3,
  },
  totals: {
    marginTop: 10,
    alignItems: 'flex-end',
  },
  footer: {
    marginTop: 'auto',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
  },
  weights: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
  },
  pageNumber: {
    position: 'absolute',
    fontSize: 10,
    bottom: 20,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#666',
  },
  breakAvoid: {
    breakInside: 'avoid',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingVertical: 3,
  },
  totalLabel: {
    marginRight: 10,
    fontWeight: 'bold',
  },
  totalValue: {
    width: '15%',
    textAlign: 'right',
    paddingRight: 3,
  },
  subtotalSection: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#000',
    paddingTop: 5,
  }
});

interface ProformaPDFProps {
  data: {
    logo?: string;
    profnumber: string;
    date: string;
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
    products: Array<{
      productsku: string;
      productdescription: string;
      productquantity: number;
      productprice: number;
      producttotal: number;
    }>;
    maritimefreight?: number;
    insurance?: number;
    totalincoterm: number;
    bankinfo: string;
    note: string;
  };
  incoterm: string;
}

export default function ProformaPDF({ data, incoterm }: ProformaPDFProps) {
  const subtotal = data.products.reduce((sum, p) => sum + p.producttotal, 0);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          {data.logo && (
            <Image
              style={styles.logo}
              src={data.logo}
            />
          )}
          <View>
            <Text style={styles.title}>PROFORMA INVOICE</Text>
            <Text>NUMBER: {data.profnumber}</Text>
            <Text>DATE: {format(new Date(data.date), 'dd/MM/yyyy')}</Text>
          </View>
        </View>

        {/* Parties Information */}
        <View style={styles.section}>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>SELLER:</Text>
              <Text>{data.seller}</Text>
              <Text>{data.selleraddress}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>BUYER:</Text>
              <Text>{data.buyer}</Text>
              <Text>{data.buyeraddress}</Text>
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>CONSIGNEE:</Text>
              <Text>{data.consignee}</Text>
              <Text>{data.consigneeaddress}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>NOTIFY:</Text>
              <Text>{data.notify}</Text>
              <Text>{data.notifyaddress}</Text>
            </View>
          </View>
        </View>

        {/* Shipment Details */}
        <View style={styles.section}>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text>PORT OF LOADING: {data.pol}</Text>
              <Text>PORT OF DISCHARGE: {data.pod}</Text>
              <Text>COUNTRY OF ORIGIN: {data.countryoforigin}</Text>
            </View>
            <View style={styles.col}>
              <Text>PAYMENT TERMS: {data.paymentterms}</Text>
              <Text>INCOTERMS: {incoterm}</Text>
              <Text>MEANS OF TRANSPORTATION: {data.meansoftransportation}</Text>
            </View>
          </View>
        </View>

        {/* Weight and Package Information */}
        <View style={[styles.weights, styles.breakAvoid]}>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text>NET WEIGHT: {data.netweight.toFixed(2)} KG</Text>
              <Text>GROSS WEIGHT: {data.grossweight.toFixed(2)} KG</Text>
            </View>
            <View style={styles.col}>
              <Text>VOLUME: {data.volume.toFixed(2)} M³</Text>
              <Text>NUMBER OF PACKAGES: {data.nrpackages}</Text>
            </View>
          </View>
        </View>

        {/* Products Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.cell, { flex: 0.5 }]}>CODE</Text>
            <Text style={[styles.cell, { flex: 2 }]}>DESCRIPTION</Text>
            <Text style={[styles.cell, { textAlign: 'right' }]}>QUANTITY</Text>
            <Text style={[styles.cell, { textAlign: 'right' }]}>PRICE USD</Text>
            <Text style={[styles.cell, { textAlign: 'right' }]}>TOTAL USD</Text>
          </View>
          {data.products.map((product, index) => (
            <View key={index} style={[styles.tableRow, styles.breakAvoid]}>
              <Text style={[styles.cell, { flex: 0.5 }]}>{product.productsku}</Text>
              <Text style={[styles.cell, { flex: 2 }]}>{product.productdescription}</Text>
              <Text style={[styles.cell, { textAlign: 'right' }]}>{product.productquantity}</Text>
              <Text style={[styles.cell, { textAlign: 'right' }]}>{product.productprice.toFixed(2)}</Text>
              <Text style={[styles.cell, { textAlign: 'right' }]}>{product.producttotal.toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* Totals Section */}
        <View style={[styles.subtotalSection, styles.breakAvoid]}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>SUBTOTAL:</Text>
            <Text style={styles.totalValue}>USD {subtotal.toFixed(2)}</Text>
          </View>

          {['CFR', 'CIF'].includes(incoterm) && data.maritimefreight && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>MARITIME FREIGHT:</Text>
              <Text style={styles.totalValue}>USD {data.maritimefreight.toFixed(2)}</Text>
            </View>
          )}

          {incoterm === 'CIF' && data.insurance && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>INSURANCE:</Text>
              <Text style={styles.totalValue}>USD {data.insurance.toFixed(2)}</Text>
            </View>
          )}

          <View style={[styles.totalRow, { marginTop: 5, borderTopWidth: 1, borderTopColor: '#000', paddingTop: 5 }]}>
            <Text style={[styles.totalLabel, { fontSize: 11 }]}>TOTAL {incoterm}:</Text>
            <Text style={[styles.totalValue, { fontSize: 11, fontWeight: 'bold' }]}>
              USD {data.totalincoterm.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Additional Information */}
        <View style={[styles.footer, styles.breakAvoid]}>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>BANK INFORMATION:</Text>
              <Text>{data.bankinfo}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>NOTES:</Text>
              <Text>{data.note}</Text>
            </View>
          </View>
        </View>

        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  );
}