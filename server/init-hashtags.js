const { google } = require('googleapis');
const dotenv = require('dotenv');

dotenv.config();

const SPREADSHEET_ID = '1iecqlMHAAvg7KxnGlIc1sUwVOFcpYZtaXCDYYsKc78U';

async function initializeHashtagsColumn() {
    try {
        // Authentication
        const auth = new google.auth.GoogleAuth({
            keyFile: './service-account.json',
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const authClient = await auth.getClient();
        const sheets = google.sheets({ version: 'v4', auth: authClient });

        console.log('Reading current Businesses sheet...');
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: 'Businesses!A1:C',
        });

        const rows = response.data.values || [];

        if (rows.length === 0) {
            console.log('❌ No data found in Businesses sheet');
            return;
        }

        // Add "Hashtags" to header row if not already present
        const headers = rows[0];
        if (headers.length < 4) {
            headers.push('Hashtags');
        }

        // Add empty hashtags column to existing businesses
        const updatedRows = rows.map((row, index) => {
            if (index === 0) return headers; // Header row
            if (row.length < 4) {
                return [...row, '']; // Add empty hashtags column
            }
            return row;
        });

        console.log('Updating Businesses sheet with Hashtags column...');
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: 'Businesses!A1',
            valueInputOption: 'RAW',
            resource: { values: updatedRows },
        });

        console.log('✅ Successfully added Hashtags column to Businesses sheet!');
        console.log('📋 Current businesses can now have hashtags added via the BusinessManagement section');

    } catch (error) {
        console.error('❌ Error initializing hashtags column:', error.message);
    }
}

initializeHashtagsColumn();
