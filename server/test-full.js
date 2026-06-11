const { google } = require('googleapis');
const dotenv = require('dotenv');

dotenv.config();

const SPREADSHEET_ID = '1iecqlMHAAvg7KxnGlIc1sUwVOFcpYZtaXCDYYsKc78U';

async function testFull() {
    try {
        console.log("=== FULL DIAGNOSTIC TEST ===");
        console.log("Spreadsheet ID:", SPREADSHEET_ID);

        const auth = new google.auth.GoogleAuth({
            keyFile: './service-account.json',
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const client = await auth.getClient();
        const sheets = google.sheets({ version: 'v4', auth: client });

        // Test 1: List all sheets
        console.log("\n1. Fetching sheet metadata...");
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
        console.log("   Found sheets:");
        meta.data.sheets.forEach(s => console.log(`   - "${s.properties.title}"`));

        // Test 2: Try reading from Users
        console.log("\n2. Reading from Users sheet...");
        try {
            const usersData = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: 'Users!A1:G10',
            });
            console.log(`   Success! Rows found: ${(usersData.data.values || []).length}`);
            if (usersData.data.values && usersData.data.values.length > 0) {
                console.log("   First row:", usersData.data.values[0]);
            }
        } catch (e) {
            console.error("   ERROR:", e.message);
        }

        // Test 3: Try reading from Businesses
        console.log("\n3. Reading from Businesses sheet...");
        try {
            const bizData = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: 'Businesses!A1:C10',
            });
            console.log(`   Success! Rows found: ${(bizData.data.values || []).length}`);
            if (bizData.data.values && bizData.data.values.length > 0) {
                console.log("   First row:", bizData.data.values[0]);
            }
        } catch (e) {
            console.error("   ERROR:", e.message);
        }

        // Test 4: Try reading from MasterWebhooks
        console.log("\n4. Reading from MasterWebhooks sheet...");
        try {
            const webhookData = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: 'MasterWebhooks!A1:C10',
            });
            console.log(`   Success! Rows found: ${(webhookData.data.values || []).length}`);
            if (webhookData.data.values && webhookData.data.values.length > 0) {
                console.log("   First row:", webhookData.data.values[0]);
            }
        } catch (e) {
            console.error("   ERROR:", e.message);
        }

        // Test 5: Try writing test data to Users
        console.log("\n5. Trying to WRITE test data to Users...");
        try {
            await sheets.spreadsheets.values.update({
                spreadsheetId: SPREADSHEET_ID,
                range: 'Users!A1',
                valueInputOption: 'RAW',
                resource: {
                    values: [['ID', 'Username', 'Password', 'Role', 'Business Access', 'Email', 'Profile Picture']]
                },
            });
            console.log("   SUCCESS! Header row written to Users sheet.");
        } catch (e) {
            console.error("   ERROR:", e.message);
        }

        console.log("\n=== TEST COMPLETE ===");

    } catch (error) {
        console.error("FATAL ERROR:", error.message);
    }
}

testFull();
