import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function MainLayout() {
  return (
    <div className="flex min-h-screen bg-canvas text-fg-primary font-body">
      {/* Sidebar - fixed on desktop */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative min-w-0">
        {/* The Cosmic Glow - applied only once at the top center of the main content */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[400px] pointer-events-none opacity-60 z-0" 
             style={{ backgroundImage: 'var(--glow-cosmic)' }}>
        </div>

        {/* Top Navigation */}
        <TopBar />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto z-10 relative">
          <div className="max-w-[1600px] mx-auto w-full px-8 md:px-12 lg:px-16 pt-8 pb-16">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
