import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import { useAuth } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import LoadingScreen from './components/common/LoadingScreen';

import LoginPage from './pages/Login.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/Dashboard.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import AdminPage from './pages/Admin.jsx';
import AgendaPage from './pages/Agenda.jsx';
import ClientsPage from './pages/ClientsPage.jsx';
import ConfiguracoesPage from './pages/Configuracoes.jsx';

const ProtectedRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  return currentUser ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }) => {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/dashboard" replace />;
};

const MainLayout = ({ children }) => {
  const [recolhido, setRecolhido] = useState(false);
  return (
    <div className="app-layout">
      <Sidebar isCollapsed={recolhido} toggleSidebar={() => setRecolhido((v) => !v)} />
      <main className="main-content">{children}</main>
    </div>
  );
};

// Os providers (tema, login e dados) ficam só em main.jsx.
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/*" element={<ProtectedRoute><MainLayout><Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/agenda" element={<AgendaPage />} />
          <Route path="/clientes" element={<ClientsPage />} />
          <Route path="/servicos" element={<ServicesPage />} />
          <Route path="/configuracoes" element={<ConfiguracoesPage />} />
          <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
        </Routes></MainLayout></ProtectedRoute>} />
      </Routes>
    </Router>
  );
}

export default App;
