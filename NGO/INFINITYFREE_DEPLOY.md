# InfinityFree Hosting Deployment Guide — Aurelia Global Relief

This project is pre-configured to deploy directly onto **InfinityFree** (Apache + PHP 8 hosting) without needing Node.js on the server.

## 1. Build the InfinityFree Package
Run:
```bash
npm run build
```

This generates the complete, self-contained **`dist/`** directory organized specifically for InfinityFree's `htdocs/` root:
- `dist/index.html` — Compiled application entry
- `dist/.htaccess` — Apache rewrite rules routing `/api/*` to PHP and preserving `Authorization` headers + SPA fallback
- `dist/assets/` — Minified JS & CSS bundles
- `dist/src/assets/images/` — High-resolution documentary field imagery
- `dist/api/index.php` — PHP 8 backend handling PayPal tag config, Crypto wallet addresses, live Donations Ledger, Patron Reviews, and Admin authentication
- `dist/data/.htaccess` — Blocks direct public HTTP access to the JSON store

## 2. Upload to InfinityFree
1. Open your InfinityFree **Control Panel → Online File Manager** (or connect via FTP/FileZilla to `ftpupload.net`).
2. Navigate into the **`htdocs/`** folder (or your addon/custom domain's mapped folder shown under **Domains → Directory Status** in the InfinityFree Client Area).
3. Upload **all files and folders from INSIDE `dist/`** directly into `htdocs/` — so that **`htdocs/index.html`**, **`htdocs/.htaccess`**, **`htdocs/api/index.php`**, **`htdocs/assets/`**, **`htdocs/data/.htaccess`**, and **`htdocs/src/`** sit directly in `htdocs/` (NOT inside `htdocs/dist/`).
4. Make sure hidden dotfiles (`.htaccess` and `data/.htaccess`) are uploaded—in FileZilla enable **Server → Force showing hidden files**.
5. Ensure PHP 8.1+ is active in **Alter PHP Config** inside your InfinityFree panel (enabled by default).
6. Visit your domain—the 3D globe, documentary theatre, PayPal/Crypto donation portal, Patron Ledger reviews, and Admin Console (`Admin` in the header or footer) will work immediately.

## 3. Fixing "403 Forbidden" on InfinityFree
If InfinityFree displays **403 Forbidden**:
1. **Check the folder**: Verify `index.html` (all lowercase) is **directly inside `htdocs/`** (not inside `htdocs/dist/` or `htdocs/public/`).
2. **Check addon/subdomain root**: In InfinityFree Client Area → **Domains**, check which folder your domain points to (addon domains often use `yourdomain.com/htdocs/` instead of the root `htdocs/`).
3. **Check `dist/` build**: Never upload only the raw source `src/` folder without running `npm run build` first; always upload the compiled `dist/` contents.
4. **Verify `.htaccess`**: Confirm `htdocs/.htaccess` matches the updated file generated in `dist/.htaccess` (`DirectoryIndex index.html index.php`).

