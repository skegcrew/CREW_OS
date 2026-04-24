import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../lib/auth';
import { Users, Trash2, ArrowLeft, Shield, Loader2, RefreshCw } from 'lucide-react';

interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: 'member' | 'leader';
}

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const q = query(collection(db, 'users'));
      const snapshot = await getDocs(q);
      const fetchedUsers = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
      setUsers(fetchedUsers);
    } catch (e: any) {
      console.error("Failed to fetch users", e);
      setError(e.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (uid: string) => {
    if (!confirm("Are you sure you want to delete this user's profile data? They will still be able to log in but their data and roles will be reset.")) return;
    try {
      await deleteDoc(doc(db, 'users', uid));
      setUsers(users.filter(u => u.uid !== uid));
    } catch (e) {
       console.error("Failed to delete user", e);
       alert("Failed to delete user");
    }
  };

  const toggleRole = async (user: UserProfile) => {
    const newRole = user.role === 'leader' ? 'member' : 'leader';
    try {
      await updateDoc(doc(db, 'users', user.uid), { role: newRole });
      setUsers(users.map(u => u.uid === user.uid ? { ...u, role: newRole } : u));
    } catch (e) {
       console.error("Failed to update role", e);
       alert("Failed to update user role");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 font-sans text-white p-4 md:p-8 flex flex-col">
      <div className="max-w-4xl mx-auto w-full">
        <header className="flex items-center justify-between mb-8 pb-4 border-b border-zinc-800">
           <div className="flex items-center gap-4">
             <div className="bg-amber-500 text-black p-2 rounded-lg">
                <Shield className="h-6 w-6" />
             </div>
             <div>
               <h1 className="text-2xl font-bold tracking-tight">System Admin</h1>
               <p className="text-zinc-500 text-sm">Manage crew accounts and permissions</p>
             </div>
           </div>
           
           <button onClick={logout} className="flex flex-col items-center justify-center p-2 rounded-lg hover:bg-zinc-900 text-zinc-500 hover:text-red-500 transition-colors">
              <ArrowLeft className="h-5 w-5 mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Exit</span>
           </button>
        </header>

        <main>
           <div className="flex justify-between items-center mb-4">
             <h2 className="text-lg font-bold">Crew Directory</h2>
             <button onClick={fetchUsers} disabled={loading} className="flex items-center gap-2 text-sm text-amber-500 hover:text-amber-400">
               <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
               Refresh
             </button>
           </div>
           
           <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-zinc-800/50">
                   <tr className="text-xs uppercase tracking-wider text-zinc-500">
                      <th className="p-4 font-medium">Name</th>
                      <th className="p-4 font-medium hidden md:table-cell">Email</th>
                      <th className="p-4 font-medium text-center">Status</th>
                      <th className="p-4 font-medium text-right">Actions</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {error ? (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-red-500 font-medium">
                        Error: {error}
                      </td>
                    </tr>
                  ) : loading && users.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-zinc-500">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 opacity-50" />
                        Fetching crew members...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-zinc-500">
                        No users found in database.
                      </td>
                    </tr>
                  ) : users.map(u => (
                     <tr key={u.uid} className="group hover:bg-zinc-800/20 transition-colors">
                        <td className="p-4">
                          <div className="font-bold text-sm text-zinc-200">{u.name}</div>
                          <div className="text-xs text-zinc-500 md:hidden">{u.email}</div>
                        </td>
                        <td className="p-4 hidden md:table-cell text-sm text-zinc-400">
                          {u.email}
                        </td>
                        <td className="p-4 text-center">
                          <button 
                            onClick={() => toggleRole(u)}
                            className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border transition-colors ${u.role === 'leader' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20' : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-300'}`}
                           >
                            {u.role === 'leader' ? 'Leader' : 'Member'}
                          </button>
                        </td>
                        <td className="p-4 text-right">
                          <button 
                            onClick={() => handleDelete(u.uid)}
                            className="p-2 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Delete User"
                          >
                           <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                     </tr>
                  ))}
                </tbody>
              </table>
           </div>
        </main>
      </div>
    </div>
  );
}
