import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SPREADSHEET_ID = "1FIudGOB0gVPloeMK66ug3LWvvBxzLqoGmIJXnpv39ts";

interface Business {
  id: string;
  label: string;
  masterWebhookId: string;
}

interface MasterWebhook {
  id: string;
  name: string;
  url: string;
}

interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  role: "master" | "user";
  businessAccess: string[]; // Array of business IDs
  profilePicture?: string;
}

async function getAccessToken(): Promise<string> {
  const credentialsJson = Deno.env.get("GOOGLE_SHEETS_CREDENTIALS");

  if (!credentialsJson) {
    throw new Error("GOOGLE_SHEETS_CREDENTIALS secret is not configured");
  }

  let serviceAccountKey;
  try {
    serviceAccountKey = JSON.parse(credentialsJson);
  } catch (e) {
    throw new Error("GOOGLE_SHEETS_CREDENTIALS is not valid JSON. Please ensure you've pasted the entire service account key file content.");
  }

  if (!serviceAccountKey.private_key || !serviceAccountKey.client_email) {
    throw new Error("GOOGLE_SHEETS_CREDENTIALS is missing required fields (private_key or client_email). Please use a Service Account JSON key, not an OAuth client secret.");
  }

  console.log("Using service account:", serviceAccountKey.client_email);

  const header = {
    alg: "RS256",
    typ: "JWT",
  };

  const now = Math.floor(Date.now() / 1000);
  const claim = {
    iss: serviceAccountKey.client_email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  const encoder = new TextEncoder();
  const headerB64 = btoa(JSON.stringify(header)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const claimB64 = btoa(JSON.stringify(claim)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const signatureInput = encoder.encode(`${headerB64}.${claimB64}`);

  // Import the private key
  const pemContents = serviceAccountKey.private_key
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replace(/\n/g, "");
  const binaryKey = Uint8Array.from(atob(pemContents), (c) => c.charCodeAt(0));

  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    binaryKey,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cryptoKey, signatureInput);
  const signatureB64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  const jwt = `${headerB64}.${claimB64}.${signatureB64}`;

  // Exchange JWT for access token
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  const tokenData = await tokenResponse.json();
  console.log("Token response status:", tokenResponse.status);

  if (!tokenData.access_token) {
    console.error("Failed to get access token:", tokenData);
    throw new Error("Failed to get access token");
  }

  return tokenData.access_token;
}

async function getSheetData(accessToken: string, range: string): Promise<string[][]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}`;
  console.log("Fetching sheet data from:", range);

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Failed to fetch sheet data:", error);
    throw new Error(`Failed to fetch sheet data: ${error}`);
  }

  const data = await response.json();
  return data.values || [];
}

async function updateSheetData(accessToken: string, range: string, values: string[][]): Promise<void> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}?valueInputOption=RAW`;
  console.log("Updating sheet data at:", range);

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Failed to update sheet data:", error);
    throw new Error(`Failed to update sheet data: ${error}`);
  }
}

async function appendSheetData(accessToken: string, range: string, values: string[][]): Promise<void> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  console.log("Appending sheet data at:", range);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Failed to append sheet data:", error);
    throw new Error(`Failed to append sheet data: ${error}`);
  }
}

async function clearAndUpdateSheet(accessToken: string, sheetName: string, values: string[][]): Promise<void> {
  // Clear existing data
  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(sheetName)}:clear`;
  await fetch(clearUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  // Update with new data
  if (values.length > 0) {
    await updateSheetData(accessToken, `${sheetName}!A1`, values);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, data } = await req.json();
    console.log("Action:", action, "Data:", JSON.stringify(data));

    const accessToken = await getAccessToken();

    switch (action) {
      case "getBusinesses": {
        const rows = await getSheetData(accessToken, "Businesses!A2:C");
        const businesses: Business[] = rows.map((row, index) => ({
          id: row[0] || `business_${index}`,
          label: row[1] || "",
          masterWebhookId: row[2] || "",
        })).filter(b => b.label); // Removed filter logic for url since masterWebhookId might be empty temporarily? Or should we enforce it? Let's keep it optional in filter but mandatory in practice.
        console.log("Fetched businesses:", businesses.length);
        return new Response(JSON.stringify({ businesses }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "saveBusinesses": {
        const businesses: Business[] = data.businesses;
        const values = [
          ["ID", "Business Name", "Master Webhook ID"],
          ...businesses.map((b) => [b.id, b.label, b.masterWebhookId]),
        ];
        await clearAndUpdateSheet(accessToken, "Businesses", values);
        console.log("Saved businesses:", businesses.length);
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "getMasterWebhooks": {
        const rows = await getSheetData(accessToken, "MasterWebhooks!A2:C");
        const masterWebhooks: MasterWebhook[] = rows.map((row, index) => ({
          id: row[0] || `webhook_${index}`,
          name: row[1] || "",
          url: row[2] || "",
        })).filter(w => w.name && w.url);
        console.log("Fetched master webhooks:", masterWebhooks.length);
        return new Response(JSON.stringify({ masterWebhooks }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "saveMasterWebhooks": {
        const masterWebhooks: MasterWebhook[] = data.masterWebhooks;
        const values = [
          ["ID", "Name", "URL"],
          ...masterWebhooks.map((w) => [w.id, w.name, w.url]),
        ];
        await clearAndUpdateSheet(accessToken, "MasterWebhooks", values);
        console.log("Saved master webhooks:", masterWebhooks.length);
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "getUsers": {
        const rows = await getSheetData(accessToken, "Users!A2:G");
        const users: User[] = rows.map((row, index) => ({
          id: row[0] || `user_${index}`,
          username: row[1] || "",
          password: row[2] || "",
          role: (row[3] as "master" | "user") || "user",
          businessAccess: row[4] ? row[4].split(",").map(s => s.trim()) : [],
          email: row[5] || "",
          profilePicture: row[6] || undefined,
        })).filter(u => u.username && u.password);
        console.log("Fetched users:", users.length);
        return new Response(JSON.stringify({ users }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "saveUsers": {
        const users: User[] = data.users;
        const values = [
          ["ID", "Username", "Password", "Role", "Business Access", "Email", "Profile Picture"],
          ...users.map((u) => [u.id, u.username, u.password, u.role, u.businessAccess.join(","), u.email || "", u.profilePicture || ""]),
        ];
        await clearAndUpdateSheet(accessToken, "Users", values);
        console.log("Saved users:", users.length);
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "validateLogin": {
        const { username, password } = data;
        const rows = await getSheetData(accessToken, "Users!A2:G");
        const user = rows.find((row) => row[1] === username && row[2] === password);

        if (user) {
          const userData: User = {
            id: user[0],
            username: user[1],
            password: user[2],
            role: user[3] as "master" | "user",
            businessAccess: user[4] ? user[4].split(",").map(s => s.trim()) : [],
            email: user[5] || "",
            profilePicture: user[6] || undefined,
          };
          console.log("Login successful for:", username);
          return new Response(JSON.stringify({ valid: true, user: userData }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        console.log("Login failed for:", username);
        return new Response(JSON.stringify({ valid: false }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        return new Response(JSON.stringify({ error: "Unknown action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (error) {
    console.error("Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
