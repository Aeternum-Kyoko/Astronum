# Astronum desktop for Windows x64

Run desktop/install.ps1 from PowerShell after npm ci. Installation needs internet, Node.js, npm, Edge and sufficient disk space. The script installs a private Rust GNU toolchain if missing, downloads and checks the model, builds the standalone Next.js server and Rust launcher, and creates the Astronum desktop shortcut. Close the app before updating. The script uses the current checkout, so install only from trusted sources.

## Running offline

Open the Astronum shortcut. Rust starts the bundled Node server on 127.0.0.1 port 3211 and opens Edge in app mode with a dedicated desktop profile. The shortcut works independently of the repository and development server. Close the app window to stop the server. If startup fails, check server.log and startup-error.txt in %LOCALAPPDATA%\Astronum.

Core Kundli calculations, local city lookup, date controls and local questions work offline. Use coordinates and a timezone for places outside the bundled city list. Remote account services, online search and external links require connectivity. The desktop profile is separate from browser storage. An offline-capable app is not a network sandbox.

## Local questions

Generate a chart and choose Ask my Kundli. The server recalculates the chart for the selected instant and supplies a limited set of chart facts, including the active aspect method, D1, selected divisions, periods and transit positions. The last two exchanges are included for follow-ups. Clear removes the conversation from the interface. No cloud model fallback is configured. The model is loaded per question and released afterward. A small local model may misread the data or invent details. Check the calculated chart before relying on any interpretation.

The worker uses node-llama-cpp 3.22.4 with automatic hardware selection and the Q4_K_M quantization of Qwen3-4B-Instruct-2507 from https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF. The SHA-256 digest is pinned in install.ps1. The worker requires ASTRONUM_HOME pointing to the private runtime directory and only accepts requests from the matching IPv4 loopback origin.

## Updating the desktop build

Run desktop/install.ps1 again after a source change. Use -SkipBuild only with an existing standalone build. The installer excludes project .env files from the app copy. It does not copy the development database.
