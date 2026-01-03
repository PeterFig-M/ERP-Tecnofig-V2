import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login/Login";
import Register from "./pages/Register/Register";
import ForgotPassword from "./pages/ForgotPassword/ForgotPassword";

import Dashboard from "./pages/Dashboard/Dashboard";

import CrearCotizacion from "./pages/CrearCotizacion/CrearCotizacion";
import Cotizaciones from "./pages/Cotizaciones/Cotizaciones";

import CrearCliente from "./pages/CrearCliente/CrearCliente";
import Clientes from "./pages/Clientes/Clientes";

import CrearProducto from "./pages/CrearProducto/CrearProducto";
import Productos from "./pages/Productos/Productos";

import CrearFactura from "./pages/CrearFactura/CrearFactura";
import Facturas from "./pages/Facturas/Facturas";
import MainLayout from "./components/MainLayout";

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot" element={<ForgotPassword />} />

      {/* Rutas protegidas que conservan el dashboard (sidebar + header) */}
      <Route element={<MainLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />

        <Route path="/crear-cotizacion" element={<CrearCotizacion />} />
        <Route path="/cotizaciones" element={<Cotizaciones />} />

        <Route path="/crear-cliente" element={<CrearCliente />} />
        <Route path="/clientes" element={<Clientes />} />

        <Route path="/crear-producto" element={<CrearProducto />} />
        <Route path="/productos" element={<Productos />} />

        <Route path="/crear-factura" element={<CrearFactura />} />
        <Route path="/facturas" element={<Facturas />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
