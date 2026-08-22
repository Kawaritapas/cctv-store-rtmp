const http = require("http");

const PORT = 8080;
const VALID_TOKEN = process.env.CCTV_RTMP_TOKEN;

if (!VALID_TOKEN) {
    throw new Error("CCTV_RTMP_TOKEN is not set");
}

const server = http.createServer((req, res) => {
    if (req.method !== "POST" || req.url !== "/auth") {
        res.writeHead(404);
        return res.end();
    }

    let body = "";

    req.on("data", chunk => {
        body += chunk;
    });

    req.on("end", () => {
        const params = new URLSearchParams(body);

        const token = params.get("token");
        if (!token || token !== VALID_TOKEN) {
            console.log("RTMP authentication failed");
            res.writeHead(403);
            return res.end("Forbidden");
        }

        console.log("RTMP authentication successful");

        res.writeHead(200);
        res.end("OK");
    });
});

server.listen(PORT, "127.0.0.1", () => {
    console.log(`RTMP auth listening on 127.0.0.1:${PORT}`);
});
