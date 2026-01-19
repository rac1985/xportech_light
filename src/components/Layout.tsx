import React, { useEffect, useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { FileText, Package, Settings, LogOut, Home, ChevronRight, ChevronLeft, DollarSign, LayoutDashboard, Upload } from 'lucide-react';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      navigate('/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('userId');
    localStorage.removeItem('isAdmin');
    navigate('/login');
  };

  const isActive = (path: string) => {
    return location.pathname === path ? 'bg-[#62fbca] text-gray-800' : 'text-gray-600 hover:bg-gray-100';
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className={`${isExpanded ? 'w-64' : 'w-20'} bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out`}>
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="p-4 flex items-center justify-between border-b border-gray-200">
            {isExpanded && (
              <span className="text-lg font-semibold text-gray-800">Menu</span>
            )}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {isExpanded ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 p-4 space-y-2">
            <Link 
              to="/dashboard" 
              className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive('/dashboard')}`}
            >
              <LayoutDashboard size={20} />
              {isExpanded && <span>Dashboard</span>}
            </Link>
            <Link 
              to="/proforma" 
              className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive('/proforma')}`}
            >
              <FileText size={20} />
              {isExpanded && <span>Proforma</span>}
            </Link>
            <Link 
              to="/invoice" 
              className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive('/invoice')}`}
            >
              <FileText size={20} />
              {isExpanded && <span>Invoice</span>}
            </Link>
            <Link 
              to="/packing-list" 
              className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive('/packing-list')}`}
            >
              <Package size={20} />
              {isExpanded && <span>Packing List</span>}
            </Link>
            <Link 
              to="/financial" 
              className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive('/financial')}`}
            >
              <DollarSign size={20} />
              {isExpanded && <span>Financial</span>}
            </Link>
            <Link 
              to="/importacao-nf" 
              className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive('/importacao-nf')}`}
            >
              <Upload size={20} />
              {isExpanded && <span>Importação NF</span>}
            </Link>
          </nav>

          {/* Bottom Links */}
          <div className="p-4 border-t border-gray-200 space-y-2">
            <Link 
              to="/settings" 
              className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive('/settings')}`}
            >
              <Settings size={20} />
              {isExpanded && <span>Settings</span>}
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-3 p-3 rounded-lg text-red-500 hover:bg-red-50 transition-colors w-full"
            >
              <LogOut size={20} />
              {isExpanded && <span>Logout</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <div className="flex items-center">
            <img 
              src="https://xportechsolutions.com.br/wp-content/uploads/elementor/thumbs/XPORTECH_LOGO-qllgjyqtuygfv8tz011cx50eg8d8ewdwqk8box74ic.png" 
              alt="Xportech Solutions" 
              className="h-8"
            />
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-gray-600">
              {localStorage.getItem('userEmail')}
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}