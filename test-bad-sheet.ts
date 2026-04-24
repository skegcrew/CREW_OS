import 'dotenv/config';
import { google } from 'googleapis';

async function test() {
  try {
    const email = process.env.GOOGLE_CLIENT_EMAIL;
    let key = process.env.GOOGLE_PRIVATE_KEY;
    if (key.startsWith('"')) key = key.slice(1, -1);
    const auth = new google.auth.JWT({ email, key: key.replace(/\\n/g, '\n'), scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
    const sheets = google.sheets({ version: 'v4', auth });
    await sheets.spreadsheets.get({ spreadsheetId: 'invalid_id_testing' });
  } catch (e: any) {
    console.log("EXACT ERROR:", e.message);
  }
}
test();
