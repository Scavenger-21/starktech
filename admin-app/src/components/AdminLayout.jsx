import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAdmin } from '../context/AdminContext';
import { getStorefrontUrl } from '../lib/storefrontUrl';

const NAV_ITEMS = [
  {
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
      </svg>
    ),
  },
  {
    label: 'Orders',
    path: '/admin/orders',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
    ),
  },
  {
    label: 'Products',
    path: '/admin/products',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
  },
  {
    label: 'Categories',
    path: '/admin/categories',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" />
      </svg>
    ),
  },
  {
    label: 'Customers',
    path: '/admin/customers',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    label: 'Landing Page Edits',
    path: '/admin/landing-edits',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
      </svg>
    ),
  },
];


export default function AdminLayout({ children }) {
  const { adminUser, logout } = useAdmin();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const adminEmail   = adminUser?.email ?? 'admin@starxlabs.in';
  const adminInitial = adminEmail.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#F7F7F4] text-[#172330] flex">

      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── FULL-HEIGHT SIDEBAR ─────────────────────────────────────────────── */}
      <aside
        className={`
          fixed top-0 left-0 bottom-0 h-screen w-60 bg-white border-r border-[#E8E6E0] z-50
          flex flex-col transition-transform duration-200 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:flex-shrink-0
        `}
      >
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-[#E8E6E0] flex items-center gap-3">
          {/* Logo mark */}
          <div className="w-8 h-8 rounded-full overflow-hidden bg-black flex items-center justify-center flex-shrink-0 border border-[#E8E6E0]">
            <img src="/logo-square.png" alt="STARX LABS" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col justify-center">
            <span className="font-semibold text-xs text-[#172330] tracking-tight leading-none">
              STARX LABS
            </span>
            <span className="text-[9px] font-semibold text-[#6B7280] tracking-widest uppercase mt-1">
              ADMIN PORTAL
            </span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors relative ${
                  isActive
                    /* Active: warm bg + left olive accent indicator */
                    ? 'bg-[#F4F4F0] text-[#172330] font-semibold pl-[10px] border-l-2 border-[#6F7658]'
                    : 'text-[#6B7280] hover:bg-[#F7F7F4] hover:text-[#172330] pl-3'
                }`
              }
            >
              <span className="text-current opacity-80">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom: Storefront Redirect + Administrator Profile + Logout */}
        <div className="mt-auto border-t border-[#E8E6E0] p-3.5 bg-white space-y-2.5">
          {getStorefrontUrl() ? (
            <a
              href={getStorefrontUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E8E6E0] bg-[#F8F7F4] hover:bg-[#172330] hover:text-white text-xs font-semibold text-[#172330] transition-colors"
            >
              <span>Visit Storefront ↗</span>
            </a>
          ) : (
            <span
              title="Set VITE_STOREFRONT_URL for this environment"
              className="w-full flex items-center justify-center px-3 py-2 rounded-lg border border-[#E8E6E0] bg-[#F8F7F4] text-xs font-medium text-[#6B7280] opacity-60 cursor-not-allowed"
            >
              Storefront URL Unconfigured
            </span>
          )}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Avatar — deep navy (20%) */}
              <div className="w-7 h-7 rounded-full bg-[#172330] text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
                {adminInitial}
              </div>
              <div className="flex flex-col truncate">
                <span className="text-xs font-medium text-[#172330] truncate leading-tight">
                  Administrator
                </span>
                <span className="text-[10px] text-[#6B7280] truncate">
                  {adminEmail}
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-1.5 rounded text-[#6B7280] hover:text-red-600 hover:bg-red-50 transition-colors flex-shrink-0 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT AREA ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">

        {/* Mobile Header Bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-[#E8E6E0] sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#172330] hover:bg-[#F7F7F4] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="text-xs font-bold text-[#172330] tracking-tight">STARX LABS ADMIN</span>
          <div className="w-7 h-7 rounded-full bg-[#172330] text-white flex items-center justify-center text-xs font-semibold">
            {adminInitial}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
