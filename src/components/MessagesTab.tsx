import React, { useEffect, useState, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, setDoc, doc, getDocs, where, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/auth';
import { Search, Send, User, Users, ChevronLeft, MessageSquare, Plus, CheckCircle2, Trash2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  createdAt: any;
}

interface Conversation {
  id: string;
  type: 'direct' | 'group';
  name?: string;
  participants: string[];
  participantDetails: Record<string, {name: string, email: string}>;
  updatedAt: any;
  lastMessage?: string;
}

interface UserProfile {
  uid: string;
  name: string;
  email: string;
}

export default function MessagesTab() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [techTeamConvo, setTechTeamConvo] = useState<Conversation | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    
    // Load normal conversations
    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const convos = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Conversation[];
      setConversations(convos);
    });
    
    // Load Tech Team conversation naturally
    const unsubGlobal = onSnapshot(doc(db, 'conversations', 'tech_team_global'), (docSnap) => {
      if (docSnap.exists()) {
        setTechTeamConvo({id: docSnap.id, ...docSnap.data()} as Conversation);
      } else {
        setDoc(doc(db, 'conversations', 'tech_team_global'), {
          type: 'group',
          name: 'Tech Team',
          participants: [],
          participantDetails: {},
          updatedAt: serverTimestamp()
        }, {merge: true}).catch(e => console.log(e));
      }
    });

    // Load all users
    const usersQ = query(collection(db, 'users'));
    getDocs(usersQ).then((snapshot) => {
       const fetchedUsers = snapshot.docs.map(doc => doc.data() as UserProfile)
                     .filter(u => u.uid !== user.uid);
       setAllUsers(fetchedUsers);
    });

    return () => { unsubscribe(); unsubGlobal(); };
  }, [user]);

  useEffect(() => {
    if (!activeConversationId) return;

    const q = query(
      collection(db, `conversations/${activeConversationId}/messages`),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(msgs);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    return () => unsubscribe();
  }, [activeConversationId]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const lowerQuery = searchQuery.toLowerCase();
    const results = allUsers.filter(u => 
      u.name.toLowerCase().includes(lowerQuery) || 
      u.email.toLowerCase().includes(lowerQuery)
    );
    setSearchResults(results);
  }, [searchQuery, allUsers]);

  // Combined List: tech team always at top or sorted
  const allConversations = techTeamConvo 
    ? [techTeamConvo, ...conversations.filter(c => c.id !== 'tech_team_global')]
    : conversations;

  const handleStartDirectMessage = async (targetUser: UserProfile) => {
    if (!user) return;
    
    // Check if DM exists
    const existing = conversations.find(c => 
      c.type === 'direct' && c.participants.includes(targetUser.uid) && c.participants.length === 2
    );

    if (existing) {
      setActiveConversationId(existing.id);
      setSearchQuery('');
      setSearchResults([]);
      setIsSearchFocused(false);
      return;
    }

    try {
      const newConvoRef = doc(collection(db, 'conversations'));
      await setDoc(newConvoRef, {
        type: 'direct',
        participants: [user.uid, targetUser.uid],
        participantDetails: {
           [user.uid]: { name: user.name, email: user.email },
           [targetUser.uid]: { name: targetUser.name, email: targetUser.email }
        },
        updatedAt: serverTimestamp()
      });
      setActiveConversationId(newConvoRef.id);
      setSearchQuery('');
      setSearchResults([]);
      setIsSearchFocused(false);
    } catch (err) {
      console.error('Error creating DM:', err);
    }
  };
  
  const handleAddToChat = async (targetUser: UserProfile) => {
     if (!activeConversationId || !user) return;
     
     if (activeConversationId === 'tech_team_global') {
        alert(`${targetUser.name} is implicitly added to 'Tech Team' global chat.`);
        setSearchQuery('');
        return;
     }
     
     const activeConvo = conversations.find(c => c.id === activeConversationId);
     if (!activeConvo) return;
     
     if (activeConvo.participants.includes(targetUser.uid)) {
        alert(`${targetUser.name} is already in the current chat.`);
        setSearchQuery('');
        return;
     }

     try {
       const updatedParticipants = [...activeConvo.participants, targetUser.uid];
       const updatedDetails = {
          ...activeConvo.participantDetails,
          [targetUser.uid]: { name: targetUser.name, email: targetUser.email }
       };

       await setDoc(doc(db, 'conversations', activeConversationId), {
          type: 'group',
          participants: updatedParticipants,
          participantDetails: updatedDetails,
          updatedAt: serverTimestamp()
       }, { merge: true });
       
       setSearchQuery('');
       setIsSearchFocused(false);
     } catch (err) {
       console.error(err);
       alert("Could not add user. Ensure you have permission.");
     }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversationId || !user) return;

    try {
      const msgText = newMessage;
      setNewMessage('');

      await addDoc(collection(db, `conversations/${activeConversationId}/messages`), {
        text: msgText,
        senderId: user.uid,
        senderName: user.name,
        createdAt: serverTimestamp()
      });

      await setDoc(doc(db, 'conversations', activeConversationId), {
        updatedAt: serverTimestamp(),
        lastMessage: `${user!.name.split(' ')[0]}: ${msgText}`,
        lastMessageSenderId: user!.uid
      }, { merge: true });

    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  const getConversationDetails = (convo: Conversation) => {
    if (convo.id === 'tech_team_global') {
       return { title: 'Tech Team', subtitle: convo.lastMessage || 'No messages yet', headerSubtitle: 'Global Company Chat', isGroup: true };
    }
    if (convo.type === 'group') {
      const title = convo.name || `Group Chat`;
      const headerSubtitle = convo.participants
         .filter(uid => uid !== user?.uid)
         .map(uid => convo.participantDetails[uid]?.name?.split(' ')[0] || 'Unknown')
         .join(', ');
      return { title, subtitle: convo.lastMessage || headerSubtitle || 'No messages yet', headerSubtitle, isGroup: true };
    } else {
      const otherUid = convo.participants.find(p => p !== user?.uid);
      const otherUser = otherUid ? convo.participantDetails[otherUid] : null;
      return { 
         title: otherUser?.name || 'Unknown User', 
         subtitle: convo.lastMessage || 'Start a conversation...',
         headerSubtitle: otherUser?.email || '',
         isGroup: false 
      };
    }
  };

  const getActiveConversation = () => allConversations.find(c => c.id === activeConversationId);
  const activeConvo = activeConversationId ? getActiveConversation() : null;
  const activeDetails = activeConvo ? getConversationDetails(activeConvo) : null;

  return (
    <div className="col-span-12 lg:row-span-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col h-full overflow-hidden relative">
      
      {/* Top Search & Header Bar */}
      <div className="p-4 border-b border-zinc-800 flex items-center gap-3 bg-zinc-900/90 backdrop-blur shrink-0 z-20">
         {activeConversationId && (
            <button 
               onClick={() => { setActiveConversationId(null); setSearchQuery(''); setIsSearchFocused(false); }}
               className="p-2 -ml-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
               title="Back to lists"
            >
               <ChevronLeft className="h-5 w-5" />
            </button>
         )}
         
         <div className="relative flex-1 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input 
               ref={searchInputRef}
               type="text" 
               placeholder={activeConversationId ? "Search users to add to this chat..." : "Search users to start a chat..."}
               value={searchQuery}
               onChange={e => setSearchQuery(e.target.value)}
               onFocus={() => setIsSearchFocused(true)}
               className={`w-full bg-zinc-950 border rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none transition-all ${isSearchFocused ? 'border-amber-500 shadow-md ring-1 ring-amber-500/20' : 'border-zinc-800 focus:border-amber-500'}`}
            />
            {searchQuery && (
               <button 
                 onClick={() => { setSearchQuery(''); searchInputRef.current?.focus(); }}
                 className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
               >
                 <X className="h-4 w-4" />
               </button>
            )}
            
            {/* Search Dropdown */}
            <AnimatePresence>
               {searchQuery && searchResults.length > 0 && isSearchFocused && (
                 <div className="absolute top-[calc(100%+8px)] left-0 right-0 max-h-64 overflow-y-auto bg-zinc-800 border border-zinc-700 shadow-2xl rounded-xl z-50">
                    <div className="text-[10px] px-3 pt-3 pb-1 font-bold text-zinc-500 uppercase tracking-widest">Directory Results</div>
                    {searchResults.map(result => (
                       <button
                         key={result.uid}
                         onMouseDown={(e) => e.preventDefault()} // prevent blur
                         onClick={() => activeConversationId ? handleAddToChat(result) : handleStartDirectMessage(result)}
                         className="w-full text-left flex items-center justify-between p-3 hover:bg-zinc-700 transition-colors border-b border-zinc-700/50 last:border-b-0 group"
                       >
                         <div>
                            <div className="text-sm font-medium text-zinc-100">{result.name}</div>
                            <div className="text-xs text-zinc-400">{result.email}</div>
                         </div>
                         <div className="h-8 w-8 rounded-full bg-zinc-900/50 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
                            {activeConversationId ? (
                               <Plus className="h-4 w-4 text-zinc-500 group-hover:text-amber-500" />
                            ) : (
                               <MessageSquare className="h-4 w-4 text-zinc-500 group-hover:text-amber-500" />
                            )}
                         </div>
                       </button>
                    ))}
                 </div>
               )}
            </AnimatePresence>
         </div>
      </div>

      {/* Main Area */}
      <div className="flex-1 overflow-hidden relative flex flex-col">
         {!activeConversationId ? (
            // Chat List View
            <div className="flex-1 overflow-y-auto">
               {allConversations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-zinc-500">
                     <MessageSquare className="h-12 w-12 mb-4 opacity-30" />
                     <p className="text-sm">Search users above to start chatting</p>
                  </div>
               ) : (
                  <div className="divide-y divide-zinc-800/50">
                     {allConversations.map(convo => {
                        const { title, subtitle, isGroup } = getConversationDetails(convo);
                        return (
                           <button
                             key={convo.id}
                             onClick={() => setActiveConversationId(convo.id)}
                             className="w-full p-4 flex items-center gap-4 text-left hover:bg-zinc-800/40 transition-colors relative group"
                           >
                              <div className={`h-12 w-12 shrink-0 rounded-full flex items-center justify-center border shadow-sm transition-colors ${convo.id === 'tech_team_global' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-zinc-950 text-zinc-400 border-zinc-800 group-hover:border-zinc-700'}`}>
                                 {isGroup ? <Users className="h-5 w-5" /> : <User className="h-5 w-5" />}
                              </div>
                              <div className="flex-1 min-w-0 pr-4">
                                 <div className="flex items-center justify-between mb-0.5">
                                    <h3 className="font-medium text-zinc-100 truncate">{title}</h3>
                                    {convo.updatedAt && (
                                       <span className="text-[10px] text-zinc-500 shrink-0 ml-2">
                                          {new Date(convo.updatedAt.toDate()).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                                       </span>
                                    )}
                                 </div>
                                 <p className="text-sm text-zinc-500 truncate">{subtitle}</p>
                              </div>
                           </button>
                        );
                     })}
                  </div>
               )}
            </div>
         ) : (
            // Active Chat View
            <div className="flex-1 flex flex-col min-h-0 bg-zinc-950/30">
               {/* Chat Header Details (Optional, inside chat body) */}
               <div className="px-6 py-3 border-b border-zinc-800/80 bg-zinc-900 flex justify-between items-center shrink-0">
                  <div>
                     <h2 className="font-bold text-zinc-100">{activeDetails?.title}</h2>
                     {activeDetails?.isGroup && activeConversationId !== 'tech_team_global' && (
                        <p className="text-[10px] text-zinc-500 truncate max-w-md">{activeDetails?.headerSubtitle}</p>
                     )}
                     {activeConversationId === 'tech_team_global' && (
                        <p className="text-[10px] text-zinc-500">Global Tech Team - All members included.</p>
                     )}
                  </div>
                  {user?.role === 'leader' && activeConversationId !== 'tech_team_global' && (
                     <button 
                        onClick={async () => {
                           if(!confirm("Delete this conversation?")) return;
                           try {
                              await deleteDoc(doc(db, 'conversations', activeConversationId));
                              setActiveConversationId(null);
                           } catch(e) { console.error(e); }
                        }}
                        className="text-xs text-red-500 hover:text-red-400 font-bold px-3 py-1.5 rounded bg-red-500/10 hover:bg-red-500/20 transition-colors uppercase tracking-wider"
                     >
                        Delete Chat
                     </button>
                  )}
               </div>

               {/* Messages Area */}
               <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
                  {messages.length === 0 ? (
                     <div className="h-full flex items-center justify-center text-zinc-500 text-sm">
                        No messages yet. Say hello!
                     </div>
                  ) : (
                     messages.map((msg, idx) => {
                        const isMe = msg.senderId === user?.uid;
                        const showName = !isMe && activeDetails?.isGroup && (idx === 0 || messages[idx - 1].senderId !== msg.senderId);
                        
                        return (
                           <div key={msg.id} className={`flex flex-col group relative ${isMe ? 'items-end' : 'items-start'}`}>
                              {showName && <span className="text-[10px] font-medium text-zinc-500 mb-1 ml-1">{msg.senderName}</span>}
                              <div className="flex items-center gap-2 max-w-[85%] sm:max-w-[70%]">
                                 {user?.role === 'leader' && !isMe && (
                                    <button 
                                       onClick={() => deleteDoc(doc(db, `conversations/${activeConversationId}/messages/${msg.id}`))}
                                       className="p-1 text-zinc-600 hover:text-red-500 transition-all shrink-0 md:opacity-0 md:group-hover:opacity-100"
                                       title="Delete message"
                                    >
                                       <Trash2 className="h-3 w-3" />
                                    </button>
                                 )}
                                 <div className={`px-4 py-2.5 text-sm shadow-sm ${
                                    isMe 
                                    ? 'bg-amber-500 text-zinc-950 rounded-2xl rounded-tr-sm font-medium' 
                                    : 'bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-2xl rounded-tl-sm'
                                    }`}
                                 >
                                    {msg.text}
                                 </div>
                                 {user?.role === 'leader' && isMe && (
                                    <button 
                                       onClick={() => deleteDoc(doc(db, `conversations/${activeConversationId}/messages/${msg.id}`))}
                                       className="p-1 text-zinc-600 hover:text-red-500 transition-all shrink-0 md:opacity-0 md:group-hover:opacity-100"
                                       title="Delete message"
                                    >
                                       <Trash2 className="h-3 w-3" />
                                    </button>
                                 )}
                              </div>
                              <span className={`text-[9px] text-zinc-600 mt-1 ${isMe ? 'mr-1' : 'ml-1'}`}>
                                 {msg.createdAt ? new Date(msg.createdAt.toDate()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Sending...'}
                              </span>
                           </div>
                        )
                     })
                  )}
                  <div ref={messagesEndRef} />
               </div>

               {/* Chat Input */}
               <form onSubmit={handleSendMessage} className="p-3 sm:p-4 border-t border-zinc-800 flex gap-2 sm:gap-3 shrink-0 bg-zinc-900">
                  <input 
                     type="text"
                     value={newMessage}
                     onChange={e => setNewMessage(e.target.value)}
                     placeholder="Type a message..."
                     className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors shadow-inner"
                  />
                  <button type="submit" disabled={!newMessage.trim()} className="bg-amber-500 text-zinc-950 px-4 sm:px-5 py-3 rounded-xl hover:bg-amber-400 disabled:opacity-50 transition-all shadow-md active:scale-95 flex items-center justify-center shrink-0">
                     <Send className="h-4 w-4 sm:mr-2 shrink-0" />
                     <span className="font-bold text-sm hidden sm:block">Send</span>
                  </button>
               </form>
            </div>
         )}
      </div>
    </div>
  );
}

