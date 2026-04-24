export interface Order {
  timestamp: string;
  name: string;
  item: string;
  quantity: string;
  reason: string;
  orderCode: string;
  supplier: string;
  emailAddress: string;
  status: string;
}

export function parseOrders(rows: string[][]): Order[] {
  // Skip header row and completely empty rows
  return rows.slice(1)
    .filter(row => row && row.some(cell => cell && cell.trim() !== ''))
    .map(row => ({
      timestamp: row[0] || '',
      name: row[1] || '',
      item: row[2] || '',
      quantity: row[3] || '',
      reason: row[4] || '',
      orderCode: row[5] || '',
      supplier: row[6] || '',
      emailAddress: row[7] || '',
      status: row[8] || 'Pending', // Default status if empty
    }));
}

export interface MaintenanceJob {
  timestamp: string;
  name: string;
  venue: string;
  item: string;
  serialNumber: string;
  faultDescription: string;
  attemptsMade: string;
  notes: string;
  outcome: string;
  status: string;
  assignedTo: string;
  dateCompleted: string;
}

export function parseMaintenanceJobs(rows: string[][]): MaintenanceJob[] {
  // Skip header row and completely empty rows
  return rows.slice(1)
    .filter(row => row && row.some(cell => cell && cell.trim() !== ''))
    .map(row => ({
      timestamp: row[0] || '',
      name: row[1] || '',
      venue: row[2] || '',
      item: row[3] || '',
      serialNumber: row[4] || '',
      faultDescription: row[5] || '',
      attemptsMade: row[6] || '',
      notes: row[7] || '',
      outcome: row[8] || '',
      status: row[9] || 'Pending',
      assignedTo: row[10] || '',
      dateCompleted: row[11] || '',
    }));
}

export interface PreshowCheck {
  timestamp: string;
  testMidi: string;
  checkHazeFluid: string;
  hazersDS: string;
  middleScreen: string;
  fullyWorkingRig: string;
  vesuviosWorking: string;
  sparksWorking: string;
  venueHoopsLit: string;
  completedBy: string;
  anyIssues: string;
}

export function parsePreshowChecks(rows: string[][]): PreshowCheck[] {
  return rows.slice(1)
    .filter(row => row && row.some(cell => cell && cell.trim() !== ''))
    .map(row => ({
      timestamp: row[0] || '',
      testMidi: row[1] || '',
      checkHazeFluid: row[2] || '',
      hazersDS: row[3] || '',
      middleScreen: row[4] || '',
      fullyWorkingRig: row[5] || '',
      vesuviosWorking: row[6] || '',
      sparksWorking: row[7] || '',
      venueHoopsLit: row[8] || '',
      completedBy: row[9] || '',
      anyIssues: row[10] || '',
    }));
}

export interface ScheduleEvent {
  time: string;
  centreStage: string;
  reds: string;
  skyline: string;
  studio36: string;
  pigAndWhistle: string;
}

export type MultiDaySchedule = Record<string, ScheduleEvent[]>;

// Helper to convert Excel numeric time values to HH:mm strings
function formatExcelTime(val: any): string {
  if (val === undefined || val === null) return '';
  
  // If it's already a string with a colon, it's likely already formatted
  const strVal = String(val).trim();
  if (strVal.includes(':')) return strVal;

  // If it's a number (or string representation of a number), convert from Excel serial time
  const numVal = parseFloat(strVal);
  if (!isNaN(numVal) && numVal >= 0 && numVal < 1) {
    const totalMinutes = Math.round(numVal * 24 * 60);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  return strVal;
}

/**
 * Creates a fixed master timeline from 07:00 to 04:00 (next day) 
 * in 15-minute increments.
 */
function getMasterTimeline(): string[] {
  const slots: string[] = [];
  // 07:00 to 23:45
  for (let h = 7; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    }
  }
  // 00:00 to 04:00
  for (let h = 0; h <= 4; h++) {
    for (let m = 0; m < 60; m += 15) {
      slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
      if (h === 4 && m === 0) break;
    }
  }
  return slots;
}

