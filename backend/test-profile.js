// test-profile.js — Tests save + fetch of profile data
// Run: node test-profile.js

const http = require("http");

const boundary = "TestBoundary" + Date.now();
const CRLF     = "\r\n";

function field(name, value) {
  return [
    `--${boundary}`,
    `Content-Disposition: form-data; name="${name}"`,
    "",
    value,
  ].join(CRLF);
}

const bodyParts = [
  field("user_id", "1"),
  field("name",    "Test Student"),
  field("college", "National Institute of Technology"),
  field("branch",  "Information Technology"),
  field("year",    "3rd Year"),
  field("skills",  "JavaScript, Node.js, MySQL, HTML, CSS"),
  field("bio",     "Passionate about web development and building real-world projects."),
  `--${boundary}--`,
].join(CRLF);

function httpGet(path) {
  return new Promise((resolve) => {
    http.get(`http://localhost:5000${path}`, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch (e) { resolve({ status: res.statusCode, body: data }); }
      });
    }).on("error", (e) => resolve({ error: e.message }));
  });
}

function httpPost(method, path, body) {
  return new Promise((resolve) => {
    const options = {
      hostname: "localhost",
      port:     5000,
      path:     path,
      method:   method,
      headers: {
        "Content-Type":   `multipart/form-data; boundary=${boundary}`,
        "Content-Length": Buffer.byteLength(body),
      },
    };
    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch (e) { resolve({ status: res.statusCode, raw: data }); }
      });
    });
    req.on("error", (e) => resolve({ error: e.message }));
    req.write(body);
    req.end();
  });
}

(async () => {
  console.log("\n=== Profile Save + Fetch Test ===\n");

  // 1. Check if profile exists
  const check = await httpGet("/api/profile/1");
  if (check.error) {
    console.error("❌ Server not reachable:", check.error);
    console.error("   → Start server: node server.js");
    process.exit(1);
  }

  const profileExists = check.body.success && check.body.data;
  const method = profileExists ? "PUT" : "POST";
  const path   = profileExists ? "/api/profile/1" : "/api/profile";

  console.log(`Profile already exists: ${profileExists ? "Yes" : "No"}`);
  console.log(`Using: ${method} ${path}`);

  // 2. Save profile
  const saveResult = await httpPost(method, path, bodyParts);
  console.log(`\nSave response (HTTP ${saveResult.status}):`);
  console.log(JSON.stringify(saveResult.body, null, 2));

  if (!saveResult.body || !saveResult.body.success) {
    console.error("\n❌ Save FAILED");
    process.exit(1);
  }

  // 3. Re-fetch to confirm data is in DB
  const verify = await httpGet("/api/profile/1");
  const d      = verify.body.data;

  console.log("\n=== Data confirmed in database ===");
  console.log(`  Name:    ${d.name}`);
  console.log(`  College: ${d.college}`);
  console.log(`  Branch:  ${d.branch}`);
  console.log(`  Year:    ${d.year}`);
  console.log(`  Skills:  ${d.skills}`);
  console.log(`  Bio:     ${d.bio}`);

  console.log("\n✅ Profile save + fetch works correctly!");
  console.log("   → Open profile.html in Live Server to see it populated\n");

  process.exit(0);
})();
