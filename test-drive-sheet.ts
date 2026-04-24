import 'dotenv/config';
import { google } from 'googleapis';

async function test() {
  try {
    const email = process.env.GOOGLE_CLIENT_EMAIL;
    let key = process.env.GOOGLE_PRIVATE_KEY;
    if (key.startsWith('"') && key.endsWith('"')) key = key.slice(1, -1);
    const formattedKey = key.replace(/\\n/g, '\n');

    const auth = new google.auth.JWT({
      email,
      key: formattedKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive.readonly'],
    });

    const drive = google.drive({ version: 'v3', auth });
    
    // First get the folder
    const res = await drive.files.list({
      q: `'${process.env.DRIVE_FOLDER_ID}' in parents and trashed = false`,
    });
    
    const orderFile = res.data.files.find(f => f.name.includes('Order'));
    console.log("Order File ID:", orderFile.id);

    const sheets = google.sheets({ version: 'v4', auth });
    console.log("Fetching actual sheet content...");
    const metadata = await sheets.spreadsheets.get({ spreadsheetId: orderFile.id });
    console.log("Successfully fetched sheet metadata!");
  } catch (e: any) {
    console.error("FAILED:", e.message);
  }
}
test();
