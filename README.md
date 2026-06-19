# 🖼️ PixelVault — Digital Image Download Site

A premium static website for hosting digital image products with monetized download links.
- **Visitor Gallery** → `index.html`
- **Owner Panel** → `owner.html`

---

## 🔑 Default Owner Password
```
admin123
```
> **Change this immediately** after first login via Owner Panel → Change Password section.

---

## 📁 Project Structure

```
Image Downloader Web/
├── index.html       ← Visitor gallery page
├── owner.html       ← Owner/admin panel
├── style.css        ← Design system
├── visitor.js       ← Gallery logic
├── owner.js         ← Admin logic
├── data.json        ← Your images & links data
├── images/          ← Put your image files here
│   ├── sample_ai_1.png
│   ├── sample_ai_2.png
│   ├── sample_anime_1.png
│   └── sample_anime_2.png
└── README.md        ← This file
```

---

## 🚀 How to Host on GitHub Pages (Free — Step by Step)

### Step 1 — Create a GitHub Account
1. Go to **https://github.com**
2. Click **Sign up** and create a free account
3. Verify your email address

---

### Step 2 — Create a New Repository
1. Click the **＋** icon (top right) → **New repository**
2. Fill in:
   - **Repository name**: `pixelvault` (or any name you want)
   - **Visibility**: ✅ **Public** (required for free GitHub Pages)
   - Leave everything else as default
3. Click **Create repository**

---

### Step 3 — Upload Your Files
1. On your new repository page, click **uploading an existing file**
2. Drag and drop ALL files from your `Image Downloader Web` folder:
   - `index.html`
   - `owner.html`
   - `style.css`
   - `visitor.js`
   - `owner.js`
   - `data.json`
   - The entire `images/` folder
3. Scroll down, write a commit message like `Initial upload`
4. Click **Commit changes**

> ⚠️ **Important**: Make sure to upload the `images/` folder contents too.
> GitHub web UI: click into the `images/` folder first, then upload image files there.

---

### Step 4 — Enable GitHub Pages
1. Go to your repository → **Settings** tab
2. Scroll down to **Pages** (left sidebar under "Code and automation")
3. Under **Source**, select:
   - Branch: **main**
   - Folder: **/ (root)**
4. Click **Save**
5. Wait 1–2 minutes

---

### Step 5 — Your Site is Live! 🎉
GitHub will show you a green banner with your URL:
```
https://YOUR-USERNAME.github.io/pixelvault/
```

Share this link with visitors!

| Page | URL |
|------|-----|
| Gallery | `https://YOUR-USERNAME.github.io/pixelvault/` |
| Owner Panel | `https://YOUR-USERNAME.github.io/pixelvault/owner.html` |

---

## ✏️ How to Add/Edit Images (Owner Workflow)

### Option A — Using the Owner Panel (Recommended)
1. Go to `owner.html` on your live site
2. Login with your password
3. Fill in the **Add New Image** form:
   - Image URL (use a hosting service like Imgur, or put in your `images/` folder)
   - Title, description, category
   - Your **monetized ad link** (Linkvertise, Adfly, Shorte.st, etc.)
4. Click **Add Image**
5. Click **📥 Export JSON** — this downloads an updated `data.json`
6. Go to GitHub → find `data.json` → click it → click the pencil ✏️ edit icon
7. Paste the new content, commit changes
8. Your live site updates within seconds!

### Option B — Edit data.json Directly
1. Open `data.json` in any text editor (Notepad, VS Code)
2. Add entries following this format:
```json
{
  "id": 5,
  "title": "My New Image",
  "description": "Description shown to visitors",
  "category": "AI",
  "thumbnail": "images/my-image.jpg",
  "downloadLink": "https://linkvertise.com/your-link",
  "dateAdded": "2026-06-18",
  "featured": false
}
```
3. Upload the updated `data.json` to GitHub

---

## 🖼️ Adding Your Own Images

### Method 1 — Local Images (Best Quality)
1. Put your image file in the `images/` folder
2. Name it simply: `cool-art.jpg`, `my-anime.png`
3. In the Owner Panel, set Image URL to: `images/cool-art.jpg`
4. Upload the image file to GitHub in the `images/` folder

### Method 2 — External Image URL
1. Upload your image to **Imgur** (https://imgur.com) — free image hosting
2. Right-click the image on Imgur → Copy Image Address
3. Paste that URL directly in the Owner Panel's Image URL field

---

## 🔗 Ad Link Setup

The download button redirects visitors to whatever URL you paste as the **Download Link**.

Popular monetized link services:
| Service | URL |
|---------|-----|
| Linkvertise | https://linkvertise.com |
| Adfly | https://adf.ly |
| Shorte.st | https://shorte.st |
| Ouo.io | https://ouo.io |

**Workflow:**
1. Create your monetized link at one of the above services
2. The destination URL is your actual image download (Google Drive, Mega, Dropbox, etc.)
3. Paste the **monetized link** (not the final download URL) into the Owner Panel

---

## 🌐 Custom Domain (Optional ~$10/yr)

If you want `www.pixelvault.art` instead of `github.io`:

1. Buy a domain at **Namecheap** or **GoDaddy**
2. In GitHub Pages Settings → add your custom domain
3. At your domain registrar, add a CNAME record pointing to `YOUR-USERNAME.github.io`
4. Enable **Enforce HTTPS** in GitHub Pages settings

---

## 🔄 Updating the Site After Changes

1. Make changes in Owner Panel → Export JSON
2. Go to GitHub repository
3. Click on `data.json` → click **Edit** (pencil icon)
4. Paste the new JSON content
5. Commit → site updates in ~30 seconds

---

## 🛡️ Security Notes

- The Owner Panel password is stored as a SHA-256 hash in your browser's localStorage
- The panel is accessible at `/owner.html` — keep your password strong
- For extra security, you can rename `owner.html` to something less obvious (e.g., `admin-xyz123.html`)
- The site is **read-only** for visitors — they cannot modify anything

---

## 💡 Tips

- **Featured images** appear first in the gallery with a ⭐ badge
- Add more categories in the Category Manager (e.g., Fantasy, Cyberpunk, Nature)
- The search bar filters by title, description, and category simultaneously
- Visitors can preview images in a fullscreen lightbox before downloading
- Images are lazy-loaded for fast page speed

---

*Built with HTML, CSS & JavaScript — No backend, no database, 100% free hosting.*
