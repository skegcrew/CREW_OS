import React, { useEffect, useState } from 'react';
import { fetchRootDriveFolder, fetchDriveSheet, appendToDriveSheet } from '../lib/api';
import { Order, parseOrders } from '../lib/parsers';
import { ChevronDown, ChevronUp, ExternalLink, Plus, X } from 'lucide-react';
import { useAuth } from '../lib/auth';

export default function OrdersTab({ filterByUserEmail }: { filterByUserEmail?: string }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  
  // Expanded row state
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '', item: '', quantity: '1', reason: '',
    orderCode: '', supplier: '', emailAddress: '', status: 'Pending'
  });

  useEffect(() => {
    async function loadData() {
      try {
        const rootFiles = await fetchRootDriveFolder();
        const orderFile = rootFiles.find(f => f.name.toLowerCase().includes('order'));
        
        if (!orderFile) {
           setError("Could not find a spreadsheet with 'Order' in the name in your root Drive folder.");
           setLoading(false);
           return;
        }

        setSheetId(orderFile.id);
        const rows = await fetchDriveSheet(orderFile.id);
        let parsed = parseOrders(rows);
        if (filterByUserEmail) {
           parsed = parsed.filter(o => o.emailAddress.toLowerCase() === filterByUserEmail.toLowerCase());
        }
        setOrders(parsed);
        setLoading(false);
      } catch (err: any) {
        setError(err.message);
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetId) return;
    setSubmitting(true);
    
    // Auto timestamp
    const now = new Date();
    const timestamp = now.toLocaleString('en-GB');

    // Mapped exactly to parsers.ts column orders
    // timestamp, name, item, quantity, reason, orderCode, supplier, emailAddress, status
    const newRow = [
      timestamp, formData.name, formData.item, formData.quantity,
      formData.reason, formData.orderCode, formData.supplier,
      formData.emailAddress, formData.status
    ];

    try {
      await appendToDriveSheet(sheetId, [newRow]);

      // Refetch
      const rows = await fetchDriveSheet(sheetId);
      let parsed = parseOrders(rows);
      if (filterByUserEmail) {
         parsed = parsed.filter(o => o.emailAddress.toLowerCase() === filterByUserEmail.toLowerCase());
      }
      setOrders(parsed);
      setShowModal(false);
      // Reset
      setFormData({
        name: '', item: '', quantity: '1', reason: '',
        orderCode: '', supplier: '', emailAddress: '', status: 'Pending'
      });
    } catch (err: any) {
      alert("Failed to submit request: " + err.message);
    }
    setSubmitting(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="col-span-12 lg:row-span-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col h-full">
      <div className="p-6 border-b border-zinc-800 flex justify-between items-center shrink-0">
        <h2 className="text-lg font-bold tracking-tight">{filterByUserEmail ? 'My Orders' : 'Active Orders'}</h2>
        <button 
          onClick={() => setShowModal(true)}
          disabled={!sheetId}
          className="bg-amber-500 text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-amber-400 transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          New Request <Plus size={16} />
        </button>
      </div>
      <div className="flex-1 overflow-auto p-0 flex flex-col">
        {loading ? (
          <div className="p-8 text-center text-zinc-500 flex-1 flex items-center justify-center">Locating Order Requests sheet...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-500 bg-red-500/10 m-4 rounded flex-1 flex items-center justify-center">{error}</div>
        ) : (
          <table className="w-full text-sm text-left border-collapse table-fixed">
            <thead className="bg-zinc-800/80 text-zinc-400 sticky top-0 z-10 backdrop-blur-md">
              <tr>
                <th className="py-2.5 px-3 font-medium w-24">Date</th>
                <th className="py-2.5 px-3 font-medium">Item</th>
                <th className="py-2.5 px-3 font-medium hidden sm:table-cell w-32">Requested By</th>
                <th className="py-2.5 px-3 font-medium hidden md:table-cell w-32 xl:w-48">Supplier</th>
                <th className="py-2.5 px-3 font-medium text-right w-28">Status</th>
                <th className="py-2.5 px-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {orders.slice().reverse().map((order, i) => {
                const isExpanded = expandedIdx === i;
                const statusStr = (order.status || 'Pending').toLowerCase();
                
                let statusBadge = 'bg-zinc-800 text-zinc-400 border-zinc-700';
                let accentColor = 'border-transparent';

                if (statusStr.includes('arrived') || statusStr.includes('received')) {
                  statusBadge = 'bg-green-500/10 text-green-500 border-green-500/20';
                  accentColor = 'border-green-500';
                } else if (statusStr.includes('denied') || statusStr.includes('rejected')) {
                  statusBadge = 'bg-red-500/10 text-red-500 border-red-500/20';
                  accentColor = 'border-red-500';
                } else if (statusStr.includes('approved')) {
                  statusBadge = 'bg-blue-500/10 text-blue-500 border-blue-500/20';
                  accentColor = 'border-blue-500';
                } else if (statusStr.includes('pending') || statusStr.includes('requested')) {
                  statusBadge = 'bg-amber-500/10 text-amber-500 border-amber-500/20';
                  accentColor = 'border-amber-500';
                }

                // If it's a URL, format it simply for the tight view
                const isLink = order.item.startsWith('http');
                const displayItem = isLink ? "Link to Item" : order.item;

                return (
                  <React.Fragment key={i}>
                    <tr 
                      onClick={() => setExpandedIdx(isExpanded ? null : i)}
                      className={`cursor-pointer hover:bg-zinc-800/40 transition-colors group ${isExpanded ? 'bg-zinc-800/20' : ''}`}
                    >
                      <td className={`py-2.5 px-3 text-zinc-500 whitespace-nowrap border-l-2 text-xs xl:text-sm ${isExpanded ? accentColor : 'border-transparent group-hover:border-zinc-500'}`}>
                        {order.timestamp.split(' ')[0]}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-zinc-200 truncate">
                          {isLink ? (
                            <span className="text-amber-500 inline-flex items-center gap-1 group-hover:underline">
                              {displayItem} <ExternalLink size={12} />
                            </span>
                          ) : (
                            displayItem
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5 truncate">
                          Qty: {order.quantity} {order.orderCode && `• Code: ${order.orderCode}`}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-zinc-300 hidden sm:table-cell truncate text-xs xl:text-sm">
                        {order.name.split(' ')[0]} {/* Show first name mostly to save space */}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-400 hidden md:table-cell truncate text-xs xl:text-sm">
                        {order.supplier}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span className={`inline-flex items-center px-1.5 py-0.5 border rounded text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${statusBadge}`}>
                          {order.status || 'Pending'}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-zinc-500 text-right">
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </td>
                    </tr>

                    {/* Expandable Area */}
                    {isExpanded && (
                      <tr className={`${isExpanded ? '' : 'hidden'}`}>
                        <td colSpan={6} className={`p-0 border-l-2 ${accentColor} bg-zinc-950/30`}>
                          <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-y border-zinc-800/50">
                            
                            {/* Detailed Item Info */}
                            <div>
                              <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Item Details</h4>
                              <div className="text-sm font-medium text-zinc-200 break-words mb-3">
                                {isLink ? (
                                  <a href={order.item} target="_blank" rel="noreferrer" className="text-amber-500 hover:border-b hover:border-amber-500 transition-colors inline-block break-all">
                                    {order.item}
                                  </a>
                                ) : (
                                  order.item
                                )}
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4 text-sm mt-4 p-3 bg-zinc-900/50 rounded-lg border border-zinc-800/50">
                                <div>
                                  <span className="block text-xs text-zinc-500 mb-0.5">Quantity</span>
                                  <span className="text-zinc-300 font-medium">{order.quantity || '-'}</span>
                                </div>
                                <div>
                                  <span className="block text-xs text-zinc-500 mb-0.5">Order Code</span>
                                  <span className="text-zinc-300 font-mono">{order.orderCode || '-'}</span>
                                </div>
                                <div className="col-span-2">
                                  <span className="block text-xs text-zinc-500 mb-0.5">Supplier</span>
                                  <span className="text-zinc-300">{order.supplier || '-'}</span>
                                </div>
                              </div>
                            </div>

                            {/* Detailed Request Info */}
                            <div>
                              <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Request Info</h4>
                              <div className="p-3 bg-zinc-900/50 rounded-lg border border-zinc-800/50 text-sm">
                                <div className="mb-3">
                                  <span className="block text-xs text-zinc-500 mb-0.5">Requested By</span>
                                  <span className="text-zinc-200 font-medium">{order.name || '-'}</span>
                                  {order.emailAddress && (
                                    <span className="block text-xs text-zinc-400 mt-0.5">{order.emailAddress}</span>
                                  )}
                                </div>
                                <div className="mb-3">
                                  <span className="block text-xs text-zinc-500 mb-0.5">Timestamp</span>
                                  <span className="text-zinc-300">{order.timestamp || '-'}</span>
                                </div>
                                {order.reason && (
                                  <div className="pt-3 border-t border-zinc-800/50">
                                    <span className="block text-xs text-zinc-500 mb-1">Reason / Notes</span>
                                    <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">{order.reason}</p>
                                  </div>
                                )}
                              </div>
                            </div>

                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* New Request Modal */}
      {showModal && (
        <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm rounded-2xl">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-950 shrink-0">
              <h3 className="text-xl font-bold">New Order Request</h3>
              <button onClick={() => setShowModal(false)} className="text-zinc-500 hover:text-white transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="overflow-y-auto p-6 flex-1">
              <form id="orderForm" onSubmit={handleSubmit} className="space-y-4">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Requested By *</label>
                    <input required name="name" value={formData.name} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="e.g. John Doe" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Email Address</label>
                    <input type="email" name="emailAddress" value={formData.emailAddress} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="Notifying updates" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Item / Link *</label>
                  <input required name="item" value={formData.item} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="Product name or URL link" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Quantity *</label>
                    <input required type="number" name="quantity" min="1" value={formData.quantity} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Order Code / SKU</label>
                    <input name="orderCode" value={formData.orderCode} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 font-mono" placeholder="Optional" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Supplier</label>
                    <input name="supplier" value={formData.supplier} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="e.g. Amazon, Thomann" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Reason for Request *</label>
                  <textarea required name="reason" value={formData.reason} onChange={handleInputChange} rows={3} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 resize-none" placeholder="Why do we need this item?" />
                </div>

              </form>
            </div>
            
            <div className="p-6 border-t border-zinc-800 flex justify-end gap-3 bg-zinc-950 shrink-0">
              <button 
                type="button" 
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg font-bold text-sm text-white hover:bg-zinc-800 transition-colors"
                disabled={submitting}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                form="orderForm"
                disabled={submitting}
                className="bg-amber-500 text-black px-6 py-2 rounded-lg font-bold text-sm hover:bg-amber-400 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
