# loopHole

> **GitHub Repo Description:** A dark-mode security workbench that watches your code, firewalls, AI coding agents, websites, and scam messages in real time and patches common loopholes before you deploy.

Most developers find security mistakes after deploying, when fixing them takes twice as long. `loopHole` checks your code and server configs while you type, compares them against the goal ("Aim") you set up front, and fixes issues either when you click **Allow Fix** or automatically in **Turbo** mode.

It also works outside your editor. You can check output from AI coding tools like Claude Code, Codex, OpenCode, and Antigravity, download a Chrome extension to inspect authorized web pages, run passive HTTP/TLS checks on public websites, and scan suspicious WhatsApp or SMS messages for phishing links.

---

## Live Walkthrough

Watch the full flow from launch to automatic code patching and real-website passive auditing ([download MP4](docs/screenshots/loophole-demo.mp4)):

![loopHole Live Interactive Walkthrough](docs/screenshots/loophole-demo.gif)

---

## Quick Start (Direct Commands)

### Windows (PowerShell)

Paste this single command into **PowerShell** to check for Node.js, clone the repo, install packages, set up `.env`, and start the server:

```powershell
if (!(Get-Command node -ErrorAction SilentlyContinue)) { winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements }; git clone https://github.com/<your-username>/loophole.git; Set-Location loophole; npm install --no-audit --no-fund; if (!(Test-Path .env)) { Copy-Item .env.example .env }; npm run dev
```

Open `http://localhost:3000` in your browser once the server starts.

If you want to use **AI Deep Check**, **AI Smart Fix**, or screenshot scanning in **Scam Shield**, open `.env` and add your Gemini API key:

```powershell
notepad .env
```

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

To run a production build on Windows:

```powershell
npm run build; $env:NODE_ENV="production"; npx tsx server.ts
```

---

### macOS / Apple (Terminal)

Paste this into **Terminal** (`zsh`) on Apple Silicon or Intel Macs:

```bash
command -v node >/dev/null || brew install node git
git clone https://github.com/<your-username>/loophole.git && cd loophole && npm install --no-audit --no-fund && cp -n .env.example .env 2>/dev/null || true
npm run dev
```

Add `GEMINI_API_KEY` to `.env` if you want AI-assisted reasoning and screenshot OCR, then open `http://localhost:3000`.

For a production build on macOS:

```bash
npm run build && NODE_ENV=production npx tsx server.ts
```

---

### Linux (Ubuntu / Debian / Fedora / Arch)

Install Node.js 22 LTS if you don't have it yet, then clone and run:

```bash
# Ubuntu / Debian (skip if Node.js 20+ is already installed)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs git

# Fedora: sudo dnf install -y nodejs git
# Arch:   sudo pacman -S --noconfirm nodejs npm git

git clone https://github.com/<your-username>/loophole.git && cd loophole && npm install --no-audit --no-fund && cp -n .env.example .env 2>/dev/null || true
npm run dev
```

For a production build on Linux:

```bash
npm run build && NODE_ENV=production npx tsx server.ts
```

---

## Interactive Feature Walkthrough

Click any section below to open the screenshot, see what `loopHole` checks, and compare the before/after output.

### 1. Launch and Setup
Opening the app brings up a minimal dark launch screen. Clicking **Launch** opens the laptop preview and asks for permission to start Live Watch, then runs the setup checklist (**Core Engine**, **Language Auto-Detect**, and **Firewall Guard**) from `0%` to `100%`.

![loopHole Launch Screen](docs/screenshots/01-launch-screen.png)

<details>
<summary>Open setup checklist screenshot (0% to 100% progress ring)</summary>

<br />

![Setup Progress Ring and Checklist](docs/screenshots/03-setup-progress.png)

</details>

---

### 2. Live Code, Firewall, and Container Watch
Pick a stack (**Web App & API**, **Firewall & Nginx**, **Docker & K8s**, or **Secrets & Env**) and write a short **Aim** describing what the file is supposed to do. As you type, `loopHole` flags issues line by line and streams live checks in the terminal. Click **Allow Fix** to patch one issue at a time, or flip **Turbo: ON** to patch safe mistakes automatically with one-click undo.

