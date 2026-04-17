// test-upload.js — Tests the resume upload endpoint
// Run: node test-upload.js

const fs   = require("fs");
const http = require("http");
const path = require("path");

// Create a tiny test file
const testFile = path.join(__dirname, "test_resume.pdf");
fs.writeFileSync(testFile, "%PDF-1.4 test resume content for upload verification");

// Build multipart/form-data manually (no external deps)
const boundary = "----FormBoundary" + Date.now();
const CRLF = "\r\n";

const fields = [
  // Text field: user_id
  `--${boundary}${CRLF}` +
  `Content-Disposition: form-data; name="user_id"${CRLF}${CRLF}` +
  `1`,
];

const fileContent = fs.readFileSync(testFile);
const fileHeader  =
  `--${boundary}${CRLF}` +
  `Content-Disposition: form-data; name="resume"; filename="test_resume.pdf"${CRLF}` +
  `Content-Type: application/pdf${CRLF}${CRLF}`;

const closing = `${CRLF}--${boundary}--`;

const body = Buffer.concat([
  Buffer.from(fields.join(CRLF + CRLF) + CRLF + CRLF),
  Buffer.from(fileHeader),
  fileContent,
  Buffer.from(closing),
]);

const options = {
  hostname: "localhost",
  port: 5000,
  path: "/api/resume/upload",
  method: "POST",
  headers: {
    "Content-Type": `multipart/form-data; boundary=${boundary}`,
    "Content-Length": body.length,
  },
};

console.log("\n🧪 Testing POST /api/resume/upload...\n");

const req = http.request(options, (res) => {
  let data = "";
  res.on("data", d => data += d);
  res.on("end", () => {
    console.log("HTTP Status:", res.statusCode);
    try {
      const parsed = JSON.parse(data);
      console.log("Response:", JSON.stringify(parsed, null, 2));
      if (parsed.success) {
        console.log("\n✅ UPLOAD WORKS! Resume saved to DB and disk.");
      } else {
        console.log("\n❌ Upload failed:", parsed.error);
      }
    } catch (e) {
      console.log("Raw response:", data);
    }
    // Cleanup test file
    if (fs.existsSync(testFile)) fs.unlinkSync(testFile);
    process.exit(0);
  });
});

req.on("error", e => {
  console.error("❌ Request error:", e.message);
  console.error("Is the server running? Run: node server.js");
  if (fs.existsSync(testFile)) fs.unlinkSync(testFile);
  process.exit(1);
});

req.write(body);
req.end();
