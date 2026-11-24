import React from 'react';
import { Outlet } from 'react-router-dom';

export const StoreLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#DECBB0] text-[#241c14] selection:bg-[#CDB79A] selection:text-[#241c14]">
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
};
