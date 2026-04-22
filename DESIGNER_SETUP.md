# Designer Setup Guide for Claude Code Desktop

> **What is this?** A local copy of the Nixtla website you can run on your machine and modify with Claude's help — no coding knowledge needed. Changes you make here are completely safe and won't affect the live site.

---

## What you'll install (one-time setup, ~10 minutes)

### Step 1: Install Bun

Bun is a fast JavaScript runtime (like Node.js, but faster). Open **Terminal** (Mac) or **PowerShell** (Windows) and paste:

**Mac / Linux:**
```bash
curl -fsSL https://bun.sh/install | bash
```

**Windows:**
```powershell
powershell -c "irm bun.sh/install.ps1 | iex"
```

To verify it worked, close and reopen Terminal, then type:
```bash
bun --version
```
You should see a version number like `1.x.x`.

---

### Step 2: Install Claude Code Desktop

1. Go to [https://claude.ai/download](https://claude.ai/download)
2. Download **Claude for Desktop** (Mac or Windows)
3. Install and sign in with your Anthropic account

---

### Step 3: Unzip the project

1. Unzip the `nixtla-website-designer.zip` file you received
2. Put the folder somewhere easy to find, like your **Desktop**

---

### Step 4: Open the project in Claude

1. Open **Claude Desktop**
2. Click the file folder icon or type `/` and choose **Open Folder**
3. Navigate to the `nixtla-website-designer` folder you unzipped and select it

---

### Step 5: Ask Claude to set everything up

In the Claude chat, type:

> **Install the dependencies and start the dev server so I can preview the site at localhost:3000**

Claude will run `bun install` and `bun run dev` for you. The environment is already configured — no passwords or keys to set up.

Once it's running, open your browser and go to **http://localhost:3000** to see the site.

---

## How to make changes

Just describe what you want in plain English. Examples:

- *"Make the hero section heading font bigger"*
- *"Change the green button color to blue"*
- *"Add more spacing between the testimonial cards"*
- *"Make the header background darker"*
- *"Show me what the site looks like on mobile"*
- *"Move the CTA section above the testimonials"*
- *"Make the logo grid 4 columns instead of 3"*

Claude will edit the code and you can refresh your browser to see the changes.

If you don't like something, just say **"undo that"** or **"try something different"**.

---

## How to save your work

When you're happy with changes, tell Claude:

> **Save my changes and describe what was changed**

Claude will create a git commit with a summary.

When you're done for the day, **zip the project folder** back up and send it to us.

---

## Tips

- **You don't need to understand the code** — just describe what you see and what you want
- **If something breaks**, say *"undo the last change"* or *"start the dev server again"*
- **If you close Claude**, just reopen it, open the folder again, and say *"start the dev server"*
- **To stop the server**, say *"stop the dev server"* or press `Ctrl + C` in the terminal
- **This runs entirely on your machine** — there's no connection to our live site, staging, or codebase
- **The password for preview mode is already set up** — you don't need to configure anything

---

## Troubleshooting

| Problem | Solution |
|---|---|
| `bun: command not found` | Close and reopen Terminal after installing Bun |
| Site won't start | Tell Claude: *"Check what's wrong and fix it"* |
| Port 3000 already in use | Tell Claude: *"Kill whatever is on port 3000 and restart"* |
| Changes not showing | Hard-refresh your browser: `Cmd+Shift+R` (Mac) or `Ctrl+Shift+R` (Windows) |
