/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Package, ShoppingCart, Timer, CheckCircle, XCircle, AlertCircle, RefreshCcw, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProductStatus {
  id: string;
  name: string;
  total: number;
  available: number;
  reserved: number;
}

export default function App() {
  const [products, setProducts] = useState<ProductStatus[]>([]);
  const [userId, setUserId] = useState(`user_${Math.floor(Math.random() * 1000)}`);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<{ id: string; msg: string; type: 'success' | 'error' | 'info' }[]>([]);
  const [newProduct, setNewProduct] = useState({ name: 'Limited Edition Watch', price: 199, stock: 50 });

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (Array.isArray(data)) setProducts(data);
    } catch (err) {
      addLog('Failed to fetch product status', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000); // Polling every 3s
    return () => clearInterval(interval);
  }, []);

  const addLog = (msg: string, type: 'success' | 'error' | 'info') => {
    setLogs(prev => [{ id: Date.now().toString(), msg, type }, ...prev].slice(0, 5));
  };

  const handleCreateProduct = async () => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProduct),
      });
      if (res.ok) {
        addLog(`Created product: ${newProduct.name}`, 'success');
        fetchStatus();
      } else {
        const err = await res.json();
        addLog(err.error || 'Failed to create product', 'error');
      }
    } catch (err) {
      addLog('Create product error', 'error');
    }
  };

  const handleReserve = async (productId: string) => {
    try {
      const res = await fetch('/api/reserve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, userId, quantity: 1 }),
      });
      const data = await res.json();
      if (res.ok) {
        addLog(`Reserved 1 unit for ${userId}`, 'success');
        fetchStatus();
      } else {
        addLog(data.error, 'error');
      }
    } catch (err) {
      addLog('Reservation error', 'error');
    }
  };

  const handleCheckout = async (productId: string) => {
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, userId }),
      });
      const data = await res.json();
      if (res.ok) {
        addLog(`Checkout completed for ${userId}!`, 'success');
        fetchStatus();
      } else {
        addLog(data.error, 'error');
      }
    } catch (err) {
      addLog('Checkout error', 'error');
    }
  };

  const handleCancel = async (productId: string) => {
    try {
      const res = await fetch('/api/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, userId }),
      });
      if (res.ok) {
        addLog(`Reservation cancelled for ${userId}`, 'info');
        fetchStatus();
      }
    } catch (err) {
      addLog('Cancel error', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans p-6">
      <header className="max-w-6xl mx-auto mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-950 flex items-center gap-2">
            <Timer className="text-orange-500" /> FlashSale Pro
          </h1>
          <p className="text-neutral-500 mt-1">High-concurrency stock management with Redis</p>
        </div>
        <div className="bg-white border p-2 px-4 rounded-full text-sm font-mono flex items-center gap-2 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          User: {userId}
          <button onClick={() => setUserId(`user_${Math.floor(Math.random() * 1000)}`)} className="hover:text-orange-500 transition-colors">
            <RefreshCcw size={14} />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Creation Panel */}
        <div className="lg:col-span-1 space-y-6">
          <section className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Plus size={20} className="text-blue-500" /> New Flash Deal
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Product Name</label>
                <input 
                  type="text" 
                  value={newProduct.name} 
                  onChange={e => setNewProduct(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full mt-1 bg-neutral-50 border rounded-lg p-2 focus:ring-2 focus:ring-blue-500/20 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Initial Stock</label>
                <input 
                  type="number" 
                  value={newProduct.stock} 
                  onChange={e => setNewProduct(prev => ({ ...prev, stock: parseInt(e.target.value) }))}
                  className="w-full mt-1 bg-neutral-50 border rounded-lg p-2 outline-none"
                />
              </div>
              <button 
                onClick={handleCreateProduct}
                className="w-full bg-neutral-950 text-white rounded-lg py-2 font-medium hover:bg-neutral-800 transition-colors"
              >
                Launch Sale
              </button>
            </div>
          </section>

          <section className="bg-neutral-900 text-neutral-100 rounded-2xl p-6 shadow-xl overflow-hidden relative">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertCircle size={20} className="text-orange-400" /> Activity Log
            </h2>
            <div className="space-y-3 min-h-[150px]">
              <AnimatePresence mode="popLayout">
                {logs.map(log => (
                  <motion.div 
                    key={log.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className={`text-sm p-3 rounded-lg border flex items-center gap-2 ${
                      log.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' :
                      log.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                      'bg-blue-500/10 border-blue-500/20 text-blue-400'
                    }`}
                  >
                    {log.type === 'success' ? <CheckCircle size={14} /> : log.type === 'error' ? <XCircle size={14} /> : <Timer size={14} />}
                    {log.msg}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        </div>

        {/* Product List */}
        <div className="lg:col-span-2 space-y-6">
          {products.length === 0 ? (
            <div className="bg-white border rounded-2xl p-12 text-center text-neutral-400">
              <Package size={48} className="mx-auto mb-4 opacity-20" />
              <p>No active deals. Launch a product to start testing.</p>
            </div>
          ) : (
            products.map(product => (
              <motion.div 
                layout
                key={product.id}
                className="bg-white border border-neutral-200 rounded-2xl overflow-hidden shadow-sm"
              >
                <div className="p-6 border-b flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold">{product.name}</h3>
                    <p className="text-sm text-neutral-500">ID: {product.id}</p>
                  </div>
                  <div className="flex gap-4 items-center">
                    <div className="text-right">
                      <div className="text-2xl font-black text-neutral-950">{product.available}</div>
                      <div className="text-[10px] uppercase font-bold text-neutral-400 tracking-widest">Available</div>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center">
                       <Package size={20} className="text-neutral-400" />
                    </div>
                  </div>
                </div>

                <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="bg-neutral-50 p-4 rounded-xl">
                    <div className="text-sm font-semibold text-neutral-500 mb-1">Total Stock</div>
                    <div className="text-xl font-bold">{product.total}</div>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-xl">
                    <div className="text-sm font-semibold text-orange-600 mb-1">In Carts (Reserved)</div>
                    <div className="text-xl font-bold text-orange-700">{product.reserved}</div>
                  </div>
                  
                  <div className="col-span-2 flex flex-col justify-end gap-3">
                    <div className="flex gap-2">
                       <button 
                        onClick={() => handleReserve(product.id)}
                        disabled={product.available === 0}
                        className="flex-1 bg-blue-600 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 disabled:opacity-50"
                      >
                        <ShoppingCart size={18} /> Reserve
                      </button>
                      <button 
                        onClick={() => handleCancel(product.id)}
                        className="p-2 border rounded-lg hover:bg-neutral-50"
                      >
                        <Trash2 size={18} className="text-neutral-400" />
                      </button>
                    </div>
                    <button 
                      onClick={() => handleCheckout(product.id)}
                      className="w-full bg-green-600 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-green-700"
                    >
                      <CheckCircle size={18} /> Checkout
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 bg-neutral-100 w-full">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(product.available / product.total) * 100}%` }}
                    className="h-full bg-blue-500"
                  />
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(product.reserved / product.total) * 100}%` }}
                    className="h-full bg-orange-500 absolute top-0 left-0"
                    style={{ left: `${(product.available / product.total) * 100}%` }}
                  />
                </div>
              </motion.div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