<details>
<summary>Open live Code Watch screenshot + inspect before/after patch diff</summary>

<br />

![Code Watch Detecting Loopholes](docs/screenshots/04-code-watch-alert.png)

**Sample patch applied when clicking Allow Fix:**

```diff
- app.use(cors({ origin: '*' }));
+ app.use(cors({ origin: process.env.ALLOWED_ORIGIN || 'https://app.example.com', credentials: true }));
- const JWT_SECRET = "hardcoded-dev-secret-991";
+ const JWT_SECRET = process.env.JWT_SECRET ?? '';
- const user = await db.query(`SELECT * FROM users WHERE email = '${email}'`);
+ const user = await db.query('SELECT * FROM users WHERE email = $1', [email]);
```

![Protected Workspace State](docs/screenshots/05-protected-state.png)

</details>

---

### 3. AI Coding Agents and Chrome Extension
If you code with **Claude Code**, **Codex**, **OpenCode**, or **Antigravity**, switch to **AI Agents** to copy a watch command, inspect AI-generated diffs before committing, or download `loophole-chrome-extension.zip` to check authorized web pages directly inside Chrome.

<details>
<summary>Open AI Agents & Chrome Extension screenshot + unpacked install steps</summary>

<br />

![AI Agents and Chrome Extension Mode](docs/screenshots/06-ai-agents-extension.png)

1. Click **Chrome Extension** in the **AI Agents** tab and unzip `loophole-chrome-extension.zip`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked**, select the unzipped folder, and click **Scan Current Page** on any authorized site.

</details>

---

### 4. Real Website Safety Checker (`Site Check`)
Enter any public URL in **Site Check** to passively inspect HTTPS, HSTS, `Content-Security-Policy`, clickjacking headers, `Referrer-Policy`, cookies, CORS, and exposed server version headers. Every finding explains the real-world risk in plain English, gives a copyable server fix, and exports a Markdown **Owner Report**.

<details>
<summary>Open real-website check screenshots (example.com, httpbin.org, neverssl.com)</summary>

<br />

**example.com** (HTTPS enabled, missing HSTS / CSP / X-Frame-Options):
![Website Safety Check on example.com](docs/screenshots/07-site-check.png)

**httpbin.org** (HTTPS enabled, missing HSTS / CSP / Referrer-Policy + wildcard CORS):
![Passive Audit on httpbin.org](docs/screenshots/09-site-check-httpbin.png)

**neverssl.com** (Critical unencrypted HTTP + missing security headers):
![Passive Audit on neverssl.com](docs/screenshots/10-site-check-neverssl.png)

</details>

---

### 5. WhatsApp and SMS Scam Shield
Paste a suspicious message or upload a chat screenshot in **Scam Shield** to check for urgency traps, OTP/KYC bait, spoofed brand names, and suspicious links. You can download a timestamped **Cyber-Crime Evidence** summary containing extracted URLs, phone numbers, and warning flags.

<details>
<summary>Open Scam Shield screenshot + inspect sample evidence output</summary>

<br />

![WhatsApp and SMS Scam Shield](docs/screenshots/08-scam-shield.png)

**Example exported evidence indicators:**
- **Verdict:** Fake / Scam Message Detected (99% risk)
- **Extracted URL:** `http://hdfc-kyc-verify-now.xyz/login`
- **Signals:** Artificial urgency, OTP/KYC bait, brand impersonation, unencrypted HTTP on disposable `.xyz` domain

</details>

---

## Tests and Type Checking

```bash
# Run unit tests for code rules, scam detection, ZIP bundling, and SSRF protection
npx tsx --test src/engine/engine.test.ts server/urlSafety.test.ts

# Check TypeScript types
npm run lint

# Build the production bundle
npm run build
```

---

## Responsible Use

`loopHole` only performs passive HTTP response and header checks on public URLs and blocks private or local network ranges by default. Only audit websites and applications you own or have permission to test.
