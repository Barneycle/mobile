import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { supabase } from '@ganapp/shared';
import './index.css';

// Expose supabase globally for debugging
window.supabase = supabase;
console.log('🔧 Supabase client exposed globally for debugging');

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);