const fs = require("fs");
const path = require("path");
const { google } = require("googleapis");

const CCTV_DIR = "/home/ubuntu/cctv-tmp";

const DRIVE_FOLDER_ID = process.env.GOOGLE_FOLDER_ID;

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.GOOGLE_REFRESH_TOKEN;

const CHECK_INTERVAL = 30 * 1000;
const FILE_STABLE_TIME = 30 * 1000;

if (!CLIENT_ID) {
    throw new Error("GOOGLE_CLIENT_ID is not set");
}

if (!CLIENT_SECRET) {
    throw new Error("GOOGLE_CLIENT_SECRET is not set");
}

if (!REFRESH_TOKEN) {
    throw new Error("GOOGLE_REFRESH_TOKEN is not set");
}

if (!DRIVE_FOLDER_ID) {
    throw new Error("GOOGLE_DRIVE_FOLDER_ID is not set");
}

const oauth2Client = new google.auth.OAuth2(
    CLIENT_ID,
    CLIENT_SECRET
);

oauth2Client.setCredentials({
    refresh_token: REFRESH_TOKEN,
});

const drive = google.drive({
    version: "v3",
    auth: oauth2Client,
});

function getMp4Files() {
    return fs
        .readdirSync(CCTV_DIR)
        .filter((file) => file.toLowerCase().endsWith(".mp4"))
        .map((file) => path.join(CCTV_DIR, file));
}

function isFileStable(filePath) {
    const stat = fs.statSync(filePath);

    return Date.now() - stat.mtimeMs >= FILE_STABLE_TIME;
}

async function uploadFile(filePath) {
    const fileName = path.basename(filePath);

    console.log(`[UPLOAD] ${fileName}`);

    const response = await drive.files.create({
        requestBody: {
            name: fileName,
            parents: [DRIVE_FOLDER_ID],
        },

        media: {
            mimeType: "video/mp4",
            body: fs.createReadStream(filePath),
        },

        fields: "id,name,size",
    });

    console.log(`[SUCCESS] ${fileName}`);
    console.log(`Drive ID: ${response.data.id}`);

    // Delete ONLY after successful Google Drive upload
    fs.unlinkSync(filePath);

    console.log(`[DELETE] ${fileName}`);
}

async function processFiles() {
    const files = getMp4Files();

    for (const filePath of files) {
        const fileName = path.basename(filePath);

        try {
            // Don't touch the file while FFmpeg is still writing it
            if (!isFileStable(filePath)) {
                continue;
            }

            await uploadFile(filePath);
        } catch (error) {
            console.error(`[FAILED] ${fileName}`);
            console.error(error.message);

            // File remains on disk and will be retried
        }
    }
}

async function main() {
    console.log("CCTV Google Drive uploader started");
    console.log(`Watching: ${CCTV_DIR}`);

    await processFiles();

    setInterval(async () => {
        try {
            await processFiles();
        } catch (error) {
            console.error(`[SCAN ERROR] ${error.message}`);
        }
    }, CHECK_INTERVAL);
}

main().catch((error) => {
    console.error("Uploader failed:");
    console.error(error);
    process.exit(1);
});
