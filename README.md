<div align="center">

<img src="docs/logo.svg" alt="Pocketfy logo" width="120" height="120" />

# Pocketfy

**Personal finance tracker for Android: private, offline and yours.**
Wallets, budgets, savings goals, analytics, reminders and home screen widgets, all stored on your phone. No account, no ads, no tracking.

<p>
  <img alt="Platform" src="https://img.shields.io/badge/platform-Android-3DDC84?style=flat-square&logo=android&logoColor=white" />
  <img alt="Offline first" src="https://img.shields.io/badge/data-offline%20first-F53E5F?style=flat-square" />
  <img alt="Built with" src="https://img.shields.io/badge/built%20with-React%20%C2%B7%20Capacitor-2563EB?style=flat-square" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-10B981?style=flat-square" />
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-8B5CF6?style=flat-square" />
</p>

<a href="../../releases/latest"><b>Download the latest APK</b></a>

</div>

---

## Screenshots

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-home.jpg" width="190" alt="Home" /><br /><sub>Home</sub></td>
    <td align="center"><img src="docs/screenshots/02-goals-categories.jpg" width="190" alt="Savings goals and categories" /><br /><sub>Goals and categories</sub></td>
    <td align="center"><img src="docs/screenshots/03-wallets.jpg" width="190" alt="Wallets" /><br /><sub>Wallets</sub></td>
    <td align="center"><img src="docs/screenshots/04-analytics.jpg" width="190" alt="Analytics" /><br /><sub>Analytics</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/05-category-breakdown.jpg" width="190" alt="Category breakdown" /><br /><sub>Category breakdown</sub></td>
    <td align="center"><img src="docs/screenshots/06-profile.jpg" width="190" alt="Edit profile" /><br /><sub>Profile</sub></td>
    <td align="center"><img src="docs/screenshots/07-themes-fonts.jpg" width="190" alt="Themes and fonts" /><br /><sub>Themes and fonts</sub></td>
    <td align="center"><img src="docs/screenshots/08-security-backup.jpg" width="190" alt="Security and backup" /><br /><sub>Security and backup</sub></td>
  </tr>
</table>
</div>

## Widgets

<div align="center">
<img src="docs/screenshots/09-widgets.jpg" width="360" alt="Pocketfy home screen widgets" />
<br /><sub>Pocketfy Mini and Pocketfy Balance, with a quick add button on both</sub>
</div>

## Features

**Money**
- Multiple wallets (cash, bank, mobile banking, savings and more), each with its own balance and color
- Income, expense and transfer transactions with categories, notes and tags
- 48 built-in categories, fully editable
- Monthly, weekly and per-category budgets with a live progress bar
- Savings goals with quick contribution buttons

**Insight**
- Daily, weekly, monthly and yearly analytics
- Animated category breakdown, cash flow trend and spending summaries
- Search and filter by wallet, category, type and date

**Everyday use**
- Reminders for bills and payments: once, daily, weekly, monthly or yearly, delivered as native notifications
- Home screen widgets: Pocketfy Balance and Pocketfy Mini, with a quick add button
- Fingerprint or PIN app lock
- Backup to a file, restore from a file, and share a backup anywhere

**Look and feel**
- AMOLED Dark, Dark and Light themes with edge to edge layout
- Eight accent colors and selectable fonts
- Haptic feedback on key actions

## Languages and currencies

**19 languages**

| | | | |
|---|---|---|---|
| English | বাংলা (Bangla) | हिन्दी (Hindi) | اردو (Urdu) |
| العربية (Arabic) | Español | Français | Deutsch |
| Italiano | Português | Русский (Russian) | Türkçe |
| 中文 (Chinese) | 日本語 (Japanese) | 한국어 (Korean) | Bahasa Indonesia |
| Malay | Thai | Vietnamese | |

Arabic and Urdu switch the layout to right to left.

**11 currencies**

| Code | Currency | Symbol |
|---|---|---|
| USD | US Dollar | $ |
| BDT | Bangladeshi Taka | ৳ |
| EUR | Euro | € |
| GBP | British Pound | £ |
| INR | Indian Rupee | ₹ |
| JPY | Japanese Yen | ¥ |
| PKR | Pakistani Rupee | ₨ |
| AED | UAE Dirham | د.إ |
| SAR | Saudi Riyal | ﷼ |
| MYR | Malaysian Ringgit | RM |
| SGD | Singapore Dollar | S$ |

Language and currency can be chosen during setup and changed later from Edit Profile.

## Install

1. Open the [Releases](../../releases/latest) page and download `Pocketfy.apk`.
2. Open the file on your phone. If Android asks, allow installs from your browser or file manager.
3. Launch Pocketfy and follow the short setup.

Updates install over the existing app and keep your data, because every release is signed with the same key.

## Your data stays with you

Pocketfy has no server and no account. Everything is stored locally on your device. Use **Backup Data** to save a copy as a `.json` file and **Restore Backup** to load it again, for example when moving to a new phone.

## Build from source

Requirements: Node.js 22 and, for the APK, JDK 21.

```bash
npm ci
npm run dev        # run in the browser
npm run build      # production web build
```

The Android project is generated in CI. See `.github/workflows/build.yml` and `native/setup.py` for the full pipeline: web build, Capacitor sync, native widget and plugin files, then a signed APK. Pushing a tag such as `v1.0.1` builds the APK and publishes it as a release.

Release signing uses two repository secrets, `KEYSTORE_BASE64` and `KEYSTORE_PASSWORD`. The keystore itself is never committed.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS, Motion, Capacitor 8 with native Kotlin widgets and plugins.

## Credits

The app icon is the Pocket icon from the [selfh.st icon set](https://dashboardicons.com/icons/external/selfhst/pocket), via Dashboard Icons.

## Buy me a coffee

If Pocketfy is useful to you, you can support its development with crypto.

| Network | Address |
|---|---|
| USDT (TRC20) | `TMoPwVpeC8A2yTc5qotKj8gVXaGTqQwc3L` |
| BNB (BEP20) | `0x068ff5934e0c30d8763012a6faa0033e7fdcc455` |
| Binance UID | `899350787` |

Thank you for the support.

## License

Released under the MIT License. Copyright (c) 2026 Anik.
