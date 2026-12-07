# gsync

Cross-platform Obsidian vault sync powered by the **GitHub REST & Git Data API** — built to keep **PC and Android** identical without relying on Obsidian Sync or native `git` binaries.

Unlike basic note sync plugins, **gsync** synchronizes your entire Obsidian setup:
- **Notes, templates, and attachments** (images, PDFs, audio, etc.)
- **Community plugins** (`main.js`, `manifest.json`, `styles.css`, `data.json`, and `community-plugins.json`)
- **Themes, CSS snippets, hotkeys, and app settings**
- **Separate device layouts**: `.obsidian/workspace.json` and `.obsidian/workspace-mobile.json` are excluded automatically so Desktop and Android keep their own pane layouts.
- **Secure token storage**: Uses **Obsidian Secret Storage** (`1.11.4+`) so your GitHub token is never written to `data.json` or pushed to GitHub.

---

## Manual Installation (Without Community Plugin Store)

Because **gsync** uses Obsidian's bundled `main.js`, you can install it directly on any device without waiting for Community Plugin store approval.

### Option A: Download `gsync.zip` Directly (Easiest)
1. Download [`dist/gsync.zip`](dist/gsync.zip) directly from this repository (click **Raw** / **Download**), or download `gsync.zip` from **Releases**.
2. Extract `gsync.zip` into your vault's `.obsidian/plugins/` folder so the files sit directly at:
   ```
   <YourVault>/.obsidian/plugins/gsync/
   ├── main.js
   ├── manifest.json
   └── styles.css
   ```
   *(Make sure your extractor does **not** double-nest them as `.obsidian/plugins/gsync/gsync/`.)*
3. In Obsidian, open **Settings → Community plugins**:
   - Turn **off** Restricted Mode (if enabled).
   - Click the **Reload** icon (or restart Obsidian).
   - Toggle **gsync** **ON**.

### Option B: Build from Source
```bash
npm install
npm run package
```
This builds `main.js` and generates **`dist/gsync.zip`** containing `gsync/main.js`, `gsync/manifest.json`, and `gsync/styles.css`.

---

## Setup & Usage

### Step 1: Create a GitHub Personal Access Token (PAT)
1. Go to **GitHub → Settings → Developer settings → Personal access tokens**.
2. Create either:
   - A **Fine-grained token** scoped to your vault repository with **Contents: Read and write** and **Metadata: Read-only**, **or**
   - A **Classic token** with the **`repo`** scope.
3. Copy the token.

### Step 2: Save the Token in Obsidian Secret Storage
1. Requires **Obsidian v1.11.4 or newer**.
2. In Obsidian **Settings**, open **Secret Storage** (or click the Secret selector inside gsync settings) and create a secret (for example, `github-token`) containing your GitHub PAT.
3. **gsync** only stores the secret's *name* in `data.json`—never the token itself.

### Step 3: Configure gsync
1. Open **Settings → gsync**.
2. Under **GitHub token secret**, select the secret you created.
   - Your GitHub `@username` is fetched automatically.
3. Click **Browse repos** to search and select your repository (this also auto-fills the default branch), or type `owner/repo` manually.
4. Click **Browse branches** if you want to pick a different branch.
5. Adjust **Sync on Obsidian open**, **Auto-sync interval**, **Debounce after edit**, **Sync `.obsidian/`**, and **Conflict resolution** as desired.

### Step 4: Sync a Second Device (PC or Android)
1. Install **gsync** on the second device (see Manual Installation above) and enable it.
2. Add the same GitHub PAT to **Secret Storage** on that device and select it in **gsync** settings.
3. Select the same repository and branch, then run **gsync: Sync now** (or **Pull from GitHub**).
4. All notes, templates, attachments, community plugins, themes, and snippets will be pulled down automatically. *(If new plugin code was pulled, reload Obsidian once to load those plugins into memory.)*

---

## Commands & Triggers

- **Automatic Triggers**:
  - **On Open**: Syncs automatically when Obsidian finishes loading.
  - **On Edit (Debounced)**: Syncs a few seconds after you stop editing.
  - **Periodic Interval**: Background sync every N minutes (also picks up `.obsidian/` config changes).
- **Command Palette (`Ctrl/Cmd + P`)**:
  - `gsync: Sync now (pull & push)`
  - `gsync: Pull from GitHub`
  - `gsync: Push to GitHub`
  - `gsync: Force pull from GitHub (overwrite local changes)`
  - `gsync: View sync status`
  - `gsync: View active file history (GitHub)` — browse GitHub commit history for the current note and restore any previous version.

---

## Exclusions (`.syncignore`)

By default, **gsync** always excludes:
- `.git/**`
- `.obsidian/workspace.json`
- `.obsidian/workspace-mobile.json`
- `.obsidian/cache/**`
- `.obsidian/indexeddb/**`
- `.obsidian/plugins/gsync/sync-state.json`
- `.DS_Store`, `Thumbs.db`, `desktop.ini`

You can add custom gitignore-style exclusions by clicking **Edit .syncignore** in **Settings → gsync** (or creating `.syncignore` at your vault root).
