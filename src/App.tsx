import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Settings from './pages/Settings';
import ChangePassword from './pages/ChangePassword';
import ResetPassword from './pages/ResetPassword';
import Proforma from './pages/Proforma';
import Invoice from './pages/Invoice';
import PackingList from './pages/PackingList';
import Financial from './pages/Financial';
import Dashboard from './pages/Dashboard';
import ImportacaoNF from './pages/ImportacaoNF';
import RequireAuth from './components/RequireAuth';
import RequireAdmin from './components/RequireAdmin';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/change-password" element={
          <RequireAuth>
            <ChangePassword />
          </RequireAuth>
        } />
        
        {/* Admin Routes */}
        <Route path="/admin" element={
          <RequireAdmin>
            <Register />
          </RequireAdmin>
        } />

        {/* Protected Routes */}
        <Route path="/" element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="proforma" element={<Proforma />} />
          <Route path="invoice" element={<Invoice />} />
          <Route path="packing-list" element={<PackingList />} />
          <Route path="financial" element={<Financial />} />
          <Route path="importacao-nf" element={<ImportacaoNF />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;