# Render Deployment Guide — Aurelia Global Relief

This repository is organized to deploy directly to **Render** as a Node.js Web Service (`render.yaml` + `.node-version` + `server.ts`).

## Option A: Blueprint Deploy (`render.yaml`)
1. Push this project to GitHub/GitLab.
2. In the Render Dashboard, click **New → Blueprint** and select your repository.
3. Render automatically reads `render.yaml`:
   - **Runtime**: Node (`22.23.5` from `.node-version`)
   - **Build Command**: `npm install --include=dev && npm run build`
   - **Start Command**: `npm start` (`node server.ts`)
   - **Health Check Path**: `/api/health`
4. Enter `ADMIN_USERNAME` and `ADMIN_PASSWORD` when prompted (or leave unset to use the pre-provisioned console credential).

## Option B: Manual Web Service Setup
If creating a **Web Service** manually in Render:
- **Runtime**: `Node`
- **Build Command**: `npm install --include=dev && npm run build`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV` = `production`
  - `SESSION_SECRET` = any random 32+ character string
  - `ADMIN_USERNAME` = optional override username
  - `ADMIN_PASSWORD` = optional override password
  - `DATA_DIR` = optional path (for example `/var/data`) if you attach a Render Persistent Disk so PayPal/Crypto wallet changes, donations, and reviews persist across redeploys.
