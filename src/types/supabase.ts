export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string
          companyname: string
          created_at?: string
        }
        Insert: {
          id?: string
          companyname: string
          created_at?: string
        }
        Update: {
          id?: string
          companyname?: string
          created_at?: string
        }
      }
      proforma: {
        Row: {
          id: string
          date: string
          profnumber: string
          seller: string
          selleraddress: string
          buyer: string
          buyeraddress: string
          consignee: string
          consigneeaddress: string
          notify: string
          notifyaddress: string
          pol: string
          pod: string
          countryoforigin: string
          incoterm: string
          paymentterms: string
          netweight: number
          grossweight: number
          volume: number
          nrpackages: number
          meansoftransportation: string
          maritimefreight?: number
          insurance?: number
          totalincoterm: number
          bankinfo: string
          note: string
          companiesid: string
          created_at?: string
        }
        Insert: {
          id?: string
          date: string
          profnumber: string
          seller: string
          selleraddress: string
          buyer: string
          buyeraddress: string
          consignee: string
          consigneeaddress: string
          notify: string
          notifyaddress: string
          pol: string
          pod: string
          countryoforigin: string
          incoterm: string
          paymentterms: string
          netweight: number
          grossweight: number
          volume: number
          nrpackages: number
          meansoftransportation: string
          maritimefreight?: number
          insurance?: number
          totalincoterm: number
          bankinfo: string
          note: string
          companiesid: string
          created_at?: string
        }
        Update: {
          id?: string
          date?: string
          profnumber?: string
          seller?: string
          selleraddress?: string
          buyer?: string
          buyeraddress?: string
          consignee?: string
          consigneeaddress?: string
          notify?: string
          notifyaddress?: string
          pol?: string
          pod?: string
          countryoforigin?: string
          incoterm?: string
          paymentterms?: string
          netweight?: number
          grossweight?: number
          volume?: number
          nrpackages?: number
          meansoftransportation?: string
          maritimefreight?: number
          insurance?: number
          totalincoterm?: number
          bankinfo?: string
          note?: string
          companiesid?: string
          created_at?: string
        }
      }
      prof_products: {
        Row: {
          id: string
          proformaid: string
          productsku: string
          productdescription: string
          productquantity: number
          productprice: number
          producttotal: number
          created_at?: string
        }
        Insert: {
          id?: string
          proformaid: string
          productsku: string
          productdescription: string
          productquantity: number
          productprice: number
          producttotal: number
          created_at?: string
        }
        Update: {
          id?: string
          proformaid?: string
          productsku?: string
          productdescription?: string
          productquantity?: number
          productprice?: number
          producttotal?: number
          created_at?: string
        }
      }
      usuarios: {
        Row: {
          id: string
          name: string
          email: string
          senha: string
          first_access: boolean
          companiesid?: string
          created_at?: string
        }
        Insert: {
          id?: string
          name: string
          email: string
          senha: string
          first_access?: boolean
          companiesid?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string
          senha?: string
          first_access?: boolean
          companiesid?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}