import React, { useState } from 'react';
import { useAuth } from '../lib/auth';

export default function Login() {
  const { login, loginAdmin } = useAuth();
  const [loggingIn, setLoggingIn] = useState(false);
  const [showPinDialog, setShowPinDialog] = useState(false);
  const [pin, setPin] = useState('');

  const handleLogin = async () => {
    setLoggingIn(true);
    await login();
    setLoggingIn(false);
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === '1807') {
      setLoggingIn(true);
      const success = await loginAdmin();
      if (!success) {
        setLoggingIn(false);
      }
    } else {
      alert("Invalid PIN");
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 relative">
      <div className="bg-zinc-900 border border-zinc-800 p-10 rounded-2xl w-full max-w-md shadow-2xl flex flex-col items-center">
        <div className="flex justify-center mb-16">
          <div className="bg-amber-500 text-black font-black p-5 px-10 rounded-2xl text-6xl md:text-7xl tracking-tighter transform -rotate-2 shadow-2xl">
            CREW_OS
          </div>
        </div>

        {showPinDialog ? (
          <form onSubmit={handleAdminSubmit} className="flex flex-col items-center gap-4 w-full">
            <input 
              type="password" 
              maxLength={4}
              value={pin}
              onChange={e => setPin(e.target.value)}
              placeholder="PIN"
              className="text-center text-2xl tracking-[0.5em] p-2 bg-zinc-950 border border-zinc-800 rounded-md w-full focus:outline-none focus:border-amber-500 text-amber-500"
              autoFocus
            />
            <div className="flex gap-2 w-full">
              <button 
                type="button"
                onClick={() => setShowPinDialog(false)}
                className="flex-1 px-3 py-2 bg-zinc-800 text-zinc-400 font-bold rounded-md hover:bg-zinc-700 transition-colors uppercase text-xs tracking-wider"
              >
                Cancel
              </button>
              <button 
                type="submit"
                disabled={loggingIn || pin.length < 4}
                className="flex-1 px-3 py-2 bg-amber-500 text-black font-bold rounded-md hover:bg-amber-400 disabled:opacity-50 transition-colors uppercase text-xs tracking-wider"
              >
                Enter
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={handleLogin}
            disabled={loggingIn}
            className="w-full py-3 bg-black text-white border border-zinc-700 font-bold rounded-md hover:bg-zinc-800 transition-colors flex items-center justify-center gap-1.5 text-xs shadow-sm uppercase tracking-wider"
          >
            {loggingIn ? 'Authenticating...' : 'Sign In With Google'}
          </button>
        )}
      </div>

      {!showPinDialog && (
         <button 
           onClick={() => setShowPinDialog(true)}
           className="absolute bottom-4 right-4 text-[10px] text-zinc-700 hover:text-zinc-500 uppercase tracking-widest font-bold"
         >
           Admin
         </button>
      )}
    </div>
  );
}
