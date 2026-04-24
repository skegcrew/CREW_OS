import 'dotenv/config';
import { google } from 'googleapis';

async function test() {
  try {
    const email = process.env.GOOGLE_CLIENT_EMAIL;
    let key = process.env.GOOGLE_PRIVATE_KEY;
    if (key.startsWith('"')) key = key.slice(1, -1);
    const auth = new google.auth.JWT({ email, key: key.replace(/\\n/g, '\n'), scopes: ['https://www.googleapis.com/auth/drive.readonly'] });
    const drive = google.drive({ version: 'v3', auth });
    
    const root = await drive.files.list({
      q: `'${process.env.DRIVE_FOLDER_ID}' in parents and trashed = false`,
      fields: 'files(id, name, mimeType)'
    });
    
    console.log("Root files:", root.data.files);
    
    const preshow = root.data.files.find(f => f.name.includes('Preshow'));
    if (preshow) {
       console.log("Testing child folder query for:", preshow.id);
       const child = await drive.files.list({
          q: `'${preshow.id}' in parents`,
       });
       console.log("Successfully fetched child!", child.data.files?.length, "items");
    } else {
       console.log("Preshow not found in root files");
    }
    
  } catch (e: any) {
    console.log("EXACT ERROR:", e.message);
  }
}
test();
