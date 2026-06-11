const { google } = require('googleapis');
const fs = require('fs');

// Scheduled Posts Spreadsheet ID (extracted from the shared URL)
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

        // Get spreadsheet metadata (all sheet names)
        log('=== SPREADSHEET METADATA ===\n');
        const meta = await sheets.spreadsheets.get({
            spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID
        });

        log('Spreadsheet Title: ' + meta.data.properties.title);
        log('\nSheet Tabs:');
        meta.data.sheets.forEach((sheet, index) => {
            log(`  ${index + 1}. "${sheet.properties.title}" (ID: ${sheet.properties.sheetId})`);
        });

        // Read data from each sheet
        for (const sheet of meta.data.sheets) {
            const sheetName = sheet.properties.title;
            log(`\n=== SHEET: "${sheetName}" ===\n`);

            try {
                const response = await sheets.spreadsheets.values.get({
                    spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID,
                    range: `'${sheetName}'!A1:Z20`, // First 20 rows, columns A-Z
                });

                const rows = response.data.values || [];
                if (rows.length > 0) {
                    log('Headers (Row 1):');
                    const headers = rows[0];
                    headers.forEach((header, idx) => {
                        log(`  Column ${String.fromCharCode(65 + idx)}: "${header}"`);
                    });

                    log(`\nSample Data (${Math.min(rows.length - 1, 5)} rows):`);
                    for (let i = 1; i < Math.min(rows.length, 6); i++) {
                        log(`  Row ${i + 1}: ${JSON.stringify(rows[i])}`);
                    }

                    log(`\nTotal rows in sample: ${rows.length}`);
                } else {
                    log('  (Empty sheet)');
                }
            } catch (err) {
                log(`  Error reading sheet: ${err.message}`);
            }
        }

    } catch (error) {
        log('Error: ' + error.message);
        if (error.message.includes('not found')) {
            log('\n⚠️  The service account does not have access to this spreadsheet.');
            log('Please share the spreadsheet with: antigravity-sheets-bot@n8nfirst-482407.iam.gserviceaccount.com');
        }
    }

    // Write output to file
    fs.writeFileSync('sheet-analysis-output.txt', output);
    console.log('\n\nOutput written to sheet-analysis-output.txt');
};

main();
