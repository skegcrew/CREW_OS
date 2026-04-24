import 'dotenv/config';
import { google } from 'googleapis';

async function test() {
  try {
    const email = process.env.GOOGLE_CLIENT_EMAIL;
    let key = process.env.GOOGLE_PRIVATE_KEY;
    if (key.startsWith('"')) key = key.slice(1, -1);
    const auth = new google.auth.JWT({ email, key: key.replace(/\\n/g, '\n'), scopes: ['https://www.googleapis.com/auth/drive.readonly'] });
    const drive = google.drive({ version: 'v3', auth });
    await drive.files.list({
      q: `'invalid_folder_testing' in parents`,
    });
  } catch (e: any) {
    console.log("EXACT ERROR:", e.message);
  }
}
test();
