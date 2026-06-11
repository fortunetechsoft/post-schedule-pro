const { google } = require('googleapis');
const dotenv = require('dotenv');

dotenv.config();

const SPREADSHEET_ID = '1iecqlMHAAvg7KxnGlIc1sUwVOFcpYZtaXCDYYsKc78U';

async function testConnection() {
    try {
        console.log("Reading Service Account...");
        const auth = new google.auth.GoogleAuth({
            keyFile: './service-account.json',
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const client = await auth.getClient();
        const sheets = google.sheets({ version: 'v4', auth: client });

        console.log("Fetching Sheets...");
        const response = await sheets.spreadsheets.get({
            spreadsheetId: SPREADSHEET_ID,
        });

        console.log("--- FOUND SHEETS ---");
        response.data.sheets.forEach(sheet => {
            console.log(`SHEET: "${sheet.properties.title}"`);
        });
        console.log("--------------------");

    } catch (error) {
        console.error("ERROR:", error.message);
    }
}

testConnection();
