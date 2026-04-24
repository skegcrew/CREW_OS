import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  Calendar,
  ClipboardCheck,
  LayoutDashboard,
  MessageSquare,
  ShoppingCart,
  Wrench,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Trash2,
  X
} from 'lucide-react';
import Login from './components/Login';
import { useAuth } from './lib/auth';
import AdminDashboard from './components/AdminDashboard';
import OrdersTab from './components/OrdersTab';
import MaintenanceTab from './components/MaintenanceTab';
import PreshowTab from './components/PreshowTab';
import ScheduleTab from './components/ScheduleTab';
import MessagesTab from './components/MessagesTab';
import SettingsTab from './components/SettingsTab';
import { db } from './lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, where } from 'firebase/firestore';
import { fetchRootDriveFolder, fetchDriveSheet } from './lib/api';
import { MaintenanceJob, Order, parseMaintenanceJobs, parseOrders } from './lib/parsers';

type Tab = 'dashboard' | 'messages' | 'maintenance' | 'my_maintenance' | 'orders' | 'my_orders' | 'preshow' | 'settings' | 'schedule';

interface Announcement {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: any;
}

function DashboardMaintenance({ setActiveTab, userName }: { setActiveTab: (t: Tab) => void, userName: string }) {
  const [jobs, setJobs] = useState<MaintenanceJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const rootFiles = await fetchRootDriveFolder();
        const maintenanceFile = rootFiles.find(f => f.name.toLowerCase().includes('maintenance'));
        if (maintenanceFile) {
          const rows = await fetchDriveSheet(maintenanceFile.id);
          const parsedJobs = parseMaintenanceJobs(rows);
          const firstName = userName.split(' ')[0].toLowerCase();
          const myJobs = parsedJobs.filter(job => 
            (job.name && job.name.toLowerCase().includes(firstName)) || 
            (job.assignedTo && job.assignedTo.toLowerCase().includes(firstName))
          );
          setJobs(myJobs.reverse().slice(0, 3));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [userName]);

  return (
    <section className="col-span-1 lg:col-span-4 lg:row-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col shadow-xl">
      <div className="p-4 border-b border-zinc-800 bg-zinc-800/20 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-500">My Maintenance</h2>
          <span className="text-[10px] bg-zinc-700 px-2 py-0.5 rounded text-zinc-400">SHEET SYNCED</span>
        </div>
      </div>
      <div className="flex-1 p-4 overflow-y-auto flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-zinc-500 text-sm">Loading...</div>
        ) : (
          <div className="space-y-3 flex-1 flex flex-col">
            {jobs.length === 0 ? (
              <div className="text-zinc-500 text-sm flex-1 flex items-center justify-center -mt-2">No active jobs for me</div>
            ) : (
              jobs.map((job, idx) => (
                <div key={idx} className={`p-3 bg-zinc-800/40 rounded-xl border-l-4 ${job.status === 'URGENT' ? 'border-amber-500' : 'border-blue-500'}`}>
                   <div className={`text-xs font-bold mb-1 ${job.status === 'URGENT' ? 'text-amber-500' : 'text-blue-500'}`}>{job.status || 'REPORTED'}</div>
                   <div className="text-sm font-medium truncate" title={`${job.item} - ${job.name}`}>{job.item} - {job.name}</div>
                   <div className="text-[11px] text-zinc-500 mt-1 truncate" title={job.faultDescription}>{job.faultDescription}</div>
                </div>
              ))
            )}
            <button onClick={() => setActiveTab('my_maintenance')} className="w-full mt-auto pt-4 text-xs font-bold text-zinc-500 hover:text-amber-500 transition-colors uppercase tracking-widest text-center">VIEW ALL MY JOBS</button>
          </div>
        )}
      </div>
    </section>
  );
}

