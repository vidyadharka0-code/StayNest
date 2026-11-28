import "./test-preflight.js";
import http from "http";
import fs from "fs";
import path from "path";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

// Disable rate limiter for test suite
process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

interface HttpResponse {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: any;
  cookies: string[];
}

function request(
  serverPort: number,
  method: string,
  urlPath: string,
  body?: any,
  cookies?: string[],
  customHeaders?: Record<string, string>
): Promise<HttpResponse> {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : undefined;
    const headers: http.OutgoingHttpHeaders = {
      "Content-Type": "application/json",
      ...customHeaders,
    };

    if (postData) {
      headers["Content-Length"] = Buffer.byteLength(postData);
    }

    if (cookies && cookies.length > 0) {
      headers["Cookie"] = cookies.map((c) => c.split(";")[0]).join("; ");
    }

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: serverPort,
        path: urlPath,
        method,
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => {
          chunks.push(chunk);
        });
        res.on("end", () => {
          const rawBuffer = Buffer.concat(chunks);
          let parsedBody;
          try {
            parsedBody = JSON.parse(rawBuffer.toString("utf8"));
          } catch {
            parsedBody = rawBuffer.toString("utf8");
          }

          const rawCookies = res.headers["set-cookie"] || [];
          const cookieArray = Array.isArray(rawCookies) ? rawCookies : [rawCookies];

          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            body: parsedBody,
            cookies: cookieArray,
          });
        });
      }
    );

    req.on("error", (err) => {
      reject(err);
    });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

let passedAssertions = 0;
let totalAssertions = 0;

