import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Font
} from '@react-pdf/renderer';
import { format } from 'date-fns';
import type { PackingList, PackingProduct } from '../types/database';

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
    backgroundColor: 'white',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    borderBottom: '1px solid #eee',
    paddingBottom: 10,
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
    paddingHorizontal: 5,
  },
  label: {
    fontWeight: 'bold',
    marginBottom: 3,
  },
  table: {
    marginVertical: 15,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    paddingVertical: 8,
    paddingHorizontal: 5,
    fontWeight: 'bold',
    fontSize: 9,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 6,
    paddingHorizontal: 5,
    fontSize: 9,
  },
  cell: {
    flex: 1,
    paddingHorizontal: 2,
  },
  totalsTable: {
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#eee',
  },
  totalsHeader: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 8,
    paddingHorizontal: 10,
    fontWeight: 'bold',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  totalsRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  totalsLabel: {
    flex: 1,
    fontWeight: 'bold',
  },
  totalsValue: {
    flex: 1,
    textAlign: 'right',
  },
  footer: {
    marginTop: 20,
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
  }
});

interface PackingListPDFProps {
  data: PackingList & {
    products: PackingProduct[];
  };
}

export default function PackingListPDF({ data }: PackingListPDFProps) {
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
            <Text style={styles.title}>PACKING LIST</Text>
            <Text>CONTAINER: {data.containernr}</Text>
            <Text>DATE: {format(new Date(data.date), 'dd/MM/yyyy')}</Text>
            <Text>INVOICE: {data.invnumber}</Text>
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
        <View style={[styles.section, { backgroundColor: '#f9fafb', padding: 10, borderRadius: 4 }]}>
          <View style={[styles.row, { borderBottomColor: 'transparent' }]}>
            <View style={styles.col}>
              <Text>PORT OF ORIGIN: {data.pol}</Text>
              <Text>PORT OF DESTINATION: {data.pod}</Text>
              <Text>COUNTRY OF ORIGIN: {data.countryoforigin}</Text>
            </View>
            <View style={styles.col}>
              <Text>MEANS OF TRANSPORTATION: {data.meansoftransportation}</Text>
              <Text>CONTAINER NUMBER: {data.containernr}</Text>
            </View>
          </View>
        </View>

        {/* Products Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.cell, { flex: 0.8 }]}>CODE</Text>
            <Text style={[styles.cell, { flex: 2.5 }]}>DESCRIPTION</Text>
            <Text style={[styles.cell, { flex: 0.8 }]}>NCM</Text>
            <Text style={[styles.cell, { flex: 0.6 }]}>QTY</Text>
            <Text style={[styles.cell, { flex: 0.6 }]}>BOXES</Text>
            <Text style={[styles.cell, { flex: 0.8 }]}>NET KG</Text>
            <Text style={[styles.cell, { flex: 0.8 }]}>GROSS KG</Text>
            <Text style={[styles.cell, { flex: 0.8 }]}>VOL. M³</Text>
          </View>
          {data.products.map((product, index) => (
            <View key={index} style={[styles.tableRow, styles.breakAvoid]}>
              <Text style={[styles.cell, { flex: 0.8 }]}>{product.productsku}</Text>
              <Text style={[styles.cell, { flex: 2.5 }]}>{product.productdescription}</Text>
              <Text style={[styles.cell, { flex: 0.8 }]}>{product.ncm}</Text>
              <Text style={[styles.cell, { flex: 0.6, textAlign: 'right' }]}>{product.productquantity}</Text>
              <Text style={[styles.cell, { flex: 0.6, textAlign: 'right' }]}>{product.boxesquantity}</Text>
              <Text style={[styles.cell, { flex: 0.8, textAlign: 'right' }]}>{product.productnetweight.toFixed(2)}</Text>
              <Text style={[styles.cell, { flex: 0.8, textAlign: 'right' }]}>{product.productgrossweight.toFixed(2)}</Text>
              <Text style={[styles.cell, { flex: 0.8, textAlign: 'right' }]}>{product.productvolume.toFixed(3)}</Text>
            </View>
          ))}
        </View>

        {/* Totals Table */}
        <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={[styles.cell, { flex: 1.0 }]}>TOTAL PIECES</Text>
          <Text style={[styles.cell, { flex: 1.0 }]}>TOTAL BOXES</Text>
          <Text style={[styles.cell, { flex: 2.0 }]}>TOTAL NET WEIGHT</Text>
          <Text style={[styles.cell, { flex: 2.0 }]}>TOTAL GROSS WEIGHT</Text>
          <Text style={[styles.cell, { flex: 1.0 }]}>TOTAL VOLUME</Text>
        </View>
          
        <View style={[styles.tableRow, styles.breakAvoid]}>        
            <Text style={[styles.cell, { flex: 1.0 }]}>{data.packingpieces}</Text>
            <Text style={[styles.cell, { flex: 1.0 }]}>{data.packingboxes}</Text>
            <Text style={[styles.cell, { flex: 2.0 }]}>{data.packingnetweight.toFixed(2)} KG</Text>
            <Text style={[styles.cell, { flex: 2.0 }]}>{data.packinggrossweight.toFixed(2)} KG</Text>
            <Text style={[styles.cell, { flex: 1.0 }]}>{data.packingvolume.toFixed(3)} M³</Text>
        </View>       
        </View>


        {/* Notes */}
        {data.note && (
          <View style={[styles.footer, styles.breakAvoid]}>
            <Text style={styles.label}>NOTES:</Text>
            <Text>{data.note}</Text>
          </View>
        )}

        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  );
}