function DashboardOrders({ setActiveTab, userEmail }: { setActiveTab: (t: Tab) => void, userEmail: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const rootFiles = await fetchRootDriveFolder();
        const orderFile = rootFiles.find(f => f.name.toLowerCase().includes('order'));
        if (orderFile) {
          const rows = await fetchDriveSheet(orderFile.id);
          const parsedOrders = parseOrders(rows);
          const myOrders = parsedOrders.filter(o => o.emailAddress.toLowerCase() === userEmail.toLowerCase());
          setOrders(myOrders.reverse().slice(0, 3));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [userEmail]);

  return (
    <section className="col-span-1 lg:col-span-4 lg:row-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col shadow-xl">
      <div className="p-4 border-b border-zinc-800 bg-zinc-800/20 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-500">My Orders</h2>
          <span className="text-[10px] bg-zinc-700 px-2 py-0.5 rounded text-zinc-400">SHEET SYNCED</span>
        </div>
      </div>
      <div className="flex-1 p-4 overflow-y-auto flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-zinc-500 text-sm">Loading...</div>
        ) : (
          <div className="flex-1 flex flex-col">
            {orders.length === 0 ? (
              <div className="text-zinc-500 text-sm flex-1 flex items-center justify-center -mt-2">No active orders</div>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-zinc-500 border-b border-zinc-800">
                    <th className="text-left pb-2 font-normal">Item</th>
                    <th className="text-right pb-2 font-normal">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {orders.map((order, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 pr-2 truncate max-w-[150px]" title={order.item}>{order.item}</td>
                      <td className={`py-2.5 text-right font-bold tracking-wide ${order.status?.toLowerCase().includes('arrived') || order.status?.toLowerCase().includes('approved') ? 'text-green-500' : 'text-amber-500'}`}>{order.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <button onClick={() => setActiveTab('my_orders')} className="w-full mt-auto pt-4 text-xs font-bold text-zinc-500 hover:text-amber-500 transition-colors uppercase tracking-widest text-center">VIEW ALL MY ORDERS</button>
          </div>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isApiConfigured, setIsApiConfigured] = useState<boolean>(true);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isPostingAnnouncement, setIsPostingAnnouncement] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState('');
  const [toast, setToast] = useState<{title: string, message: string, id: number} | null>(null);
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false);
  const activeTabRef = useRef<Tab>('dashboard');

  useEffect(() => {
    activeTabRef.current = activeTab;
    if (activeTab === 'messages') {
      setHasUnreadMessages(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetch('/api/health')

      .then(res => res.json())
      .then(data => setIsApiConfigured(data.configured))
      .catch(() => setIsApiConfigured(false));
  }, []);

  useEffect(() => {
    if (!user || user.role === 'admin') return;

    let isInitialGlobal = true;
    let isInitialConvos = true;
    let notifyMessagesConfig = true; // Changed to independent object-like read

    // Fetch user settings
    const unsubSettings = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        notifyMessagesConfig = docSnap.data().notifyMessages ?? true;
      }
    });

    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubGlobal = onSnapshot(doc(db, 'conversations', 'tech_team_global'), (docSnap) => {
      if (isInitialGlobal) {
        isInitialGlobal = false;
        return;
      }
      
      if (notifyMessagesConfig && docSnap.exists()) {
         const data = docSnap.data();
         const isFromMe = data.lastMessageSenderId 
            ? data.lastMessageSenderId === user.uid 
            : (data.lastMessage && data.lastMessage.startsWith(user.name.split(' ')[0]));
            
         if (data.lastMessage && !isFromMe) {
            if (activeTabRef.current !== 'messages') {
              setHasUnreadMessages(true);
            }
            setToast({
              title: 'Tech Team',
              message: data.lastMessage,
              id: Date.now()
            });
         }
      }
    });

    const unsubConvos = onSnapshot(q, (snapshot) => {
      if (isInitialConvos) {
        isInitialConvos = false;
        return;
      }
      
      if (!notifyMessagesConfig) return;

      snapshot.docChanges().forEach(change => {
        if (change.type === 'modified' || change.type === 'added') {
          const data = change.doc.data();
          
          const isFromMe = data.lastMessageSenderId 
            ? data.lastMessageSenderId === user.uid 
            : (data.lastMessage && data.lastMessage.startsWith(user.name.split(' ')[0]));
            
          if (data.lastMessage && !isFromMe) {
            const title = data.type === 'group' ? (data.name || 'Group Chat') : (
               data.participants
                 .filter((p: string) => p !== user.uid)
                 .map((p: string) => data.participantDetails[p]?.name)
                 .join(', ') || 'New Message'
            );

            if (activeTabRef.current !== 'messages') {
              setHasUnreadMessages(true);
            }

            setToast({
              title: title,
              message: data.lastMessage,
              id: Date.now()
            });
          }
        }
      });
    });

    const qAnn = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
    const unsubscribeAnn = onSnapshot(qAnn, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement)));
    });

    return () => {
      unsubSettings();
      unsubConvos();
      unsubGlobal();
      unsubscribeAnn();
    };
  }, [user]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (!user) {
    return <Login />;
  }

  if (user.role === 'admin') {
    return <AdminDashboard />;
  }

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncement.trim() || user.role !== 'leader') return;
    try {
      await addDoc(collection(db, 'announcements'), {
        authorId: user.uid,
        authorName: user.name,
        text: newAnnouncement,
        createdAt: serverTimestamp()
      });
      setNewAnnouncement('');
      setIsPostingAnnouncement(false);
    } catch (err) {
       console.error("Failed to post:", err);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (user.role !== 'leader') return;
    if (!confirm("Delete announcement?")) return;
    try {
      await deleteDoc(doc(db, 'announcements', id));
    } catch(err) {
      console.error(err);
    }
  };

  const renderContent = () => {
    if (activeTab === 'dashboard') {
      return (
        <>
            {/* Announcements Feed */}
            <section className="col-span-1 lg:col-span-8 lg:row-span-5 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col">
              <div className="p-4 border-b border-zinc-800 flex justify-between items-center shrink-0">
                <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-500">Team Announcements</h2>
                {user.role === 'leader' && (
                  <button 
                    onClick={() => setIsPostingAnnouncement(!isPostingAnnouncement)}
                    className={`text-xs font-bold transition-colors ${isPostingAnnouncement ? 'text-zinc-500' : 'text-amber-500 hover:underline'}`}
                  >
                    {isPostingAnnouncement ? 'Cancel' : 'Post Message +'}
                  </button>
                )}
              </div>
              
              {isPostingAnnouncement && (
                <form onSubmit={handlePostAnnouncement} className="p-4 border-b border-zinc-800 bg-zinc-800/20 shadow-inner">
                  <textarea 
                    value={newAnnouncement}
                    onChange={e => setNewAnnouncement(e.target.value)}
                    placeholder="Type an announcement to the crew..."
                    className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-lg text-sm text-white resize-none h-24 focus:outline-none focus:border-amber-500"
                    autoFocus
                  />
                  <div className="flex justify-end mt-2">
                    <button type="submit" disabled={!newAnnouncement.trim()} className="bg-amber-500 text-black text-xs font-bold px-4 py-2 rounded disabled:opacity-50 hover:bg-amber-400">Post</button>
                  </div>
                </form>
              )}

              <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                {announcements.length === 0 ? (
                  <div className="text-center text-zinc-500 text-sm py-8 font-medium">No announcements yet.</div>
                ) : announcements.map(ann => {
                  const initials = ann.authorName.split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase();
                  return (
                  <div key={ann.id} className="flex gap-4 group">
                    <div className="w-10 h-10 rounded-full bg-zinc-800 flex-shrink-0 border border-zinc-700 flex items-center justify-center text-xs font-bold text-amber-500">{initials}</div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-zinc-200">{ann.authorName}</span>
                          {ann.createdAt && <span className="text-[10px] text-zinc-600">{new Date(ann.createdAt.toDate()).toLocaleDateString()} {new Date(ann.createdAt.toDate()).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span>}
                        </div>
                        {user.role === 'leader' && (
                          <button onClick={() => handleDeleteAnnouncement(ann.id)} className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-500 transition-all p-1">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-zinc-400 whitespace-pre-wrap">{ann.text}</p>
                    </div>
                  </div>
                )})}
              </div>
            </section>

            <DashboardMaintenance setActiveTab={setActiveTab} userName={user.name} />
            <DashboardOrders setActiveTab={setActiveTab} userEmail={user.email} />

            {/* Today's Schedule */}
            <section className="col-span-1 lg:col-span-12 lg:row-span-1 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col lg:flex-row items-start lg:items-center px-4 md:px-6 py-4 gap-4 md:gap-6 mt-auto">
              <div className="flex items-center gap-4 lg:border-r border-zinc-800 lg:pr-6 shrink-0 w-full lg:w-auto overflow-hidden">
                <span className="text-xs font-bold text-zinc-500 uppercase flex-shrink-0">Current Schedule</span>
                <span className="text-sm font-mono text-zinc-300">14:20 LOCAL</span>
              </div>
              <div className="flex-1 flex flex-col md:flex-row items-start md:items-center justify-between w-full space-y-4 md:space-y-0">
                <div className="flex-1 flex gap-4 md:gap-8 items-center overflow-x-auto w-full pb-2 md:pb-0">
                   <div className="flex flex-col flex-shrink-0">
                     <span className="text-[10px] text-amber-500 uppercase font-bold">NOW</span>
                     <span className="text-sm whitespace-nowrap">Sound Level Check - Act 1</span>
                   </div>
                   <div className="w-px h-8 bg-zinc-800 flex-shrink-0"></div>
                   <div className="flex flex-col flex-shrink-0">
                     <span className="text-[10px] text-zinc-500 uppercase font-bold">NEXT (15:00)</span>
                     <span className="text-sm whitespace-nowrap">Dinner Break (Full Crew)</span>
                   </div>
                </div>
              </div>
            </section>
        </>
      );
    }
    
    if (activeTab === 'schedule') return <ScheduleTab />;
    if (activeTab === 'messages') return <MessagesTab />;
    if (activeTab === 'orders') return <OrdersTab />;
    if (activeTab === 'my_orders') return <OrdersTab filterByUserEmail={user.email} />;
    if (activeTab === 'maintenance') return <MaintenanceTab />;
    if (activeTab === 'my_maintenance') return <MaintenanceTab filterByFirstName={user.name.split(' ')[0]} />;
    if (activeTab === 'preshow') return <PreshowTab />;
    if (activeTab === 'settings') return <SettingsTab />;
    
    return (
      <div className="col-span-12 row-span-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center p-8 text-center text-zinc-500 h-full">
         Data integration for {activeTab} in progress...
      </div>
    );
  };

  const navItems = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'messages' as Tab, label: 'Messages', icon: MessageSquare },
    { id: 'maintenance' as Tab, label: 'Maintenance Log', icon: Wrench },
    { id: 'orders' as Tab, label: 'Ordering', icon: ShoppingCart },
    { id: 'preshow' as Tab, label: 'Pre-show Checks', icon: ClipboardCheck },
    { id: 'schedule' as Tab, label: 'Schedules', icon: Calendar },
  ];

  const getInitials = (name: string) => {
    const parts = name.split(' ').filter(p => p.length > 0);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  };

  return (
    <div className="bg-zinc-950 text-zinc-100 font-sans w-full h-screen overflow-hidden flex flex-col">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b border-zinc-800 bg-zinc-900/50 flex flex-shrink-0 items-center justify-between px-4 md:px-6 z-20 relative">
        <div className="flex items-center gap-4 shrink-0">
          <div className="bg-amber-500 text-black font-black p-1 px-2.5 rounded text-sm tracking-tighter uppercase cursor-pointer" onClick={() => setActiveTab('dashboard')}>CREW_OS</div>
        </div>
        
        {/* Centered Nav Items */}
        <div className="flex items-center gap-1 md:gap-2 flex-1 justify-center px-4 overflow-x-auto no-scrollbar">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button 
                key={item.id}
                onClick={() => setActiveTab(item.id)} 
                className={`
                  group flex items-center justify-center transition-all rounded-xl relative p-2 md:p-3 shrink-0
                  ${isActive ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-sm' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 border border-transparent'}
                `}
                title={item.label}
              >
                <Icon className={`h-5 w-5 md:h-[22px] md:w-[22px] shrink-0 ${isActive ? 'text-amber-500' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
                {item.id === 'messages' && hasUnreadMessages && (
                  <span className="absolute top-1 right-1 md:top-1.5 md:right-1.5 h-2 w-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>
                )}
                <div className="absolute top-[110%] left-1/2 -translate-x-1/2 px-2 py-1 bg-zinc-800 text-zinc-100 text-[10px] uppercase font-bold tracking-widest rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 hidden md:block border border-zinc-700 shadow-xl">
                  {item.label}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 md:gap-6 shrink-0">
          <div className="flex items-center gap-2 md:gap-4">
            <button className="relative p-1 hover:bg-zinc-800 rounded-lg transition-colors hidden sm:block">
              <Bell className="h-5 w-5 text-zinc-400" />
            </button>
            <button 
              onClick={logout} 
              className="group flex items-center justify-center transition-colors rounded-xl text-zinc-500 hover:text-red-500 hover:bg-red-500/10 p-2 hidden sm:flex"
              title="Log Out"
            >
              <LogOut className="h-5 w-5 shrink-0" />
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-3 border-l border-zinc-700 pl-4 py-1 px-2 rounded-xl transition-all ${activeTab === 'settings' ? 'bg-amber-500/10' : 'hover:bg-zinc-800'}`}
            >
              <div className="text-right hidden lg:block">
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-[10px] text-zinc-500 uppercase tracking-tighter">{user.email}</div>
              </div>
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg bg-zinc-700 flex items-center justify-center border border-zinc-600 font-bold text-sm shrink-0">
                {getInitials(user.name)}
              </div>
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Main Content Area */}
        <main className="flex-1 min-w-0 p-4 md:p-6 overflow-hidden bg-zinc-950 flex flex-col">
          <div className={`
            ${activeTab === 'dashboard' ? 'grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-6 min-h-[850px] overflow-y-auto pr-2 custom-scrollbar' : 'flex flex-col overflow-hidden'} 
            gap-4 md:gap-6 h-full max-w-screen-2xl w-full mx-auto transition-all duration-300 flex-1 min-h-0
          `}>
            {renderContent()}
          </div>
        </main>
        
        {/* Notification Toast */}
        <AnimatePresence>
          {toast && (
             <motion.div
               initial={{ opacity: 0, y: 50, x: 50 }}
               animate={{ opacity: 1, y: 0, x: 0 }}
               exit={{ opacity: 0, y: 20, x: 50 }}
               className="absolute bottom-6 right-6 z-50 bg-zinc-800 border border-zinc-700 shadow-2xl rounded-xl p-4 w-[320px] max-w-full flex gap-4 cursor-pointer"
               onClick={() => {
                 setActiveTab('messages');
                 setToast(null);
               }}
             >
               <div className="bg-amber-500/20 text-amber-500 rounded-full h-10 w-10 shrink-0 flex items-center justify-center">
                 <MessageSquare className="h-5 w-5" />
               </div>
               <div className="flex-1 min-w-0 flex flex-col justify-center">
                 <h4 className="text-sm font-bold text-zinc-100 truncate">{toast.title}</h4>
                 <p className="text-xs text-zinc-400 truncate w-full">{toast.message}</p>
               </div>
               <button 
                  onClick={(e) => { e.stopPropagation(); setToast(null); }}
                  className="text-zinc-500 hover:text-zinc-300 h-fit"
                >
                 <X className="h-4 w-4" />
               </button>
             </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
