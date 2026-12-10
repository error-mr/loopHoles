# loopHole

**Real-time pre-deployment security, AI coding-agent watch, passive website auditing, and WhatsApp/SMS scam detection in a minimal dark-mode companion workbench.**

`loopHole` inspects code, firewalls, containers, and environment configs simultaneously as you write, checks alignment against your declared **Aim**, and repairs vulnerabilities via **Auto Mode** (ask permission first) or **Turbo Mode** (automatic self-healing with one-click undo). It also connects with AI coding tools (**Claude Code**, **Codex**, **OpenCode**, **Antigravity**), exports a ready-to-load **Chrome Extension** for checking live authorized web pages, audits public websites non-intrusively, and detects fake WhatsApp/SMS scam messages with downloadable cyber-crime evidence reports.

---

## Key Features

- **3-Step Guided Companion Flow**: Animated closed-to-open laptop launch sequence, `0%–100%` setup checklist (`Core Engine`, `Language Auto-Detect`, `Firewall Guard`), and a low-text dark workspace.
- **Live Code & Firewall Watch**:
  - Set a pre-code **Aim** before writing so `loopHole` flags both security bugs and deviations from your intended architecture.
  - Real-time scanning across **Web Apps & APIs** (JS/TS, Python, Go), **Firewalls & Nginx** (UFW, AWS Security Groups, Nginx TLS), **Docker & Kubernetes**, and **Secrets & `.env` Configs**.
  - **Auto Mode** pauses with an **Allow Fix / Ignore** prompt; **Turbo Mode** automatically applies safe patches and records a reversible patch history.
  - Export unified `.patch` diffs or hardened files anytime.
- **AI Agents & Chrome Extension Companion**:
  - Generate copy-ready watch commands and inspect generated diffs from **Claude Code**, **Codex**, **OpenCode**, and **Antigravity** with server-side AI reasoning.
  - Download a packaged `loophole-chrome-extension.zip` directly from the app to check authorized live web pages (HTTPS, CSP meta, insecure login form actions, exposed client-side tokens).
- **Ethical Website Safety Checker (`Site Check`)**:
  - Performs safe, non-intrusive passive HTTP/TLS, header, cookie, CORS, and HTML inspection on public URLs (with built-in SSRF protection blocking private/local networks).
  - Assigns a `0–100` (`A–F`) safety grade, explains attacker impact in plain English, provides copy-pasteable Nginx/Express fixes, and exports a Markdown **Owner Report**.
- **WhatsApp / SMS Scam Shield (`Scam Shield`)**:
  - Detects urgency traps, brand impersonation, OTP/KYC phishing hooks, shortened/disposable domains, and suspicious screenshots (via multimodal AI).
  - Exports a timestamped **Cyber-Crime Evidence Summary** (`.md`) with extracted URLs, phones/handles, and risk signals.

---

## How It Works (Screenshots)

### 1. Launch Screen & Live Watch Permission
Start from the minimal launch window and click **Launch →** to open the workspace preview and confirm live watch permissions (choosing **Ask First** or **Turbo Auto**).

![loopHole Launch Screen](docs/screenshots/01-launch-screen.png)

![Start Live Watch Permission Prompt](docs/screenshots/02-live-watch-prompt.png)

### 2. Tool Setup & Readiness Checklist
Approving Live Watch initializes the **Core Engine**, **Language Auto-Detect**, and **Firewall Guard** modules before opening the main workspace.

![Setup Progress Ring and Checklist](docs/screenshots/03-setup-progress.png)

### 3. Live Code Watch, Progressive Output & One-Click Patching
Define your **Aim**, edit code or configs on the left, and watch live pre-deployment checks stream on the right. Click **Allow Fix** in the bottom red alert banner (or enable **Turbo: ON**) to patch vulnerabilities automatically and reach the **Protected** state.

![Code Watch Detecting Loopholes](docs/screenshots/04-code-watch-alert.png)

![Protected Workspace State](docs/screenshots/05-protected-state.png)

### 4. AI Coding Agents & Chrome Extension Companion
Watch output from **Claude Code**, **Codex**, **OpenCode**, or **Antigravity**, run **AI Smart Fix**, or download the ready-to-load Chrome Extension bundle.

![AI Agents and Chrome Extension Mode](docs/screenshots/06-ai-agents-extension.png)

### 5. Ethical Website Safety Checker (`Site Check`)
Enter any public URL to inspect HTTPS, HSTS, CSP, clickjacking headers, and cookies, copy server fixes, and download a website **Owner Report**. Below are passive audit examples on public developer test domains (`example.com`, `httpbin.org`, and `neverssl.com`):

![Website Safety Check Results](docs/screenshots/07-site-check.png)

![Passive Audit on httpbin.org](docs/screenshots/09-site-check-httpbin.png)