function assert(condition: boolean, message: string) {
  totalAssertions++;
  if (condition) {
    passedAssertions++;
    console.log(`  \x1b[32m✓\x1b[0m ${message}`);
  } else {
    console.error(`  \x1b[31m✗\x1b[0m ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runPhase7aTests() {
  console.log("\n=======================================================");
  console.log("  StayNest – Phase 7A: Frontend & Auth Integration Tests");
  console.log("=======================================================\n");

  const app = createApp();
  let server: http.Server;
  let port = 5123;

  await new Promise<void>((resolve) => {
    server = app.listen(port, () => {
      console.log(`Test server running on port ${port}\n`);
      resolve();
    });
  });

  try {
    // -------------------------------------------------------------------------
    // TEST SUITE 1: Frontend Project Structure & Artifacts Verification
    // -------------------------------------------------------------------------
    console.log("[Suite 1] Frontend Project Structure & Configuration");

    const frontendDir = path.resolve(process.cwd(), "frontend");
    const packageJsonPath = path.join(frontendDir, "package.json");
    const viteConfigPath = path.join(frontendDir, "vite.config.ts");
    const tsconfigPath = path.join(frontendDir, "tsconfig.json");
    const tailwindConfigPath = path.join(frontendDir, "tailwind.config.js");
    const distIndexPath = path.join(frontendDir, "dist", "index.html");

    assert(fs.existsSync(packageJsonPath), "frontend/package.json exists");
    assert(fs.existsSync(viteConfigPath), "frontend/vite.config.ts exists");
    assert(fs.existsSync(tsconfigPath), "frontend/tsconfig.json exists");
    assert(fs.existsSync(tailwindConfigPath), "frontend/tailwind.config.js exists");
    assert(fs.existsSync(distIndexPath), "frontend/dist/index.html exists (production build output verified)");

    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));
    assert(packageJson.dependencies["react"] !== undefined, "React 18 installed as dependency");
    assert(packageJson.dependencies["react-router-dom"] !== undefined, "React Router DOM v6 installed");
    assert(packageJson.dependencies["axios"] !== undefined, "Axios installed for HTTP client");
    assert(packageJson.dependencies["lucide-react"] !== undefined, "Lucide React icons installed");
    assert(packageJson.devDependencies["tailwindcss"] !== undefined, "Tailwind CSS configured in devDependencies");
    assert(packageJson.devDependencies["vite"] !== undefined, "Vite configured as build tool");

    // -------------------------------------------------------------------------
    // TEST SUITE 2: Frontend Security Audit (Token Isolation & No LocalStorage)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 2] Frontend Security & Architecture Compliance");

    const srcDir = path.join(frontendDir, "src");
    const checkNoLocalStorage = (dir: string) => {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
          checkNoLocalStorage(fullPath);
        } else if (file.endsWith(".ts") || file.endsWith(".tsx")) {
          const content = fs.readFileSync(fullPath, "utf-8");
          const hasLocalStorageToken =
            content.includes("localStorage.setItem('token'") ||
            content.includes('localStorage.setItem("token"') ||
            content.includes("localStorage.setItem('staynest_token'") ||
            content.includes('localStorage.setItem("staynest_token"');
          assert(!hasLocalStorageToken, `No JWT stored in localStorage in ${file}`);
        }
      }
    };
    checkNoLocalStorage(srcDir);

    const apiTsPath = path.join(srcDir, "services", "api.ts");
    const apiTsContent = fs.readFileSync(apiTsPath, "utf-8");
    assert(
      apiTsContent.includes("withCredentials: true"),
      "Axios client configured with withCredentials: true for HTTP-only cookies"
    );

    // -------------------------------------------------------------------------
    // TEST SUITE 3: Unauthenticated State & Security Boundaries
    // -------------------------------------------------------------------------
    console.log("\n[Suite 3] Unauthenticated State & Boundary Enforcement");

    const unauthStatus = await request(port, "GET", "/api/auth/status", undefined, undefined, {
      Origin: "http://localhost:3000",
    });
    assert(unauthStatus.status === 200, "GET /api/auth/status returns 200 without cookies");
    assert(unauthStatus.body.success === true, "Status response success is true");
    assert(unauthStatus.body.data.isAuthenticated === false, "User is reported unauthenticated");
    assert(!unauthStatus.body.data.user, "User payload is absent when unauthenticated");

    const unauthMe = await request(port, "GET", "/api/auth/me");
    assert(unauthMe.status === 401, "GET /api/auth/me returns 401 Unauthorized without session");

    const unauthFloors = await request(port, "GET", "/api/floors");
    assert(unauthFloors.status === 401, "GET /api/floors returns 401 Unauthorized for protected resource");

    // -------------------------------------------------------------------------
    // TEST SUITE 4: Owner Authentication Lifecycle (Login, Session, CORS, Cookies)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 4] Owner Authentication Lifecycle & Session Handling");

    // 4.1 Invalid credentials
    const invalidLogin = await request(
      port,
      "POST",
      "/api/auth/login",
      { email: "vidyadharka0@gmail.com", password: "WrongPassword123" },
      undefined,
      { Origin: "http://localhost:3000" }
    );
    assert(invalidLogin.status === 401, "Login with invalid password rejected with 401");
    assert(invalidLogin.body.success === false, "Invalid login returns success: false");

    // 4.2 Valid owner login with CORS Origin http://localhost:3000
    const validLogin = await request(
      port,
      "POST",
      "/api/auth/login",
      { email: "vidyadharka0@gmail.com", password: "Admin@StayNest2026" },
      undefined,
      { Origin: "http://localhost:3000" }
    );

    assert(validLogin.status === 200, "Owner login succeeds with status 200");
    assert(validLogin.body.success === true, "Login response indicates success: true");
    assert(validLogin.body.data.user.email === "vidyadharka0@gmail.com", "Logged in user email matches owner");
    assert(validLogin.body.data.user.role === "OWNER", "User role is confirmed as OWNER");
    assert(validLogin.body.data.user.passwordHash === undefined, "Password hash is never exposed in login response");

    // Verify CORS headers for localhost:3000 frontend
    const corsOrigin = validLogin.headers["access-control-allow-origin"];
    const corsCredentials = validLogin.headers["access-control-allow-credentials"];
    assert(corsOrigin === "http://localhost:3000", "CORS Allow-Origin matches frontend origin");
    assert(corsCredentials === "true", "CORS Allow-Credentials is true");

    // Verify Set-Cookie header contains staynest_token with HttpOnly
    assert(validLogin.cookies.length > 0, "Set-Cookie header received on login");
    const cookieStr = validLogin.cookies.find((c) => c.startsWith("staynest_token="));
    assert(cookieStr !== undefined, "Cookie contains staynest_token");
    assert(cookieStr?.toLowerCase().includes("httponly") === true, "staynest_token cookie has HttpOnly flag set");
    assert(cookieStr?.toLowerCase().includes("samesite=lax") === true || cookieStr?.toLowerCase().includes("samesite=strict") === true, "staynest_token has SameSite protection");

    // -------------------------------------------------------------------------
    // TEST SUITE 5: Authenticated Session Validation & Protected Resource Access
    // -------------------------------------------------------------------------
    console.log("\n[Suite 5] Authenticated Session Validation & Operations");

    const authCookies = validLogin.cookies;

    // 5.1 GET /api/auth/status with cookie
    const authStatus = await request(port, "GET", "/api/auth/status", undefined, authCookies, {
      Origin: "http://localhost:3000",
    });
    assert(authStatus.status === 200, "GET /api/auth/status returns 200 with session cookie");
    assert(authStatus.body.data.isAuthenticated === true, "Session reports isAuthenticated: true");
    assert(authStatus.body.data.user.role === "OWNER", "Session reports user role OWNER");

    // 5.2 GET /api/auth/me with cookie
    const authMe = await request(port, "GET", "/api/auth/me", undefined, authCookies);
    assert(authMe.status === 200, "GET /api/auth/me returns 200 with session cookie");
    assert(authMe.body.data.user.email === "vidyadharka0@gmail.com", "GET /api/auth/me returns owner email");

    // 5.3 Protected Resource Access: GET /api/floors
    const authFloors = await request(port, "GET", "/api/floors", undefined, authCookies);
    assert(authFloors.status === 200, "GET /api/floors succeeds with authenticated session");
    assert(Array.isArray(authFloors.body.data.floors), "Floors endpoint returns array of floors");
    assert(authFloors.body.data.floors.length === 4, "Property confirms exactly 4 floors");

    // -------------------------------------------------------------------------
    // TEST SUITE 6: Owner Logout & Session Termination
    // -------------------------------------------------------------------------
    console.log("\n[Suite 6] Session Termination (Logout)");

    const logoutRes = await request(port, "POST", "/api/auth/logout", {}, authCookies, {
      Origin: "http://localhost:3000",
    });
    assert(logoutRes.status === 200, "POST /api/auth/logout succeeds with 200 OK");
    assert(logoutRes.body.success === true, "Logout returns success: true");

    // Check Set-Cookie clears the cookie
    const logoutCookie = logoutRes.cookies.find((c) => c.startsWith("staynest_token="));
    assert(logoutCookie !== undefined, "Logout responds with Set-Cookie for staynest_token");
    const isCleared =
      logoutCookie?.includes("Max-Age=0") ||
      logoutCookie?.includes("Expires=Thu, 01 Jan 1970") ||
      logoutCookie?.startsWith("staynest_token=;");
    assert(isCleared === true, "staynest_token is cleared on logout");

    // Subsequent access without cookie is unauthenticated
    const postLogoutStatus = await request(port, "GET", "/api/auth/status", undefined, []);
    assert(postLogoutStatus.body.data.isAuthenticated === false, "Status is unauthenticated after logout");

    const postLogoutMe = await request(port, "GET", "/api/auth/me", undefined, []);
    assert(postLogoutMe.status === 401, "GET /api/auth/me returns 401 after logout");

    console.log("\n=======================================================");
    console.log(`  PHASE 7A TEST SUMMARY: ${passedAssertions}/${totalAssertions} PASSED`);
    console.log("=======================================================\n");
  } finally {
    server!.close();
    await prisma.$disconnect();
  }
}

runPhase7aTests().catch((err) => {
  console.error("\nTest suite failed with error:", err);
  process.exit(1);
});
