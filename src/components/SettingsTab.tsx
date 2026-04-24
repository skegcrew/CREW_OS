import { useState, useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { db } from '../lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Bell, Save, CheckCircle2, Loader2, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function SettingsTab() {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const [settings, setSettings] = useState({
    notifyMessages: true,
    notifyJobAssigned: true,
    notifyOrderStatus: true,
  });

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
        // Fetch User Settings
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setSettings({
            notifyMessages: data.notifyMessages ?? true,
            notifyJobAssigned: data.notifyJobAssigned ?? true,
            notifyOrderStatus: data.notifyOrderStatus ?? true,
          });
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'users', user.uid), {
        ...settings,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-zinc-950">
      <div className="max-w-2xl mx-auto space-y-8">
        
        {/* Settings & Profile */}
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">User Profile</h1>
          <p className="text-zinc-500">Manage your backstage account and notification preferences.</p>
        </header>

        {/* User Info Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex items-center gap-6 shadow-xl">
          <div className="w-20 h-20 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-3xl font-bold text-amber-500">
            {user?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{user?.name}</h2>
            <p className="text-zinc-400">{user?.email}</p>
            <div className={`inline-flex mt-2 items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${user?.role === 'leader' || user?.role === 'admin' ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'}`}>
              {user?.role === 'leader' ? 'LEADER' : user?.role === 'admin' ? 'ADMIN' : 'CREW MEMBER'}
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-6 border-b border-zinc-800 flex items-center gap-3">
            <Bell className="h-5 w-5 text-amber-500" />
            <h3 className="font-bold text-white uppercase tracking-wider text-sm">Notification Preferences</h3>
          </div>
          
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between group">
              <div>
                <label htmlFor="notifyMessages" className="text-sm font-semibold text-zinc-200 cursor-pointer">Receive Messages</label>
                <p className="text-xs text-zinc-500 mt-1">Get notified when a team member starts a chat with you.</p>
              </div>
              <input 
                id="notifyMessages"
                type="checkbox" 
                checked={settings.notifyMessages}
                onChange={(e) => setSettings({...settings, notifyMessages: e.target.checked})}
                className="w-5 h-5 rounded border-zinc-700 bg-zinc-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-900"
              />
            </div>

            <div className="flex items-center justify-between group">
              <div>
                <label htmlFor="notifyJobAssigned" className="text-sm font-semibold text-zinc-200 cursor-pointer">New Job Assignments</label>
                <p className="text-xs text-zinc-500 mt-1">Receive alerts when you are assigned to a maintenance task or job.</p>
              </div>
              <input 
                id="notifyJobAssigned"
                type="checkbox" 
                checked={settings.notifyJobAssigned}
                onChange={(e) => setSettings({...settings, notifyJobAssigned: e.target.checked})}
                className="w-5 h-5 rounded border-zinc-700 bg-zinc-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-900"
              />
            </div>

            <div className="flex items-center justify-between group">
              <div>
                <label htmlFor="notifyOrderStatus" className="text-sm font-semibold text-zinc-200 cursor-pointer">Order Status Changes</label>
                <p className="text-xs text-zinc-500 mt-1">Notifications when your equipment or supply orders are updated.</p>
              </div>
              <input 
                id="notifyOrderStatus"
                type="checkbox" 
                checked={settings.notifyOrderStatus}
                onChange={(e) => setSettings({...settings, notifyOrderStatus: e.target.checked})}
                className="w-5 h-5 rounded border-zinc-700 bg-zinc-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-900"
              />
            </div>
          </div>

          <div className="p-6 bg-zinc-800/20 border-t border-zinc-800 flex items-center justify-between">
            <AnimatePresence>
              {showSuccess && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="flex items-center gap-2 text-green-500 text-sm font-medium"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Preferences Saved
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex-1"></div>
            <button 
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-700 text-zinc-950 font-bold rounded-xl transition-all shadow-lg active:scale-95"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </button>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="bg-zinc-900 border border-red-500/20 rounded-2xl overflow-hidden shadow-xl mt-8">
          <div className="p-6 border-b border-red-500/10 flex items-center gap-3">
            <LogOut className="h-5 w-5 text-red-500" />
            <h3 className="font-bold text-red-500 uppercase tracking-wider text-sm">Account Actions</h3>
          </div>
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-semibold text-zinc-200">Log Out of CREW_OS</h4>
              <p className="text-xs text-zinc-500 mt-1">End your current session on this device.</p>
            </div>
            <button
              onClick={logout}
              className="flex items-center justify-center gap-2 px-6 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 font-bold rounded-xl transition-all border border-red-500/20"
            >
              <LogOut className="h-4 w-4" />
              Log Out
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
