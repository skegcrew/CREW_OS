import express from 'express';
import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import { google } from 'googleapis';
import path from 'path';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(cors());
app.use(express.json());

// Google Sheets API Setup
const getAuthClient = () => {
  const email = process.env.GOOGLE_CLIENT_EMAIL;
  let key = process.env.GOOGLE_PRIVATE_KEY;
  
  if (!email || !key) {
    throw new Error('Google Credentials Missing. Please check your AI Studio secrets.');
  }

  // Remove surrounding quotes if accidentally included during copy-paste
  if (key.startsWith('"') && key.endsWith('"')) {
    key = key.slice(1, -1);
  } else if (key.startsWith("'") && key.endsWith("'")) {
    key = key.slice(1, -1);
  }

  // Ensure escaped \n characters from the JSON format are converted to literal newlines
  const formattedKey = key.replace(/\\n/g, '\n');

  return new google.auth.JWT({
    email,
    key: formattedKey,
    scopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/drive.readonly',
    ],
  });
};

const getSheetsClient = () => {
  const auth = getAuthClient();
  return google.sheets({ version: 'v4', auth });
};

// API: Health Check
app.get('/api/health', (req, res) => {
  const configured = !!(process.env.GOOGLE_CLIENT_EMAIL && process.env.GOOGLE_PRIVATE_KEY && process.env.DRIVE_FOLDER_ID);
  res.json({ status: 'ok', configured });
});

// API: List contents of the Root Drive Folder
app.get('/api/drive/root', async (req, res) => {
  try {
    const rawFolderId = process.env.DRIVE_FOLDER_ID;
    if (!rawFolderId) {
       return res.status(400).json({ error: 'DRIVE_FOLDER_ID not configured' });
    }
    
    // Clean the ID: remove whitespace, quotes, and extract from URL if accidentally provided
    let folderId = rawFolderId.trim();
    if (folderId.startsWith('"') && folderId.endsWith('"')) folderId = folderId.slice(1, -1);
    if (folderId.startsWith("'") && folderId.endsWith("'")) folderId = folderId.slice(1, -1);
    
    // Extract ID if it's a full Google Drive URL
    const urlMatch = folderId.match(/\/folders\/([a-zA-Z0-9-_]+)/);
    if (urlMatch && urlMatch[1]) {
        folderId = urlMatch[1];
    }

    const auth = getAuthClient();
    const drive = google.drive({ version: 'v3', auth });
    const response = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'files(id, name, mimeType)',
      orderBy: 'name asc',
      includeItemsFromAllDrives: true,
      supportsAllDrives: true,
    });
    res.json({ files: response.data.files || [] });
  } catch (error: any) {
    console.error('Error fetching root drive files:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: List contents of any specific Drive Folder
app.get('/api/drive/folder/:folderId', async (req, res) => {
  try {
    const auth = getAuthClient();
    const drive = google.drive({ version: 'v3', auth });
    const response = await drive.files.list({
      q: `'${req.params.folderId}' in parents and trashed = false`,
      fields: 'files(id, name, mimeType)',
      orderBy: 'name desc',
      includeItemsFromAllDrives: true,
      supportsAllDrives: true,
    });
    res.json({ files: response.data.files || [] });
  } catch (error: any) {
    console.error('Error fetching folder files:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Fetch Data from a given External Sheet ID (Supports Google Sheets and Excel)
app.get('/api/drive/sheet/:spreadsheetId', async (req, res) => {
  try {
    const spreadsheetId = req.params.spreadsheetId;
    const auth = getAuthClient();
    const drive = google.drive({ version: 'v3', auth });
    
    // 1. Get file metadata to check MIME type
    const fileMeta = await drive.files.get({
      fileId: spreadsheetId,
      fields: 'id, name, mimeType',
      supportsAllDrives: true,
    });

    const isGoogleSheet = fileMeta.data.mimeType === 'application/vnd.google-apps.spreadsheet';
    const isExcel = fileMeta.data.mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
                    fileMeta.data.name?.endsWith('.xlsx') || 
                    fileMeta.data.name?.endsWith('.xls');

    if (isGoogleSheet) {
      // Use Google Sheets API for native sheets
      const sheets = getSheetsClient();
      const metadata = await sheets.spreadsheets.get({ spreadsheetId });
      const firstSheetName = metadata.data.sheets?.[0]?.properties?.title;
      
      if (!firstSheetName) {
        return res.status(404).json({ error: 'No tabs found in this sheet' });
      }

      const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${firstSheetName}!A:Z`,
      });
      return res.json({ name: firstSheetName, values: response.data.values || [] });
    } 
    
    if (isExcel) {
      // Use Drive API + xlsx library for binary Excel files
      const excelRes = await drive.files.get({
        fileId: spreadsheetId,
        alt: 'media',
        supportsAllDrives: true,
      }, { responseType: 'arraybuffer' });

      // @ts-ignore
      const buffer = Buffer.from(excelRes.data);
      const { read, utils } = await import('xlsx');
      const workbook = read(buffer, { type: 'buffer' });
      
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      
      // Convert to 2D array (string[][])
      const data = utils.sheet_to_json(worksheet, { 
        header: 1, 
        defval: '',
        raw: false, // Ensure we get strings (formatted values) instead of raw Excel numbers/fractions
        dateNF: 'HH:mm' // Hint for time formatting
      }) as string[][];
      
      return res.json({ name: firstSheetName, values: data });
    }

    return res.status(400).json({ error: 'Unsupported document format. Please use Google Sheets or Excel (.xlsx)' });
  } catch (error: any) {
    console.error('Error fetching sheet/excel:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Append Data to a given External Sheet ID
app.post('/api/drive/sheet/:spreadsheetId', async (req, res) => {
  try {
    const spreadsheetId = req.params.spreadsheetId;
    const { values } = req.body; 
    if (!values || !Array.isArray(values)) {
      return res.status(400).json({ error: 'Invalid values payload. Must provide an array of rows.' });
    }
    
    const sheets = getSheetsClient();
    
    const metadata = await sheets.spreadsheets.get({ spreadsheetId });
    const firstSheetName = metadata.data.sheets?.[0]?.properties?.title;
    
    if (!firstSheetName) {
      return res.status(404).json({ error: 'No tabs found in this sheet' });
    }

    const response = await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${firstSheetName}!A:A`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values },
    });
    res.json({ success: true, updates: response.data.updates });
  } catch (error: any) {
    console.error('Error appending to external sheet:', error);
    res.status(500).json({ error: error.message });
  }
});

// Vite Middleware for Development and Static Serving for Production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Development: Use Vite middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production: Serve built static files
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(console.error);
