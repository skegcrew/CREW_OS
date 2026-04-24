import React, { useEffect, useState } from 'react';
import { fetchRootDriveFolder, fetchDriveSheet, appendToDriveSheet } from '../lib/api';
import { MaintenanceJob, parseMaintenanceJobs } from '../lib/parsers';
import { Search, Filter, ArrowDownUp, Plus, X } from 'lucide-react';
import { useAuth } from '../lib/auth';

export default function MaintenanceTab({ filterByFirstName }: { filterByFirstName?: string }) {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<MaintenanceJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [venueFilter, setVenueFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('Recent'); // 'Recent' | 'Old'

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '', venue: 'Studio', item: '', serialNumber: '',
    faultDescription: '', attemptsMade: '', notes: '', outcome: '',
    status: 'REPORTED', assignedTo: '', dateCompleted: ''
  });

  useEffect(() => {
    async function loadData() {
      try {
        const rootFiles = await fetchRootDriveFolder();
        const maintenanceFile = rootFiles.find(f => f.name.toLowerCase().includes('maintenance'));
        
        if (!maintenanceFile) {
           setError("Could not find a spreadsheet with 'Maintenance' in the name in your root Drive folder.");
           setLoading(false);
           return;
        }

        setSheetId(maintenanceFile.id);
        const rows = await fetchDriveSheet(maintenanceFile.id);
        let parsedJobs = parseMaintenanceJobs(rows);
        
        if (filterByFirstName) {
           const firstName = filterByFirstName.toLowerCase();
           parsedJobs = parsedJobs.filter(job => 
             (job.name && job.name.toLowerCase().includes(firstName)) || 
             (job.assignedTo && job.assignedTo.toLowerCase().includes(firstName))
           );
        }
        
        setJobs(parsedJobs);
        setLoading(false);
      } catch (err: any) {
        setError(err.message);
        setLoading(false);
      }
    }
    loadData();
  }, [filterByFirstName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetId) return;
    setSubmitting(true);
    
    // Auto timestamp (dd/mm/yyyy hh:mm:ss format often used in Sheets)
    const now = new Date();
    const timestamp = now.toLocaleString('en-GB');

    const newRow = [
      timestamp, formData.name, formData.venue, formData.item,
      formData.serialNumber, formData.faultDescription, formData.attemptsMade,
      formData.notes, formData.outcome, formData.status, formData.assignedTo,
      formData.dateCompleted
    ];

    try {
      await appendToDriveSheet(sheetId, [newRow]);

      // Refetch after append
      const rows = await fetchDriveSheet(sheetId);
      let parsedJobs = parseMaintenanceJobs(rows);
      if (filterByFirstName) {
         const firstName = filterByFirstName.toLowerCase();
         parsedJobs = parsedJobs.filter(job => 
           (job.name && job.name.toLowerCase().includes(firstName)) || 
           (job.assignedTo && job.assignedTo.toLowerCase().includes(firstName))
         );
      }
      setJobs(parsedJobs);
      setShowModal(false);
      // Reset form
      setFormData({
        name: '', venue: 'Studio', item: '', serialNumber: '',
        faultDescription: '', attemptsMade: '', notes: '', outcome: '',
        status: 'REPORTED', assignedTo: '', dateCompleted: ''
      });
    } catch (err: any) {
      alert("Failed to submit job: " + err.message);
    }
    setSubmitting(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Compute filtered jobs
  let filteredJobs = [...jobs];

  // 1. Sort ('Recent' reverses the array since sheets naturally append bottom-up)
  if (sortOrder === 'Recent') {
    filteredJobs.reverse();
  }

  // 2. Search Keyword Filter
  if (searchTerm.trim() !== '') {
    const term = searchTerm.toLowerCase();
    filteredJobs = filteredJobs.filter(job => 
      job.item.toLowerCase().includes(term) ||
      job.faultDescription.toLowerCase().includes(term) ||
      job.name.toLowerCase().includes(term) ||
      job.assignedTo.toLowerCase().includes(term) ||
      job.serialNumber.toLowerCase().includes(term)
    );
  }

  // 3. Venue Filter
  if (venueFilter !== 'All') {
    filteredJobs = filteredJobs.filter(job => 
      job.venue.toLowerCase().includes(venueFilter.toLowerCase())
    );
  }

  return (
    <div className="col-span-12 lg:row-span-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col h-full">
      <div className="p-6 border-b border-zinc-800 flex justify-between items-center shrink-0">
        <h2 className="text-lg font-bold tracking-tight">{filterByFirstName ? 'My Maintenance' : 'Maintenance & Repairs'}</h2>
        <button 
          onClick={() => setShowModal(true)}
          disabled={!sheetId}
          className="bg-amber-500 text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-amber-400 transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          Log Job <Plus size={16} />
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row gap-4 p-4 md:px-6 border-b border-zinc-800 bg-zinc-950/30 shrink-0">
        <div className="flex-1 relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input 
            type="text" 
            placeholder="Search keyword, item or SN..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors placeholder:text-zinc-500"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <select 
              value={venueFilter}
              onChange={e => setVenueFilter(e.target.value)}
              className="w-full sm:w-auto bg-zinc-900 border border-zinc-700 rounded-lg pl-9 pr-8 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors cursor-pointer appearance-none"
            >
              <option value="All">All Venues</option>
              <option value="Studio">Studio</option>
              <option value="Centre Stage">Centre Stage</option>
              <option value="Skyline">Skyline</option>
              <option value="Reds">Reds</option>
            </select>
          </div>
          <div className="relative">
            <ArrowDownUp size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <select 
              value={sortOrder}
              onChange={e => setSortOrder(e.target.value)}
              className="w-full sm:w-auto bg-zinc-900 border border-zinc-700 rounded-lg pl-9 pr-8 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors cursor-pointer appearance-none"
            >
              <option value="Recent">Newest First</option>
              <option value="Old">Oldest First</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-6 flex flex-col">
        {loading ? (
          <div className="text-center text-zinc-500 mt-10">Locating Maintenance Jobs sheet...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-500 bg-red-500/10 m-4 rounded flex-1 flex items-center justify-center">{error}</div>
        ) : filteredJobs.length === 0 ? (
           <div className="text-center text-zinc-500 mt-10">No jobs match your current filters.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredJobs.map((job, i) => (
              <div key={i} className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 flex flex-col group hover:border-zinc-700 transition-colors">
                <div className="flex justify-between items-start mb-3 gap-2">
                  <span className={`text-xs font-bold px-2 py-1 rounded whitespace-nowrap
                    ${job.status.toLowerCase() === 'complete' ? 'bg-green-500/20 text-green-500 border border-green-500/10' : 
                      job.status.toLowerCase() === 'canceled' ? 'bg-red-500/20 text-red-500 border border-red-500/10' : 
                      'bg-amber-500/20 text-amber-500 border border-amber-500/10'}`}
                  >
                    {job.status || 'REPORTED'}
                  </span>
                  <span className="text-xs text-zinc-500 truncate" title={job.timestamp}>{job.timestamp.split(' ')[0]}</span>
                </div>
                
                <h3 className="font-bold text-zinc-100 mb-1 leading-snug">{job.item}</h3>
                <div className="text-xs text-amber-500 font-mono mb-3">{job.venue} {job.serialNumber && `• SN: ${job.serialNumber}`}</div>
                
                <p className="text-sm text-zinc-400 mb-4 line-clamp-3 w-full" title={job.faultDescription}>
                  {job.faultDescription}
                </p>
                
                <div className="border-t border-zinc-800 pt-3 mt-auto">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-500">Reported By: <strong className="text-zinc-300">{job.name}</strong></span>
                    {job.assignedTo && <span className="text-zinc-500">Assigned: <strong className="text-amber-500">{job.assignedTo}</strong></span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Log Job Modal */}
      {showModal && (
        <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm rounded-2xl">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-950 shrink-0">
              <h3 className="text-xl font-bold">Log New Maintenance Job</h3>
              <button onClick={() => setShowModal(false)} className="text-zinc-500 hover:text-white transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="overflow-y-auto p-6 flex-1">
              <form id="jobForm" onSubmit={handleSubmit} className="space-y-4">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Reporter Name *</label>
                    <input required name="name" value={formData.name} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="e.g. John Doe" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Reporting Venue *</label>
                    <select required name="venue" value={formData.venue} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 appearance-none">
                      <option value="Studio">Studio</option>
                      <option value="Centre Stage">Centre Stage</option>
                      <option value="Skyline">Skyline</option>
                      <option value="Reds">Reds</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Broken Item / Fixture *</label>
                    <input required name="item" value={formData.item} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="e.g. Robe Pointe" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Serial Number</label>
                    <input name="serialNumber" value={formData.serialNumber} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 font-mono" placeholder="Optional SN" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Fault Description *</label>
                  <textarea required name="faultDescription" value={formData.faultDescription} onChange={handleInputChange} rows={3} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 resize-none" placeholder="Describe what is wrong in detail..." />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Attempts Made to Fix</label>
                    <textarea name="attemptsMade" value={formData.attemptsMade} onChange={handleInputChange} rows={2} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 resize-none" placeholder="What have you tried?" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Additional Notes</label>
                    <textarea name="notes" value={formData.notes} onChange={handleInputChange} rows={2} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 resize-none" placeholder="Any extra information?" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Status *</label>
                    <select required name="status" value={formData.status} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 appearance-none">
                      <option value="REPORTED">REPORTED</option>
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Complete">Complete</option>
                      <option value="Canceled">Canceled</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Assigned Tech</label>
                    <input name="assignedTo" value={formData.assignedTo} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="Optional" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Date Completed</label>
                    <input type="text" name="dateCompleted" value={formData.dateCompleted} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="dd/mm/yyyy" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Outcome</label>
                  <input name="outcome" value={formData.outcome} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="Result of fix (if complete)" />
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
                form="jobForm"
                disabled={submitting}
                className="bg-amber-500 text-black px-6 py-2 rounded-lg font-bold text-sm hover:bg-amber-400 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Job'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
