# Complete Guide: 80mm Thermal POS Printer IP Printing (Bills & KOT)

This guide covers everything needed to print **Customer GST Bills** and **Kitchen Order Tickets (KOT)** from the Jevan Restaurant Management System directly to **80mm ESC/POS thermal printers** (Epson, Rugtek, TVSE, Xprinter, Rongta, Everycom, Citizen, etc.) over a **LAN / Wi-Fi IP Address** on **TCP port `9100`**.

---

## 1. Architecture Overview (2 Supported Modes)

| Deployment Type | `PRINT_MODE` | How It Works |
|---|---|---|
| **Local LAN Server** (PC inside restaurant) | `direct-tcp` | Backend sends raw ESC/POS bytes straight over LAN to `192.168.1.100:9100` (Billing) and `192.168.1.101:9100` (Kitchen KOT). |
| **Cloud Server** (Render / Railway / VPS) | `relay-queue` | Cloud backend saves `PrintJob` in MongoDB. A tiny script (`npm run relay`) running on any restaurant PC pulls pending jobs every 1.5s and sends them to the local LAN printer IP:9100. |
| **Testing / No Hardware Yet** | `preview-only` | Generates the exact 48-character 80mm receipt & KOT preview without trying to open a TCP socket. |

> **Recommended for restaurants using Vercel + Render/Railway:** Use `relay-queue` so staff can open the POS/Captain app from **any phone, tablet, or browser** and KOTs/Bills automatically print on your local 80mm LAN printers—with **zero router port forwarding** and **no public static IP required from your ISP**!

---

## 2. Step-by-Step Hardware & Static IP Setup

### Step 1: Connect Printers to the Same Router as Your Billing PC
- Plug an **Ethernet (LAN) cable** from each 80mm thermal printer into your restaurant's Wi-Fi router / network switch (Ethernet is far more reliable than Wi-Fi for kitchen KOTs).
- Suggested IP Plan:
  - **Billing Counter 80mm Printer:** `192.168.1.100`, Port `9100`
  - **Kitchen KOT 80mm Printer:** `192.168.1.101`, Port `9100`
  - *(Optional)* **Bar Printer:** `192.168.1.102`, Port `9100`

### Step 2: Find the Printer's Current IP (Self-Test Print)
1. Power **OFF** the thermal printer.
2. Press and **hold the `FEED` button**.
3. Turn power **ON** while holding `FEED` for 3–5 seconds, then release.
4. The printer prints a **Self-Test Slip** showing:
   - `IP Address` (e.g., `192.168.1.87` or `192.168.0.100`)
   - `Subnet Mask` (usually `255.255.255.0`)
   - `Gateway` (usually `192.168.1.1`)
   - `MAC Address` (e.g., `AA:BB:CC:11:22:33`)

### Step 3: Lock a Static IP (So It Never Changes After a Power Cut!)
- **Method A (Best — Router DHCP Reservation):**
  1. Open your router admin page (e.g., `http://192.168.1.1`).
  2. Go to **DHCP / LAN -> Address Reservation**.
  3. Bind the **Billing Printer MAC** to `192.168.1.100` and the **Kitchen Printer MAC** to `192.168.1.101`.
  4. Reboot the printers once.
- **Method B (Printer Web UI):**
  1. Open the printer's current IP in a browser (e.g., `http://192.168.1.87`).
  2. Change IP Mode from **DHCP** to **Static**, enter `192.168.1.100` (Billing) / `192.168.1.101` (Kitchen), Subnet `255.255.255.0`, Gateway `192.168.1.1`, and save.

> **Important:** Make sure the printer's subnet (`192.168.1.x` vs `192.168.0.x`) matches your restaurant router!

---

## 3. Verify Network Reachability from Windows PC

Open **PowerShell** on the restaurant Billing PC and run:

```powershell
# Test Billing Printer
Test-NetConnection -ComputerName 192.168.1.100 -Port 9100

# Test Kitchen KOT Printer
Test-NetConnection -ComputerName 192.168.1.101 -Port 9100
```

You should see: **`TcpTestSucceeded : True`**.

If it says `False`:
1. Confirm the printer is ON and Ethernet link LED is blinking.
2. Confirm PC and printer are on the same router/subnet (not on a "Guest Wi-Fi" network — guest networks isolate LAN devices!).
3. Run `ipconfig` and check your PC's IPv4 (e.g., `192.168.1.25`). The first 3 numbers must match the printer (`192.168.1.x`).

