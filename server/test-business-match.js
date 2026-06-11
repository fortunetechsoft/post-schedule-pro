const { google } = require('googleapis');
const fs = require('fs');

// Both spreadsheets
const MAIN_SPREADSHEET_ID = '1iecqlMHAAvg7KxnGlIc1sUwVOFcpYZtaXCDYYsKc78U';
const SCHEDULED_POSTS_SPREADSHEET_ID = '1xKWdv8a2h0xRKWVMxMKxsM33fGCksAxGwpGxitBBgDc';

const getAuthClient = async () => {
    const auth = new google.auth.GoogleAuth({
        keyFile: './service-account.json',
        scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });
    return await auth.getClient();
};

const main = async () => {
    let output = '';
    const log = (msg) => {
        output += msg + '\n';
        console.log(msg);
    };

    try {
        const auth = await getAuthClient();
        const sheets = google.sheets({ version: 'v4', auth });

        // Get businesses from MAIN spreadsheet
        log('=== BUSINESSES FROM MAIN SPREADSHEET ===\n');
        const businessResponse = await sheets.spreadsheets.values.get({
            spreadsheetId: MAIN_SPREADSHEET_ID,
            range: 'Businesses!A2:H',
        });

        const businesses = businessResponse.data.values || [];
        log(`Found ${businesses.length} businesses:\n`);
        businesses.forEach((row, i) => {
            log(`  ${i + 1}. ID: "${row[0]}" | Label: "${row[1]}" | SheetName: "${row[7] || '(not configured)'}"`);
        });

        // Get sheet tabs from SCHEDULED POSTS spreadsheet
        log('\n=== SHEET TABS IN SCHEDULED POSTS SPREADSHEET ===\n');
        const meta = await sheets.spreadsheets.get({
            spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID
        });

        const sheetTabs = meta.data.sheets.map(s => s.properties.title);
        log('Sheet tabs:');
        sheetTabs.forEach((tab, i) => {
            log(`  ${i + 1}. "${tab}"`);
        });

        // Check matches
        log('\n=== MATCHING ANALYSIS ===\n');
        businesses.forEach((row, i) => {
            const label = row[1];
            const sheetName = row[7] || label; // Use label if sheetName not configured
            const matchInTabs = sheetTabs.find(tab => tab === sheetName);
            if (matchInTabs) {
                log(`✅ "${label}" -> matches tab "${matchInTabs}"`);
            } else {
                log(`❌ "${label}" -> NO MATCH for "${sheetName}" in scheduled posts tabs`);
            }
        });

    } catch (error) {
        log('Error: ' + error.message);
    }

    // Write output to file
    fs.writeFileSync('business-match-analysis.txt', output);
    console.log('\n\nOutput written to business-match-analysis.txt');
};

main();
