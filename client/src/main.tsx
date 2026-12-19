import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from './App.js';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: {
    queries: { staleTime: 30000, retry: false },
    mutations: { retry: false, networkMode: 'always' },
  } })}>
    <BrowserRouter>
      <Routes><Route path="*" element={<App />} /></Routes>
    </BrowserRouter>
  </QueryClientProvider>,
);