---

## 4. Configure the Printer IPs in Jevan Restaurant Software

1. Open **POS Billing App -> Settings** (or call `PUT /api/settings`).
2. Enter:
   - **Billing 80mm Printer IP:** `192.168.1.100` (Port `9100`, Paper Width `80mm`, **48 chars/line**)
   - **Kitchen KOT 80mm Printer IP:** `192.168.1.101` (Port `9100`, Paper Width `80mm`, **Buzzer ON**, **Auto-Cut ON**)
   - **Print Delivery Mode:**
     - `direct-tcp` if backend runs inside the restaurant LAN
     - `relay-queue` if backend runs on Render / Railway / VPS
3. Click **Save Configuration** (saved permanently in MongoDB).

---

## 5. Send a Real Test Slip

### Option A: From the Interactive Test Console
1. Open `http://localhost:5000/test-console` (or `https://<your-api>/test-console`).
2. Sign in as **Owner** (`owner` / `owner123`).
3. Click **Test Billing IP** and **Test Kitchen IP**.
4. Both printers should cut and print:
   ```text
   ================================================
               JEVAN FAMILY RESTAURANT
              PRINTER CONNECTION TEST OK
   ------------------------------------------------
   IP Address:                   192.168.1.100:9100
   Paper Width:                     80mm (48 chars)
   ================================================
   ```

### Option B: From POS Billing Modal
- Click any table -> **Print Bill** or **Print KOT** -> click **80mm IP Bill Print** / **80mm IP KOT Print**.

---

## 6. Running the Local Print Relay (for Cloud-Hosted Backend)

If your backend is deployed to **Render / Railway / AWS**:
1. On the restaurant billing PC (must have Node.js 18+ installed), copy the `backend/print-relay/relay.js` folder.
2. Open PowerShell in `backend/`:
   ```powershell
   $env:API_URL="https://your-backend.onrender.com"
   $env:PRINT_RELAY_KEY="your-secret-relay-key-from-env"
   npm run relay
   ```
3. You'll see:
   ```text
   Jevan 80mm Thermal Print Relay Started
   Cloud API: https://your-backend.onrender.com
   Polling every 1500ms...
   ```
4. **Auto-start on Windows boot (so staff never have to launch it manually):**
   - Press `Win + R` -> type `shell:startup` -> press Enter.
   - Create a `start-jevan-relay.bat` file inside that folder:
     ```bat
     @echo off
     cd /d "C:\jevan-restaurant-system\backend"
     set API_URL=https://your-backend.onrender.com
     set PRINT_RELAY_KEY=your-secret-relay-key
     node print-relay/relay.js
     ```
   - *(Even better for production: run it with `pm2` + `pm2-windows-startup` or NSSM as a Windows Service so it restarts automatically on crash!)*

---

## 7. Quick Troubleshooting Table

| Problem | Likely Cause | Fix |
|---|---|---|
| `Printer unreachable ... ECONNREFUSED` | Wrong port or printer does not use RAW 9100 | Verify port `9100` in printer web UI; ensure RAW TCP/JetDirect is enabled. |
| `Printer timeout connecting to 192.168.1.100:9100` | Wrong IP, printer offline, or Guest Wi-Fi isolation | Reprint Self-Test slip, verify IP matches router subnet, turn off AP Isolation. |
| Garbled / weird characters printed | Printer is using wrong emulation mode | Switch printer DIP switch/web setting to **ESC/POS** mode. |
| Right side text wraps weirdly | Printer configured for 58mm instead of 80mm | Confirm paper roll is **80mm** and `charsPerLine: 48` (or set `58mm` / `32` chars if using a 58mm roll). |
| Paper doesn't cut automatically | `autoCut` disabled or model lacks cutter | Keep `autoCut: true` in printer settings; check blade jam if cutter clicks. |
| Cloud orders don't print in restaurant | `PRINT_MODE` is still `preview-only`, or `relay.js` isn't running | Set `PRINT_MODE=relay-queue` on cloud backend & start `npm run relay` on billing PC. |
| Print fails after power cut | Router assigned a new DHCP IP | Set a **DHCP Reservation** (Section 2, Step 3). |
