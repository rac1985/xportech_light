import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Lista completa e organizada de todas as dependências CommonJS que precisam ser pré-empacotadas
const commonJsDependencies = [
  // ========== POLYFILLS DO NODE.JS ==========
  // Nota: process e util são polyfills globais, não pacotes npm, então não devem estar aqui
  'buffer',
  'events',
  
  // ========== DEPENDÊNCIAS DO FONTKIT (usado pelo @react-pdf) ==========
  'unicode-trie',
  'unicode-properties',
  'brotli',
  'brotli/decompress.js',
  'clone',
  'tiny-inflate',
  'dfa',
  'restructure',
  'fast-deep-equal',
  
  // ========== DEPENDÊNCIAS DO @react-pdf/pdfkit ==========
  'jay-peg',
  'browserify-zlib',
  
  // Pako e todos os seus submódulos usados (usado no browser)
  'pako',
  'pako/lib/zlib/zstream.js',
  'pako/lib/zlib/deflate.js',
  'pako/lib/zlib/inflate.js',
  'pako/lib/zlib/constants.js',
  'pako/lib/zlib/adler32.js',
  'pako/lib/zlib/crc32.js',
  'pako/lib/zlib/gzheader.js',
  'pako/lib/zlib/inffast.js',
  'pako/lib/zlib/inftrees.js',
  'pako/lib/zlib/messages.js',
  'pako/lib/zlib/trees.js',
  'pako/lib/deflate.js',
  'pako/lib/inflate.js',
  'pako/lib/utils/common.js',
  'pako/lib/utils/strings.js',
  
  // Crypto-js e todos os seus submódulos usados
  'crypto-js',
  'crypto-js/core.js',
  'crypto-js/md5.js',
  'crypto-js/aes.js',
  'crypto-js/sha1.js',
  'crypto-js/sha256.js',
  'crypto-js/sha512.js',
  'crypto-js/hmac.js',
  'crypto-js/cipher-core.js',
  'crypto-js/enc-base64.js',
  'crypto-js/enc-hex.js',
  'crypto-js/enc-utf8.js',
  
  // ========== DEPENDÊNCIAS DO @react-pdf/font ==========
  'cross-fetch',
  'cross-fetch/dist/browser-ponyfill.js',
  'is-url',
  
  // ========== DEPENDÊNCIAS DO @react-pdf/render (SVG) ==========
  'abs-svg-path',
  'normalize-svg-path',
  'parse-svg-path',
  'svg-arc-to-cubic-bezier',
  'color-string',
  'hsl-to-hex',
  
  // ========== DEPENDÊNCIAS DO @react-pdf/stylesheet ==========
  'media-engine',
  'postcss-value-parser',
  'postcss-value-parser/lib/parse.js',
  'postcss-value-parser/lib/stringify.js',
  'postcss-value-parser/lib/unit.js',
  'postcss-value-parser/lib/walk.js',
  
  // ========== DEPENDÊNCIAS DO @react-pdf/textkit ==========
  'hyphen',
  'hyphen/hyphen.js',
  'hyphen/patterns/en-us.js',
  'bidi-js',
  
  // ========== DEPENDÊNCIAS DO @react-pdf/renderer ==========
  'queue',
  'scheduler',
  'object-assign',
  'prop-types',
  
  // ========== DEPENDÊNCIAS DO @react-pdf/layout ==========
  'yoga-layout',
  
  // ========== OUTRAS DEPENDÊNCIAS DO PROJETO ==========
  'bcryptjs'
];

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  
  resolve: {
    alias: {
      'base64-js': resolve('node_modules/base64-js/index.js')
    },
    // Força a resolução de módulos CommonJS
    dedupe: ['react', 'react-dom']
  },
  
  build: {
    commonjsOptions: {
      // Inclui todos os pacotes que podem ter módulos CommonJS
      include: [
        /@react-pdf/,
        /fontkit/,
        /crypto-js/,
        /pako/,
        /postcss-value-parser/,
        /hsl-to-hex/,
        /color-string/,
        /media-engine/,
        /hyphen/,
        /bidi-js/,
        /queue/,
        /scheduler/,
        /object-assign/,
        /prop-types/,
        /yoga-layout/,
        /node_modules/
      ],
      transformMixedEsModules: true,
      defaultIsModuleExports: true,
      // Força a transformação de módulos CommonJS
      requireReturnsDefault: 'auto',
      // Trata módulos sem default export
      strictRequires: false
    },
    rollupOptions: {
      output: {
        format: 'es',
        // Preserva nomes de módulos para melhor debugging
        preserveModules: false
      }
    },
    // Aumenta o limite de avisos para builds grandes
    chunkSizeWarningLimit: 1000
  },
  
  optimizeDeps: {
    // Pré-empacota todas as dependências CommonJS conhecidas
    include: commonJsDependencies,
    exclude: ['@react-pdf/renderer'],
    
    esbuildOptions: {
      // Força o tratamento de módulos CommonJS
      mainFields: ['browser', 'module', 'main'],
      // Define variáveis globais para compatibilidade
      define: {
        global: 'globalThis'
      },
      // Trata módulos CommonJS corretamente durante a otimização
      // O Vite converterá automaticamente CommonJS para ESM
    }
    
    // Força a re-otimização quando necessário (descomente se precisar)
    // force: true
  },
  
  define: {
    // Define variáveis globais para compatibilidade com código Node.js
    global: 'globalThis',
    'process.env': '{}',
    'process.platform': JSON.stringify('browser'),
    'process.version': JSON.stringify('v16.0.0'),
    'process.browser': JSON.stringify(true)
  },
  
    ssr: {
    // Configuração SSR para evitar problemas com módulos CommonJS
    noExternal: [/@react-pdf/, /fontkit/, /crypto-js/, /pako/, /yoga-layout/]
  },
  
  // Configurações de servidor de desenvolvimento
  server: {
    fs: {
      // Permite servir arquivos de node_modules
      allow: ['..']
    }
  }
});
