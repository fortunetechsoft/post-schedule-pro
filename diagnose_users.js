const { google } = require('googleapis');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, 'server', '.env') });

const SPREADSHEET_ID = '1iecqlMHAAvg7KxnGlIc1sUwVOFcpYZtaXCDYYsKc78U';

async function checkUsers() {
    try {
        const auth = new google.auth.GoogleAuth({
            keyFile: path.join(__dirname, 'server', 'service-account.json'),
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const client = await auth.getClient();
        const sheets = google.sheets({ version: 'v4', auth: client });

        console.log("Fetching all rows from Users sheet...");
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: 'Users!A1:Z',
        });

        const rows = response.data.values || [];
        console.log("Rows found:", rows.length);
        rows.forEach((row, i) => {
            console.log(`Row ${i}:`, JSON.stringify(row));
        });

    } catch (error) {
        console.error("ERROR:", error.message);
    }
}

checkUsers();