export function parseSchedule(rows: any[][]): MultiDaySchedule {
  const result: MultiDaySchedule = {};
  if (rows.length < 5) return result;

  const timeline = getMasterTimeline();
  const venueKeywords = ['centre', 'reds', 'skyline', 'studio', 'pig', 'hotshots', 'diner', 'splash', 'whistle'];
  const dayPatterns = /^(mon|tue|wed|thu|fri|sat|sun)/i;

  // 1. Column Mapping Step
  // We want to determine for each column index (1-50): Which Day and Which Venue?
  const colMap: Record<number, { day: string, venue: string }> = {};
  const foundDays: string[] = [];

  // Scan headers (first 6 rows)
  for (let col = 1; col < 50; col++) {
    let dayForCol = '';
    let venueForCol = '';

    for (let rowIdx = 0; rowIdx < 6; rowIdx++) {
      const val = String(rows[rowIdx]?.[col] || '').trim();
      if (!val) continue;

      // Is it a Day?
      if (dayPatterns.test(val)) {
        dayForCol = val;
        if (!foundDays.includes(val)) foundDays.push(val);
      }

      // Is it a Venue?
      const lowVal = val.toLowerCase();
      if (venueKeywords.some(k => lowVal.includes(k))) {
        if (lowVal.includes('centre')) venueForCol = 'centreStage';
        else if (lowVal.includes('reds')) venueForCol = 'reds';
        else if (lowVal.includes('skyline')) venueForCol = 'skyline';
        else if (lowVal.includes('studio')) venueForCol = 'studio36';
        else if (lowVal.includes('pig') || lowVal.includes('whistle')) venueForCol = 'pigAndWhistle';
      }
    }

    // If we only found one but not the other, try to look at neighboring cells (horizontal "merging" logic)
    if (dayForCol && !venueForCol) {
       // Look down or up in the same column
    }
    
    // In many layouts, the header for Day or Venue spans multiple columns but the value is only in the first.
    // If this column is empty in the header but its neighbors have a value, we can infer.
    // However, a simpler fallback: if we found a Day or Venue in this column, keep it.
    
    // BUT wait, in the Ibiza layout:
    // Row 3 has "Friday" spanning B-G. Values are in B3. C3, D3, E3... are empty.
    // Row 4 has venue names in B, C, D, E, F, G.
    
    // So for column C: day is empty in header. We must "look back" for the most recent day if current is empty.
  }

  // REFINED MAPPER
  let currentDay = '';
  let dayToCols: Record<string, number[]> = {};

  // Scan row 0-5 to find ALL days and ALL venues
  for (let c = 1; c < 50; c++) {
    let dayInCol = '';
    let venueInCol = '';
    
    for (let r = 0; r < 6; r++) {
      const val = String(rows[r]?.[c] || '').trim();
      if (!val) continue;
      if (dayPatterns.test(val)) dayInCol = val;
      const lowVal = val.toLowerCase();
      if (venueKeywords.some(k => lowVal.includes(k))) {
        if (lowVal.includes('centre')) venueInCol = 'centreStage';
        else if (lowVal.includes('reds')) venueInCol = 'reds';
        else if (lowVal.includes('skyline')) venueInCol = 'skyline';
        else if (lowVal.includes('studio')) venueInCol = 'studio36';
        else if (lowVal.includes('pig') || lowVal.includes('whistle')) venueInCol = 'pigAndWhistle';
      }
    }

    if (dayInCol) currentDay = dayInCol;
    if (venueInCol && currentDay) {
      if (!result[currentDay]) {
        result[currentDay] = timeline.map(time => ({
          time, centreStage: '', reds: '', skyline: '', studio36: '', pigAndWhistle: ''
        }));
        foundDays.push(currentDay);
      }
      colMap[c] = { day: currentDay, venue: venueInCol };
    } else if (currentDay && !venueInCol) {
      // Logic for "Day-under-Venue" (Midweek)
      // If we found a day (Mon, Tue) but haven't found a venue in this col...
      // Look up for a venue in rows 0..r-1
      for (let r = 0; r < 6; r++) {
        const val = String(rows[r]?.[c] || '').trim();
        if (dayPatterns.test(val)) {
           // Look for venue in the rows ABOVE or the SAME row in PREVIOUS cols (merged cells)
           for (let rSearch = 0; rSearch < r; rSearch++) {
              // Check current and previous cols for a merged venue header
              for (let cSearch = c; cSearch >= 1; cSearch--) {
                 const vVal = String(rows[rSearch]?.[cSearch] || '').trim();
                 const lowV = vVal.toLowerCase();
                 if (venueKeywords.some(k => lowV.includes(k))) {
                    let vKey = '';
                    if (lowV.includes('centre')) vKey = 'centreStage';
                    else if (lowV.includes('reds')) vKey = 'reds';
                    else if (lowV.includes('skyline')) vKey = 'skyline';
                    else if (lowV.includes('studio')) vKey = 'studio36';
                    else if (lowV.includes('pig') || lowV.includes('whistle')) vKey = 'pigAndWhistle';
                    
                    if (vKey) {
                       if (!result[val]) {
                          result[val] = timeline.map(time => ({
                            time, centreStage: '', reds: '', skyline: '', studio36: '', pigAndWhistle: ''
                          }));
                          foundDays.push(val);
                       }
                       colMap[c] = { day: val, venue: vKey };
                    }
                    break;
                 }
              }
              if (colMap[c]) break;
           }
        }
      }
    }
  }

  // 2. Data Extraction Step
  // Iterate through all rows starting after headers
  for (let i = 4; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;

    // A row might have multiple time columns (Ibiza layout).
    // We scan every column. If it's a "Time", we use it for the following columns until the next time.
    let currentRowTime = '';
    
    for (let c = 0; c < row.length; c++) {
      const cellVal = String(row[c] || '').trim();
      if (!cellVal) continue;

      // Check if this column is a "Time" column for this row
      const formattedTime = formatExcelTime(cellVal);
      if (formattedTime && formattedTime.includes(':')) {
        currentRowTime = formattedTime;
        continue;
      }

      // If we have a time and a mapping for this column, extract the data
      if (currentRowTime && colMap[c]) {
        const { day, venue } = colMap[c];
        const slotIndex = timeline.indexOf(currentRowTime);
        
        if (slotIndex !== -1) {
          const event = result[day][slotIndex];
          const currentVal = event[venue as keyof ScheduleEvent];
          
          // Fix for numeric strings from Excel
          let cleanedVal = cellVal;
          if (/^0\.\d+$/.test(cleanedVal) || (/^\d\.\d+e-\d+$/i.test(cleanedVal))) {
            const num = parseFloat(cleanedVal);
            if (!isNaN(num) && num > 0 && num < 1) {
              cleanedVal = formatExcelTime(num);
            }
          }

          if (cleanedVal && cleanedVal !== '0' && cleanedVal.toLowerCase() !== 'blank') {
            // Append if there's already something (unlikely in 15min slots but safe)
            event[venue as keyof ScheduleEvent] = currentVal ? `${currentVal}\n${cleanedVal}` : cleanedVal;
          }
        }
      }
    }
  }

  // Sort discovered days logically (Mon..Sun)
  const dayOrder = ['monday', 'mon', 'tuesday', 'tue', 'wednesday', 'wed', 'thursday', 'thu', 'friday', 'fri', 'saturday', 'sat', 'sunday', 'sun'];
  const sortedResult: MultiDaySchedule = {};
  
  Object.keys(result)
    .sort((a, b) => {
      const idxA = dayOrder.findIndex(d => a.toLowerCase().startsWith(d));
      const idxB = dayOrder.findIndex(d => b.toLowerCase().startsWith(d));
      return idxA - idxB;
    })
    .forEach(day => {
      sortedResult[day] = result[day];
    });

  return sortedResult;
}
