# 🌶️ Café Spice — QR Table Ordering System

[![CI](https://github.com/Umarfaaruk/-QR-Table-Ordering-System/actions/workflows/ci.yml/badge.svg)](https://github.com/Umarfaaruk/-QR-Table-Ordering-System/actions/workflows/ci.yml)

A QR table ordering web app for restaurants. Guests scan the QR code on their
table and order from their phone, the order appears **live** on the kitchen
screen, and the guest watches its status change from received to ready.

**Live demo:** <https://qr-table-ordering-system.vercel.app>

> **Runs without a backend.** Without Firebase settings the app starts in
> **Demo Mode**: sample menu, simulated orders, and data saved in your browser.
> Orders sync between tabs of one browser. To sync between devices (a guest's
> phone and the kitchen laptop), [connect Firebase](#3-optional-connect-firebase).

---

## ✨ Features

| Interface | Route | What it does |
|-----------|-------|--------------|
| 🏠 **Landing** | `/` | Product intro + entry points to all three demos |
| 📱 **Customer Menu** | `/menu/:tableId` | Mobile ordering: categories, cart, special instructions, live order status |
| 👨‍🍳 **Kitchen Display** | `/kitchen` | Real-time order board, status flow, sound alerts, live clock. Staff login when Firebase is connected |
| ⚙️ **Admin Panel** | `/admin` | Menu management, QR generator, order history & revenue |

**Highlights**
- 🔴 **Real-time sync** via Firestore `onSnapshot` (orders flow from customer → kitchen instantly)
- 🔔 Subtle "ding" sound on the kitchen screen when a new order arrives (Web Audio — no asset needed)
- 🟢 Veg / non-veg indicators, ₹ pricing, item emojis
- 📍 Live order tracking for the guest after ordering
- 📲 QR code generation + **Print All** sheet for every table
- 🔐 Admin login (Firebase Auth, with a demo-mode fallback)
- 💀 Skeleton loaders, empty states, and toast error handling throughout
- 📱 Fully responsive — mobile-first customer menu, multi-column kitchen grid

---

## 🧱 Tech Stack

- **React 19 + TypeScript + Vite**
- **Tailwind CSS** for styling
- **Firebase Firestore** — real-time database
- **Firebase Auth** — admin login
- **react-router-dom** — routing
- **qrcode.react** — QR generation
- **Vitest** and **ESLint** — tests and linting
- **react-hot-toast** — notifications
- **lucide-react** — icons

---

## 🚀 Getting Started

Needs Node.js 22.13 or newer.

### 1. Install

```bash
npm install
```

### 2. Run (Demo Mode — zero config)

```bash
npm run dev
```

Open <http://localhost:5173>. That's it — explore all three interfaces with mock data.

Open `/kitchen` in one tab and `/menu/table-5` in another to watch an order you
place flow straight onto the kitchen board.

### 3. (Optional) Connect Firebase

1. Create a project at <https://console.firebase.google.com>.
2. Add a **Web App** and copy the config.
3. Enable **Cloud Firestore** and **Email/Password Authentication**.
4. Copy the env template and fill it in:

   ```bash
   cp .env.example .env
   ```

   ```env
   VITE_FIREBASE_API_KEY=your-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-app.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=000000000000
   VITE_FIREBASE_APP_ID=1:000:web:abc123
   ```

5. Create a staff user in **Authentication → Users** and copy its **User UID**.
6. In **Firestore → Data**, create a collection named `admins` and add a document
   whose **document ID is that UID** (it can have any field, e.g. `name`). Only
   users listed there can open the kitchen board or change the menu.
7. Deploy the security rules:

   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project your-project-id
   ```

For the deployed site, add the same `VITE_FIREBASE_*` variables in
**Vercel → Project → Settings → Environment Variables** and redeploy.

The sample menu is copied into Firestore the first time you edit the menu.

Restart `npm run dev` — the app now uses your live Firebase backend.

> Without `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID` the app stays in Demo Mode.

---

## 🔑 Demo Credentials

Admin Panel login (Demo Mode):

```
Email:    admin@cafespice.com
Password: demo1234
```

On the login screen there's a one-tap **"autofill demo credentials"** button.

---

## 🗂️ Firestore Collections

| Collection | Written by | Read by | Shape |
|------------|------------|---------|-------|
| `orders` | Customer menu | Kitchen + Admin; a guest can follow their own order | `{ orderId, tableId, tableNumber, items[], totalAmount, status, specialInstructions, timestamp }` |
| `menuItems` | Admin | Customer menu | `{ name, description, price, category, isVeg, emoji, image? }` |
| `admins` | Firebase console | Security rules | Document ID = staff user's UID |

**Order status flow:** `pending → preparing → ready → completed`

[`firestore.rules`](./firestore.rules) lets anyone read the menu and place a
valid pending order. Listing orders, changing a status and editing the menu need
a user in `admins`.

**Before taking real payments:** order totals are calculated in the guest's
browser and are not verified on a server, so bill from the menu price or add a
Cloud Function that checks them.

---

## 📁 Project Structure

```
src/
  pages/
    Landing.tsx          # / — product intro
    CustomerMenu.tsx     # /menu/:tableId — mobile ordering + success screen
    KitchenDisplay.tsx   # /kitchen — real-time KDS board
    AdminPanel.tsx       # /admin — dashboard (Menu / QR / History tabs)
    AdminLogin.tsx       # login gate for the admin panel
  components/
    MenuCard.tsx         # customer menu item card
    CartDrawer.tsx       # bottom-sheet cart + special instructions
    OrderCard.tsx        # kitchen order ticket with status actions
    QRGenerator.tsx      # table QR grid + download/print
    MenuItemModal.tsx    # add/edit menu item form
    FoodImage.tsx        # dish photo with emoji fallback
    ErrorNotice.tsx      # shown when data fails to load
    VegBadge.tsx         # veg/non-veg indicator
    AuroraBackground.tsx # animated page background
  firebase/
    config.ts            # Firebase init + demo-mode detection
    orderService.ts      # place/subscribe/update orders
    menuService.ts       # CRUD for menu items
    authService.ts       # admin sign-in / sign-out
    demoStore.ts         # browser-local real-time store for demo mode
  hooks/
    useOrders.ts         # live orders subscription (+ new-order callback)
    useMenuItems.ts      # menu loading with loading/error state
    useAuth.ts           # admin auth state
    useEscapeKey.ts      # close dialogs with Escape
  types/index.ts         # shared domain types
  data/menuData.ts       # hardcoded Café Spice demo menu
  utils/                 # formatting, table ids, storage, ding sound
firestore.rules          # Firestore security rules
firebase.json            # Firebase CLI config
```

---

## 📸 Demo Screenshots Guide

To capture a compelling set of screenshots for restaurant owners:

1. **Landing** (`/`) — the hero "Smart Ordering. Zero Wait." with the three demo buttons.
2. **Customer Menu** (`/menu/table-5`) on a phone-width viewport — show a few items
   added and the floating cart bar at the bottom.
3. **Cart drawer** — open the cart, add a special instruction.
4. **Order success** — the "Order Placed! 🎉" confirmation with the order summary.
5. **Kitchen Display** (`/kitchen`) — a full board of colour-coded tickets
   (red = pending, gold = preparing, green = ready). Tip: keep it open for a
   minute so demo orders accumulate.
6. **Admin → QR Codes** — the generated grid; great for the "Print All" story.
7. **Admin → Order History** — the revenue summary cards + order table.

> Tip for live demos: open `/kitchen` and `/menu/table-5` in two tabs and place an
> order. With Firebase connected, use a laptop for the kitchen and a phone for the menu.

---

## 📜 Scripts

```bash
npm run dev       # start dev server (http://localhost:5173)
npm run build     # type-check + production build
npm run preview   # preview the production build locally
npm run lint      # ESLint
npm test          # unit tests
```

---

Built for local restaurants in Hyderabad 🍛
