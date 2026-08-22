const { google } = require("googleapis");

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.GOOGLE_REFRESH_TOKEN;
const DRIVE_FOLDER_ID = process.env.GOOGLE_FOLDER_ID;

const RETENTION_DAYS = 10;
const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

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

const auth = new google.auth.OAuth2(
    CLIENT_ID,
    CLIENT_SECRET
);

auth.setCredentials({
    refresh_token: REFRESH_TOKEN,
});

const drive = google.drive({
    version: "v3",
    auth,
});

async function cleanup() {
    const cutoff = new Date(Date.now() - RETENTION_MS);

    console.log(
        `[CLEANUP] Deleting MP4 files older than ${cutoff.toISOString()}`
    );

    let pageToken = null;
    let deleted = 0;

    do {
        const response = await drive.files.list({
            q: [
                `'${DRIVE_FOLDER_ID}' in parents`,
                "trashed = false",
                "mimeType = 'video/mp4'",
            ].join(" and "),

            fields: "nextPageToken, files(id,name,createdTime,modifiedTime)",
            pageSize: 100,
            pageToken,
        });

        const files = response.data.files || [];

        for (const file of files) {
            const fileDate = new Date(
                file.createdTime || file.modifiedTime
            );

            if (fileDate < cutoff) {
                console.log(
                    `[DELETE] ${file.name} | created ${file.createdTime}`
                );

                await drive.files.delete({
                    fileId: file.id,
                });

                deleted++;
            }
        }

        pageToken = response.data.nextPageToken;
    } while (pageToken);

    console.log(`[CLEANUP] Complete. Deleted ${deleted} file(s).`);
}

cleanup().catch((error) => {
    console.error("[CLEANUP FAILED]");
    console.error(error.message);
    process.exit(1);
});