![Passive Audit on neverssl.com](docs/screenshots/10-site-check-neverssl.png)

### 6. WhatsApp / SMS Scam Shield (`Scam Shield`)
Paste suspicious messages or upload a chat screenshot to spot phishing links and urgency traps, then export a **Cyber-Crime Evidence** report.

![WhatsApp and SMS Scam Shield](docs/screenshots/08-scam-shield.png)

---

## Prerequisites

- **Node.js** `v20.11+` or `v22+` (includes `npm`)
- **Git**
- **Gemini API Key** *(optional for deterministic local/site checks; required for **AI Deep Check**, **AI Smart Fix**, and screenshot-based **Scam Shield** analysis)* — get one from Google AI Studio.

---

## Installation & Setup

### Option A: Windows (PowerShell)

Open **PowerShell** and run the following commands step by step:

```powershell
# 1. Clone the repository and enter the project folder
git clone https://github.com/<your-username>/loophole.git
cd loophole

# 2. Verify Node.js and npm are installed (install LTS via winget if missing)
node -v
npm -v
# Optional if Node.js is not installed yet:
# winget install OpenJS.NodeJS.LTS

# 3. Install project dependencies
npm install

# 4. Create your local environment file
Copy-Item .env.example .env

# 5. Add your Gemini API key to .env (or open .env in Notepad)
notepad .env
```

Inside `.env`, set your key and local URL:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

Start the development server in PowerShell:

```powershell
# 6. Launch loopHole (runs Express API + Vite frontend on port 3000)
npm run dev
```

Open **`http://localhost:3000`** in your browser.

For a production build on Windows PowerShell:

```powershell
npm run build
$env:NODE_ENV="production"
npx tsx server.ts
```

---

### Option B: macOS / Apple (Terminal — Apple Silicon & Intel)

Open **Terminal** (`zsh`) and run:

```bash
# 1. Install Node.js & Git via Homebrew if not already installed
brew --version || /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
node -v || brew install node git

# 2. Clone the repository and enter the project folder
git clone https://github.com/<your-username>/loophole.git
cd loophole

# 3. Install project dependencies
npm install

# 4. Create your local environment file
cp .env.example .env

# 5. Add your Gemini API key to .env
nano .env
```

Inside `.env`, set:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

Save (`Ctrl + O`, `Enter`, `Ctrl + X`) and start the server:

```bash
# 6. Launch loopHole on port 3000
npm run dev
```

Open **`http://localhost:3000`** in Safari or Chrome.

For a production build on macOS:

```bash
npm run build
NODE_ENV=production npx tsx server.ts
```

---

### Option C: Linux (Ubuntu / Debian / Fedora / Arch)

Open your **Terminal** and run the commands for your distribution:

```bash
# 1. Install Node.js (v20+) & Git if missing
# Ubuntu / Debian:
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs git
# Fedora:
# sudo dnf install -y nodejs git
# Arch Linux:
# sudo pacman -S --noconfirm nodejs npm git

# 2. Clone the repository and enter the project folder
git clone https://github.com/<your-username>/loophole.git
cd loophole

# 3. Install project dependencies
npm install

# 4. Create your local environment file
cp .env.example .env

# 5. Add your Gemini API key to .env
nano .env
```

Inside `.env`, set:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

Save (`Ctrl + O`, `Enter`, `Ctrl + X`) and start the server:

```bash
# 6. Launch loopHole on port 3000
npm run dev
```

Open **`http://localhost:3000`** in your browser.

For a production build on Linux:

```bash
npm run build
NODE_ENV=production npx tsx server.ts
```

---

## Loading the Chrome Extension Companion

1. Start **loopHole** and open the **AI Agents** tab.
2. Click **Chrome Extension** to download `loophole-chrome-extension.zip`.
3. Unzip the downloaded archive to a folder on your computer.
4. Open Chrome and go to `chrome://extensions`.
5. Enable **Developer mode** (top-right toggle).
6. Click **Load unpacked** and select the unzipped folder.
7. Visit any authorized website or login page and click **loopHole Site Guard → Scan Current Page**.

---

## Running Tests & Type Checks

Run the unit test suite (analyzers, scam detector, ZIP packager, and SSRF URL guard), TypeScript check, and production build:

```bash
# Run unit tests
npx tsx --test src/engine/engine.test.ts server/urlSafety.test.ts

# TypeScript verification
npm run lint

# Production bundle build
npm run build
```

---

## Ethical & Responsible Use

`loopHole` is built strictly for **defensive pre-deployment patching**, **authorized passive security auditing**, and **scam/phishing awareness**. Website checks inspect only publicly returned HTTP responses, headers, cookies, and passive HTML indicators—they do not perform intrusive scanning or exploit execution. Always ensure you have authorization before auditing third-party applications.
