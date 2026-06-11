const express = require('express');
const cors = require('cors');
const { google } = require('googleapis');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

dotenv.config();

const app = express();
// Hosting providers usually set PORT env var
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Configuration
const SPREADSHEET_ID = '1iecqlMHAAvg7KxnGlIc1sUwVOFcpYZtaXCDYYsKc78U';

// Ensure uploads directory exists (in ROOT now)
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Configure Multer for file storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Check for business name in header "X-Business-Name"
        const businessName = req.headers['x-business-name'];

        let dest = uploadDir;
        if (businessName) {
            // Sanitize folder name
            const safeName = businessName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
            dest = path.join(uploadDir, safeName);

            // Create business folder if it doesn't exist
            if (!fs.existsSync(dest)) {
                fs.mkdirSync(dest, { recursive: true });
            }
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

// Serve React Frontend (dist) - PATH UPDATED FOR FLAT STRUCTURE
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

// File Upload Endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    // Construct URL based on where the file was saved
    const relativePath = path.relative(uploadDir, req.file.path).replace(/\\/g, '/');

    // Return the URL to access the file
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${relativePath}`;
    res.json({ url: fileUrl });
});

// Authentication
const getAuthClient = async () => {
    try {
        // Path relative to root now
        const auth = new google.auth.GoogleAuth({
            keyFile: path.join(__dirname, 'server', 'service-account.json'),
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

// Main Sync Endpoint
app.post('/api/sync', async (req, res) => {
    const { action, data } = req.body;
    console.log('Action received:', action);

    try {
        const auth = await getAuthClient();

        switch (action) {
            case 'getBusinesses': {
                const rows = await getSheetData(auth, 'Businesses!A2:D');
                const businesses = rows.map((row, index) => ({
                    id: row[0] || `business_${index}`,
                    label: row[1] || '',
                    masterWebhookId: row[2] || '',
                    hashtags: row[3] || '',
                })).filter(b => b.label);

                res.json({ businesses });
                break;
            }

            case 'saveBusinesses': {
                const businesses = data.businesses;
                const values = [
                    ['ID', 'Business Name', 'Master Webhook ID', 'Hashtags'],
                    ...businesses.map(b => [b.id, b.label, b.masterWebhookId, b.hashtags || '']),
                ];

                await clearSheet(auth, 'Businesses');
                await updateSheetData(auth, 'Businesses!A1', values);

                res.json({ success: true });
                break;
            }

            case 'getMasterWebhooks': {
                const sheetName = await findSheetName(auth, /master.*webhook/i) || 'MasterWebhooks';
                const rows = await getSheetData(auth, `${sheetName}!A2:C`);
                const masterWebhooks = rows.map((row, index) => ({
                    id: row[0] || `webhook_${index}`,
                    name: row[1] || '',
                    url: row[2] || '',
                })).filter(w => w.name && w.url);

                res.json({ masterWebhooks });
                break;
            }

            case 'saveMasterWebhooks': {
                const sheetName = await findSheetName(auth, /master.*webhook/i) || 'MasterWebhooks';
                const masterWebhooks = data.masterWebhooks;
                const values = [
                    ['ID', 'Name', 'URL'],
                    ...masterWebhooks.map(w => [w.id, w.name, w.url]),
                ];

                await clearSheet(auth, sheetName);
                await updateSheetData(auth, `${sheetName}!A1`, values);

                res.json({ success: true });
                break;
            }

            case 'getUsers': {
                const rows = await getSheetData(auth, 'Users!A2:G');
                const users = rows.map((row, index) => ({
                    id: row[0] || `user_${index}`,
                    username: row[1] || '',
                    email: row[2] || '',
                    password: row[3] || '',
                    role: row[4] || 'user',
                    businessAccess: row[5] ? row[5].split(',').map(s => s.trim()) : [],
                    profilePicture: row[6] || undefined,
                })).filter(u => u.username && u.password);

                res.json({ users });
                break;
            }

            case 'saveUsers': {
                const users = data.users;
                const values = [
                    ['ID', 'Username', 'Email', 'Password', 'Role', 'Business Access', 'Profile Picture'],
                    ...users.map(u => [
                        u.id,
                        u.username,
                        u.email || '',
                        u.password,
                        u.role,
                        u.businessAccess.join(','),
                        u.profilePicture || ''
                    ]),
                ];

                await clearSheet(auth, 'Users');
                await updateSheetData(auth, 'Users!A1', values);

                res.json({ success: true });
                break;
            }

            case 'validateLogin': {
                const { username, password } = data;
                const rows = await getSheetData(auth, 'Users!A2:G');
                const userRow = rows.find(row =>
                    (row[1] === username || row[2] === username) && row[3] === password
                );

                if (userRow) {
                    const userData = {
                        id: userRow[0],
                        username: userRow[1],
                        email: userRow[2] || '',
                        password: userRow[3],
                        role: userRow[4],
                        businessAccess: userRow[5] ? userRow[5].split(',').map(s => s.trim()) : [],
                        profilePicture: userRow[6] || undefined,
                    };
                    res.json({ valid: true, user: userData });
                } else {
                    res.json({ valid: false });
                }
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
app.use((req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
});

// Start Server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
