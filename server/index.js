const express = require('express');
const cors = require('cors');
const { google } = require('googleapis');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Configuration
const SPREADSHEET_ID = '1iecqlMHAAvg7KxnGlIc1sUwVOFcpYZtaXCDYYsKc78U';
// Scheduled Posts Spreadsheet (separate sheet for calendar data)
const SCHEDULED_POSTS_SPREADSHEET_ID = '1xKWdv8a2h0xRKWVMxMKxsM33fGCksAxGwpGxitBBgDc';
const fs = require('fs');

const multer = require('multer');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Configure Multer for file storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Check for upload type header
        const uploadType = req.headers['x-upload-type'];
        const businessName = req.headers['x-business-name']; // Legacy/Fallback

        let dest = uploadDir;

        if (uploadType === 'user') {
            dest = path.join(uploadDir, 'users');
        } else if (uploadType === 'business') {
            dest = path.join(uploadDir, 'businesses');
        } else if (businessName) {
            // Fallback to old behavior if needed, or just put in businesses
            const safeName = businessName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
            dest = path.join(uploadDir, safeName);
        }

        // Create folder if it doesn't exist
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }

        cb(null, dest);
    },
    filename: function (req, file, cb) {
        // Create unique filename: timestamp-random.ext
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Serve static files from uploads directory
app.use('/uploads', express.static(uploadDir));

// Serve React Frontend (dist)
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

// File Upload Endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    // Construct URL based on where the file was saved
    // req.file.path gives full system path, we need relative to uploadDir
    const relativePath = path.relative(uploadDir, req.file.path).replace(/\\/g, '/');

    // Return the URL to access the file
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${relativePath}`;
    res.json({ url: fileUrl });
});

// Authentication
const getAuthClient = async () => {
    try {
        const auth = new google.auth.GoogleAuth({
            keyFile: path.join(__dirname, 'service-account.json'),
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        return await auth.getClient();
    } catch (error) {
        console.error("Error creating auth client:", error);
        throw new Error("Failed to authenticate with Google Sheets");
    }
};

// Helper Functions
const findSheetName = async (auth, pattern) => {
    const sheets = google.sheets({ version: 'v4', auth });
    try {
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
        const sheet = meta.data.sheets.find(s => pattern.test(s.properties.title));
        return sheet ? sheet.properties.title : null;
    } catch (error) {
        console.error("Error finding sheet name:", error);
        return null;
    }
};

const getSheetData = async (auth, range) => {
    const sheets = google.sheets({ version: 'v4', auth });
    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range,
        });
        return response.data.values || [];
    } catch (error) {
        console.error(`Error fetching data from ${range}:`, error);
        throw error;
    }
};

const updateSheetData = async (auth, range, values) => {
    const sheets = google.sheets({ version: 'v4', auth });
    try {
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range,
            valueInputOption: 'RAW',
            resource: { values },
        });
    } catch (error) {
        console.error(`Error updating data at ${range}:`, error);
        throw error;
    }
};

const clearSheet = async (auth, sheetName) => {
    const sheets = google.sheets({ version: 'v4', auth });
    try {
        await sheets.spreadsheets.values.clear({
            spreadsheetId: SPREADSHEET_ID,
            range: sheetName,
        });
    } catch (error) {
        console.error(`Error clearing sheet ${sheetName}:`, error);
        throw error;
    }
};

// Helper to ensure sheet exists
const ensureSheetExists = async (auth, sheetTitle) => {
    const sheets = google.sheets({ version: 'v4', auth });
    try {
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
        const exists = meta.data.sheets.some(s => s.properties.title === sheetTitle);

        if (!exists) {
            await sheets.spreadsheets.batchUpdate({
                spreadsheetId: SPREADSHEET_ID,
                resource: {
                    requests: [{
                        addSheet: {
                            properties: { title: sheetTitle }
                        }
                    }]
                }
            });
            console.log(`Created new sheet: ${sheetTitle}`);
        }
    } catch (error) {
        console.error(`Error ensuring sheet ${sheetTitle} exists:`, error);
        // Don't throw, try to proceed, maybe it exists but we lack read permission for meta (unlikely)
    }
};

// Main Sync Endpoint
app.post('/api/sync', async (req, res) => {
    const { action, data } = req.body;
    console.log('Action received:', action);

    try {
        const auth = await getAuthClient();

        switch (action) {
            case 'getBusinesses': {
                const rows = await getSheetData(auth, 'Businesses!A2:H');
                const businesses = rows.map((row, index) => ({
                    id: row[0] || `business_${index}`,
                    label: row[1] || '',
                    masterWebhookId: row[2] || '',
                    hashtags: row[3] || '', // Column D
                    locationId: row[4] || '', // Column E
                    accountId: row[5] || '', // Column F
                    // Column G is Account Name (computed)
                    sheetName: row[7] || '', // Column H - Sheet name in Scheduled Posts spreadsheet
                })).filter(b => b.label);

                res.json({ businesses });
                break;
            }

            case 'getMasterWebhooks': {
                await ensureSheetExists(auth, 'MasterWebhooks');
                const rows = await getSheetData(auth, 'MasterWebhooks!A2:C');
                const masterWebhooks = rows.map((row) => ({
                    id: row[0] || '',
                    name: row[1] || '',
                    url: row[2] || '',
                })).filter(mw => mw.id);

                res.json({ masterWebhooks });
                break;
            }

            case 'saveMasterWebhooks': {
                const masterWebhooks = data.masterWebhooks;
                await ensureSheetExists(auth, 'MasterWebhooks');

                const values = [
                    ['ID', 'Name', 'URL'],
                    ...masterWebhooks.map(mw => [mw.id, mw.name, mw.url]),
                ];

                await clearSheet(auth, 'MasterWebhooks');
                await updateSheetData(auth, 'MasterWebhooks!A1', values);

                res.json({ success: true });
                break;
            }

            // ... existing code ...

            case 'saveBusinesses': {
                const businesses = data.businesses;

                // Fetch accounts to map ID -> Name for the spreadsheet display
                let accountMap = new Map();
                try {
                    // Re-use logic to get accounts, or better, just fetch them raw
                    // Ideally we should pass accounts from frontend to avoid extra API call, 
                    // but reading from sheet is source-of-truth.
                    // However, we might be inside a race condition if accounts are new.
                    // Let's rely on what's in the Accounts sheet.
                    await ensureSheetExists(auth, 'Accounts');
                    const accRows = await getSheetData(auth, 'Accounts!A2:C');
                    accRows.forEach(row => {
                        // row[2] is Custom ID ("ACC-123"), row[1] is Name ("Client A")
                        if (row[2]) accountMap.set(row[2], row[1]);
                    });
                } catch (e) {
                    console.error("Failed to map accounts for businesses sheet", e);
                }

                const values = [
                    ['ID', 'Business Name', 'Master Webhook ID', 'Hashtags', 'Location ID', 'Account ID', 'Account Name', 'Sheet Name'],
                    ...businesses.map(b => [
                        b.id,
                        b.label,
                        b.masterWebhookId,
                        b.hashtags || '',
                        b.locationId || '',
                        b.accountId || '',
                        accountMap.get(b.accountId) || '', // Column G: Account Name
                        b.sheetName || '' // Column H: Sheet Name for Scheduled Posts
                    ]),
                ];

                await clearSheet(auth, 'Businesses');
                await updateSheetData(auth, 'Businesses!A1', values);

                res.json({ success: true });
                break;
            }

            // ... other cases ...

            case 'getAccounts': {
                await ensureSheetExists(auth, 'Accounts');
                const rows = await getSheetData(auth, 'Accounts!A2:C');
                const accounts = rows.map((row) => ({
                    id: row[0] || '',
                    name: row[1] || '',
                    customId: row[2] || '',
                })).filter(a => a.id); // Filter out empty rows

                res.json({ accounts });
                break;
            }

            case 'saveAccounts': {
                console.log('Processing saveAccounts...');
                await ensureSheetExists(auth, 'Accounts');
                const accounts = data.accounts;
                console.log(`Received ${accounts.length} accounts to save:`, JSON.stringify(accounts, null, 2));

                const values = [
                    ['ID', 'Name', 'Custom Account ID'],
                    ...accounts.map(a => [a.id, a.name, a.customId]),
                ];

                await clearSheet(auth, 'Accounts');
                await updateSheetData(auth, 'Accounts!A1', values);

                res.json({ success: true });
                break;
            }

            case 'getUsers': {
                console.log('Fetching users from sheet...');
                await ensureSheetExists(auth, 'Users');
                const rows = await getSheetData(auth, 'Users!A2:H');
                console.log(`Found ${rows.length} rows in Users sheet`);

                const users = rows.map((row) => {
                    try {
                        return {
                            id: row[0] || '',
                            username: row[1] || '',
                            email: row[2] || '',
                            password: row[3] || '',
                            role: row[4] || 'user',
                            businessAccess: row[5] ? JSON.parse(row[5]) : [],
                            hashtagAccess: row[6] === 'true',
                            profilePicture: row[7] || undefined,
                        };
                    } catch (e) {
                        console.error('Error parsing user row:', row, e.message);
                        return null;
                    }
                }).filter(u => u && u.id);

                console.log(`Successfully mapped ${users.length} users`);
                res.json({ users });
                break;
            }

            case 'saveUsers': {
                const users = data.users;
                await ensureSheetExists(auth, 'Users');

                const values = [
                    ['ID', 'Username', 'Email', 'Password', 'Role', 'Business Access', 'Hashtag Access', 'Profile Picture'],
                    ...users.map(u => [
                        u.id,
                        u.username,
                        u.email,
                        u.password,
                        u.role,
                        JSON.stringify(u.businessAccess),
                        u.hashtagAccess ? 'true' : 'false',
                        u.profilePicture || ''
                    ]),
                ];

                await clearSheet(auth, 'Users');
                await updateSheetData(auth, 'Users!A1', values);

                res.json({ success: true });
                break;
            }

            // ===== SCHEDULED POSTS (Calendar) =====
            case 'getScheduledPosts': {
                // data.sheetNames is an array of sheet names to fetch from
                const sheetNames = data.sheetNames || [];
                const allPosts = [];

                const scheduledSheets = google.sheets({ version: 'v4', auth });

                for (const sheetName of sheetNames) {
                    try {
                        const response = await scheduledSheets.spreadsheets.values.get({
                            spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID,
                            range: `'${sheetName}'!A2:G`,
                        });

                        const rows = response.data.values || [];
                        const posts = rows.map((row, index) => ({
                            id: `${sheetName}_${row[0] || index}`, // Unique ID: sheetName_sno
                            sno: row[0] || '',
                            postText: row[1] || '',
                            imageUrl: row[2] || '',
                            postingDate: row[3] || '',
                            postingTime: row[4] || '',
                            status: row[5] || '',
                            postedUrl: row[6] || '',
                            sheetName: sheetName, // Track which sheet this came from
                        })).filter(p => p.sno); // Filter out empty rows

                        allPosts.push(...posts);
                    } catch (err) {
                        console.error(`Error fetching sheet ${sheetName}:`, err.message);
                        // Continue with other sheets even if one fails
                    }
                }

                res.json({ posts: allPosts });
                break;
            }

            case 'updateScheduledPost': {
                // data: { sheetName, sno, postText, imageUrl, postingDate, postingTime }
                const { sheetName, sno, postText, imageUrl, postingDate, postingTime } = data;

                if (!sheetName || !sno) {
                    return res.status(400).json({ error: 'Missing sheetName or sno' });
                }

                const scheduledSheets = google.sheets({ version: 'v4', auth });

                // First, find the row number for this S.no
                const response = await scheduledSheets.spreadsheets.values.get({
                    spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID,
                    range: `'${sheetName}'!A:A`,
                });

                const snoColumn = response.data.values || [];
                let rowIndex = -1;
                for (let i = 1; i < snoColumn.length; i++) { // Start from 1 to skip header
                    if (snoColumn[i] && snoColumn[i][0] === sno) {
                        rowIndex = i + 1; // +1 because sheets are 1-indexed
                        break;
                    }
                }

                if (rowIndex === -1) {
                    return res.status(404).json({ error: `Post with S.no ${sno} not found in ${sheetName}` });
                }

                // Update the row (columns B, C, D, E - post_text, image_url, posting_date, posting_time)
                await scheduledSheets.spreadsheets.values.update({
                    spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID,
                    range: `'${sheetName}'!B${rowIndex}:E${rowIndex}`,
                    valueInputOption: 'RAW',
                    resource: {
                        values: [[postText, imageUrl, postingDate, postingTime]]
                    },
                });

                console.log(`Updated post S.no ${sno} in sheet ${sheetName}`);
                res.json({ success: true });
                break;
            }

            case 'deleteScheduledPost': {
                // data: { sheetName, sno }
                const { sheetName, sno } = data;

                if (!sheetName || !sno) {
                    return res.status(400).json({ error: 'Missing sheetName or sno' });
                }

                const scheduledSheets = google.sheets({ version: 'v4', auth });

                // Find the row number for this S.no
                const response = await scheduledSheets.spreadsheets.values.get({
                    spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID,
                    range: `'${sheetName}'!A:A`,
                });

                const snoColumn = response.data.values || [];
                let rowIndex = -1;
                for (let i = 1; i < snoColumn.length; i++) {
                    if (snoColumn[i] && snoColumn[i][0] === sno) {
                        rowIndex = i + 1;
                        break;
                    }
                }

                if (rowIndex === -1) {
                    return res.status(404).json({ error: `Post with S.no ${sno} not found in ${sheetName}` });
                }

                // Get the sheet ID for batch update
                const meta = await scheduledSheets.spreadsheets.get({
                    spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID,
                });
                const sheet = meta.data.sheets.find(s => s.properties.title === sheetName);
                if (!sheet) {
                    return res.status(404).json({ error: `Sheet ${sheetName} not found` });
                }

                // Delete the row
                await scheduledSheets.spreadsheets.batchUpdate({
                    spreadsheetId: SCHEDULED_POSTS_SPREADSHEET_ID,
                    resource: {
                        requests: [{
                            deleteDimension: {
                                range: {
                                    sheetId: sheet.properties.sheetId,
                                    dimension: 'ROWS',
                                    startIndex: rowIndex - 1, // 0-indexed
                                    endIndex: rowIndex,
                                }
                            }
                        }]
                    }
                });

                console.log(`Deleted post S.no ${sno} from sheet ${sheetName}`);
                res.json({ success: true });
                break;
            }

            default:
                res.status(400).json({ error: 'Unknown action' });
        }
    } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Catch-all handler for any request that doesn't match an API route
// Sends back index.html so React Router can handle the routing
app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
});

// Start Server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
