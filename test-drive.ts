import 'dotenv/config';
import { google } from 'googleapis';

async function test() {
  try {
    const email = process.env.GOOGLE_CLIENT_EMAIL;
    let key = process.env.GOOGLE_PRIVATE_KEY;
    console.log("Email:", email);
    console.log("Folder ID:", process.env.DRIVE_FOLDER_ID);
    if (!key) throw new Error("No key!");
    if (key.startsWith('"') && key.endsWith('"')) key = key.slice(1, -1);
    const formattedKey = key.replace(/\\n/g, '\n');

    const auth = new google.auth.JWT({
      email,
      key: formattedKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive.readonly'],
    });

    const drive = google.drive({ version: 'v3', auth });
    console.log("Fetching folder...");
    const res = await drive.files.list({
      q: `'${process.env.DRIVE_FOLDER_ID}' in parents and trashed = false`,
    });
    console.log("Success! Found files:", res.data.files.map(f => f.name));
  } catch (e: any) {
    console.error("FAILED:", e.message);
  }
}
test();
