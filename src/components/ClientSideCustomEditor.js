'use client';

import dynamic from 'next/dynamic';

const ClientSideCustomEditor = dynamic(
  () => import('./CustomEditor'),
  { 
    ssr: false,
    loading: () => (
      <div className="border border-gray-200 rounded-md p-8 bg-gray-50">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading editor...</span>
        </div>
      </div>
    )
  }
);

export default ClientSideCustomEditor;
