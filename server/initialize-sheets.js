const { google } = require('googleapis');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const SPREADSHEET_ID = '1iecqlMHAAvg7KxnGlIc1sUwVOFcpYZtaXCDYYsKc78U';

async function initializeSheets() {
    try {
        console.log("Initializing Google Sheets with headers...");

        const auth = new google.auth.GoogleAuth({
            keyFile: path.join(__dirname, 'service-account.json'),
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const client = await auth.getClient();
        const sheets = google.sheets({ version: 'v4', auth: client });

        // Initialize Users sheet
        console.log("\n1. Initializing Users sheet...");
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: 'Users!A1:H1',
            valueInputOption: 'RAW',
            resource: {
                values: [['ID', 'Username', 'Email', 'Password', 'Role', 'Business Access', 'Hashtag Access', 'Profile Picture']]
            },
        });
        console.log("   ✓ Users header added");

        // Initialize Businesses sheet
        console.log("\n2. Initializing Businesses sheet...");
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: 'Businesses!A1:C1',
            valueInputOption: 'RAW',
            resource: {
                values: [['ID', 'Business Name', 'Master Webhook ID']]
            },
        });
        console.log("   ✓ Businesses header added");

        // Initialize MasterWebhooks sheet
        console.log("\n3. Initializing MasterWebhooks sheet...");
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: 'MasterWebhooks!A1:C1',
            valueInputOption: 'RAW',
            resource: {
                values: [['ID', 'Name', 'URL']]
            },
        });
        console.log("   ✓ MasterWebhooks header added");

        // Add a default master user
        console.log("\n4. Adding default master user...");
        await sheets.spreadsheets.values.append({
            spreadsheetId: SPREADSHEET_ID,
            range: 'Users!A2',
            valueInputOption: 'RAW',
            resource: {
                values: [['user_1', 'admin', 'admin@example.com', 'admin123', 'master', '[]', 'true', '']]
            },
        });
        console.log("   ✓ Master user added (username: admin, password: admin123)");

        console.log("\n✅ ALL SHEETS INITIALIZED SUCCESSFULLY!");
        console.log("\nYou can now:");
        console.log("1. Login with: admin / admin123");
        console.log("2. Add Master Webhooks");
        console.log("3. Add Businesses");
        console.log("4. Add more Users");

    } catch (error) {
        console.error("ERROR:", error.message);
    }
}

initializeSheets();
