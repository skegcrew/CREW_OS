import React, { useEffect, useState } from 'react';
import { fetchRootDriveFolder, fetchDriveFolder, fetchDriveSheet, DriveFile } from '../lib/api';
import { ScheduleEvent, parseSchedule, MultiDaySchedule } from '../lib/parsers';
import { Folder, FileSpreadsheet, ChevronLeft, ChevronRight, Calendar, Info } from 'lucide-react';

interface NavNode {
  id: string;
  name: string;
}

export default function ScheduleTab() {
  const [rootFolderId, setRootFolderId] = useState<string | null>(null);
  const [navStack, setNavStack] = useState<NavNode[]>([]);
  const [currentItems, setCurrentItems] = useState<DriveFile[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  
  const [selectedSheetId, setSelectedSheetId] = useState<string | null>(null);
  const [selectedSheetName, setSelectedSheetName] = useState<string | null>(null);
  const [events, setEvents] = useState<MultiDaySchedule>({});
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial Load - Find Root Schedules Folder
  useEffect(() => {
    async function loadRoot() {
      try {
        const rootFiles = await fetchRootDriveFolder();
        const schedulesFolder = rootFiles.find(f => f.name.toLowerCase().includes('schedule'));
        
        if (!schedulesFolder) {
           setError("Could not find a folder with 'Schedules' in the name in your root Drive folder.");
           return;
        }
        setRootFolderId(schedulesFolder.id);
      } catch (err: any) {
        setError(err.message);
      }
    }
    loadRoot();
  }, []);

  // Fetch items whenever NavStack or Root changes
  useEffect(() => {
    if (!rootFolderId || selectedSheetId) return;

    async function loadExplorer() {
      setLoadingItems(true);
      try {
        const parentId = navStack.length === 0 ? rootFolderId! : navStack[navStack.length - 1].id;
        const childFiles = await fetchDriveFolder(parentId);
        
        // Sort: Folders first, then names
        const sorted = [...childFiles].sort((a, b) => {
           const isFolderA = a.mimeType === 'application/vnd.google-apps.folder';
           const isFolderB = b.mimeType === 'application/vnd.google-apps.folder';
           if (isFolderA && !isFolderB) return -1;
           if (!isFolderA && isFolderB) return 1;
           return a.name.localeCompare(b.name);
        });

        setCurrentItems(sorted);
      } catch (err: any) {
        setError(err.message);
      }
      setLoadingItems(false);
    }
    loadExplorer();
  }, [navStack, rootFolderId, selectedSheetId]);

  // Load Sheet Data
  useEffect(() => {
    if (!selectedSheetId) return;
    
    async function fetchSheetData() {
        setLoadingData(true);
        try {
            const rows = await fetchDriveSheet(selectedSheetId!);
            const parsed = parseSchedule(rows);
            setEvents(parsed);
            
            // Default to first day
            const availableDays = Object.keys(parsed);
            if (availableDays.length > 0) {
               setSelectedDay(availableDays[0]);
            }
        } catch (err: any) {
            setError(err.message);
        }
        setLoadingData(false);
    }
    fetchSheetData();
  }, [selectedSheetId]);

  const navigateTo = (file: DriveFile) => {
     if (file.mimeType === 'application/vnd.google-apps.folder') {
        setNavStack(prev => [...prev, { id: file.id, name: file.name }]);
     } else {
        setSelectedSheetId(file.id);
        setSelectedSheetName(file.name);
     }
  };

  const popNav = () => {
    setNavStack(prev => prev.slice(0, -1));
  };

  const jumpToNav = (index: number) => {
    setNavStack(prev => prev.slice(0, index + 1));
    setSelectedSheetId(null);
  };

  const backToExplorer = () => {
    setSelectedSheetId(null);
    setSelectedSheetName(null);
    setEvents({});
    setSelectedDay(null);
  };

  const availableDays = Object.keys(events);
  const currentEvents = selectedDay ? events[selectedDay] : [];

  return (
    <div className="col-span-12 lg:row-span-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex h-full flex flex-col overflow-hidden">
      
      {/* Navigation Header */}
      <div className="p-4 border-b border-zinc-800 bg-zinc-950/50 flex items-center gap-3 shrink-0">
         <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
            <button 
              onClick={() => { setNavStack([]); setSelectedSheetId(null); }}
              className={`p-1.5 rounded-lg transition-colors ${navStack.length === 0 && !selectedSheetId ? 'bg-amber-500 text-black' : 'text-zinc-400 hover:bg-zinc-800'}`}
            >
              <Calendar size={18} />
            </button>
            
            {(navStack.length > 0 || selectedSheetId) && (
               <ChevronRight size={14} className="text-zinc-600 shrink-0" />
            )}

            {navStack.map((node, i) => (
              <React.Fragment key={node.id}>
                <button 
                  onClick={() => jumpToNav(i)}
                  className={`text-sm font-bold whitespace-nowrap transition-colors ${i === navStack.length - 1 && !selectedSheetId ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  {node.name}
                </button>
                {(i < navStack.length - 1 || selectedSheetId) && (
                   <ChevronRight size={14} className="text-zinc-600 shrink-0" />
                )}
              </React.Fragment>
            ))}

            {selectedSheetId && (
               <span className="text-sm font-bold whitespace-nowrap text-amber-500">
                  {selectedSheetName}
               </span>
            )}
         </div>

         {selectedSheetId && (
            <button 
              onClick={backToExplorer}
              className="ml-auto flex items-center gap-1.5 bg-zinc-800 text-zinc-300 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-zinc-700 transition-all border border-zinc-700"
            >
              <ChevronLeft size={14} /> Back
            </button>
         )}
      </div>

      {/* Day Selector (Only visible when sheet is selected) */}
      {selectedSheetId && availableDays.length > 0 && (
         <div className="bg-zinc-900/80 border-b border-zinc-800 p-2 flex justify-center gap-2 overflow-x-auto">
            {availableDays.map(day => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                  selectedDay === day 
                    ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]' 
                    : 'bg-zinc-800 text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {day}
              </button>
            ))}
         </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto bg-zinc-950/30 min-h-0">
        
        {error ? (
           <div className="p-8 text-center text-red-500 bg-red-500/10 m-4 rounded flex-1 flex justify-center items-center">{error}</div>
        ) : !selectedSheetId ? (
           /* --- FOLDER / FILE EXPLORER GRID --- */
           <div className="p-6">
              {loadingItems ? (
                 <div className="flex items-center justify-center py-20 text-zinc-500 gap-3">
                   <div className="w-5 h-5 border-2 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                   Loading...
                 </div>
              ) : currentItems.length === 0 ? (
                 <div className="flex flex-col items-center justify-center py-20 text-zinc-600 opacity-50">
                    <Folder size={40} className="mb-3" />
                    <p className="text-sm">Empty folder</p>
                 </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {currentItems.map(item => {
                    const isFolder = item.mimeType === 'application/vnd.google-apps.folder';
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigateTo(item)}
                        className={`group flex flex-col items-center justify-center p-4 rounded-xl border aspect-square transition-all duration-200 ${
                          isFolder 
                            ? 'bg-zinc-900 border-zinc-800 hover:border-amber-500/50 hover:bg-zinc-800/80 shadow-lg' 
                            : 'bg-zinc-900/50 border-zinc-800/50 hover:border-amber-500/30 hover:bg-zinc-800/30'
                        }`}
                      >
                        <div className={`w-12 h-12 rounded-lg mb-3 flex items-center justify-center transition-transform group-hover:scale-110 ${
                          isFolder ? 'bg-amber-500/10 text-amber-500' : 'bg-zinc-800 text-zinc-500'
                        }`}>
                          {isFolder ? <Folder size={24} /> : <FileSpreadsheet size={24} />}
                        </div>
                        <span className="text-xs font-bold text-center text-zinc-300 group-hover:text-amber-500 line-clamp-2">
                          {item.name}
                        </span>
                        {isFolder && (
                          <div className="mt-2 px-2 py-0.5 rounded-full bg-amber-500/10 text-[8px] font-black uppercase text-amber-500">
                             Month
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
           </div>
        ) : (
           /* --- SCHEDULE VIEWER --- */
           <div className="h-full flex flex-col">
              {loadingData ? (
                 <div className="p-8 text-center text-zinc-500 flex-1 flex justify-center items-center h-full flex flex-col gap-3">
                   <div className="w-8 h-8 border-3 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                   Extracting schedule data...
                 </div>
              ) : currentEvents.length === 0 ? (
                 <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 p-8">
                    <Info size={40} className="mb-4 opacity-20" />
                    <p className="text-sm font-medium">No schedule data found for {selectedDay}</p>
                 </div>
              ) : (
                 <div className="flex-1 flex flex-col min-w-[800px]">
                    {/* FIXED STICKY HEADERS */}
                    <div className="flex shrink-0 sticky top-0 z-20 bg-zinc-900 border-b border-zinc-800">
                       {/* Time Header Spacer */}
                       <div className="w-20 shrink-0 border-r border-zinc-800 bg-zinc-950 flex items-end justify-center pb-2 text-[8px] font-black uppercase text-zinc-600 tracking-tighter h-12">
                          Time
                       </div>
                       {/* Venue Headers */}
                       <div className="flex-1 flex">
                          <HeaderCell title="Centre Stage" />
                          <HeaderCell title="Reds" />
                          <HeaderCell title="Skyline Stage" />
                          <HeaderCell title="Studio 36" />
                       </div>
                    </div>

                    {/* SCROLLABLE DATA BODY */}
                    <div className="flex flex-1 min-h-0 overflow-visible">
                       {/* Timing Side-Column */}
                       <div className="w-20 shrink-0 bg-zinc-950/50 border-r border-zinc-800 flex flex-col">
                          {currentEvents.map((ev, i) => (
                             <div key={i} className="h-16 flex items-center justify-center text-[10px] font-mono font-bold text-zinc-500 border-b border-zinc-800/30">
                                {ev.time}
                             </div>
                          ))}
                       </div>

                       {/* Venue Data Columns */}
                       <div className="flex-1 flex min-w-0">
                          <VenueColumn events={currentEvents.map(e => e.centreStage)} />
                          <VenueColumn events={currentEvents.map(e => e.reds)} />
                          <VenueColumn events={currentEvents.map(e => e.skyline)} />
                          <VenueColumn events={currentEvents.map(e => e.studio36)} />
                       </div>
                    </div>
                 </div>
              )}
           </div>
        )}
      </div>
    </div>
  );
}

function HeaderCell({ title }: { title: string }) {
  return (
    <div className="flex-1 border-r border-zinc-800 bg-zinc-800/30 flex items-center justify-center text-[10px] font-black text-zinc-400 uppercase tracking-widest text-center min-w-[160px] max-w-[250px] shrink-0 h-12">
      {title}
    </div>
  );
}

function VenueColumn({ events }: { events: string[] }) {
    return (
        <div className="flex-1 border-r border-zinc-800 min-w-[160px] max-w-[250px] flex flex-col">
            {events.map((content, i) => (
                <div key={i} className="h-16 border-b border-zinc-800/30 p-1 flex items-stretch">
                   {content && (
                       <div className="flex-1 bg-amber-500/10 border border-amber-500/30 rounded p-2 flex items-center justify-center text-center overflow-hidden transition-colors hover:bg-amber-500/20">
                           <span className="text-[10px] font-bold text-amber-500 leading-tight">
                               {content.replace(/CLOSED/g, 'Closed').replace(/Main Doors/g, 'Doors')}
                           </span>
                       </div>
                   )}
                </div>
            ))}
        </div>
    )
}
