# FreshKeep — Desktop Frontend

A desktop-first food expiry and household food-safety dashboard built with **vanilla HTML, CSS, and JavaScript**. No framework, package installation, or backend is required.

## Files

- `index.html` — app shell and navigation
- `styles.css` — layout, responsive styles, components, and colors
- `app.js` — page rendering, sample data, interactions, warnings, and local persistence

## Run it

1. Extract the ZIP file.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox, or Safari).
3. Start with the sample household and food items, or add your own.

For a local development server (optional):

```bash
cd FreshKeep_Desktop_Frontend
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Included features

- Dashboard with food-expiry counts, expiring items, and household alerts
- Food inventory with search, category/status filters, edit, delete, and mark-as-used actions
- Add-food form with optional image upload and expiry date
- Recipe suggestions based on selected inventory ingredients and selected household members
- Family member management with allergy and medical-condition fields
- Notification panel and reminder preferences
- Browser-local persistence using `localStorage`
- Desktop-first layout with responsive behavior for smaller screens

## Important notes

- This is a **frontend prototype**. It does not include a server, database, login, cross-device synchronization, scheduled push notifications, barcode scanning, or real AI recipe generation.
- Data is stored in the browser profile on the current device. Clearing browser site data may remove it.
- Uploaded food images are saved as browser-local data, so keep image files small.
- Allergy and health-condition matching is a basic keyword-based reminder, not a medical assessment. Always check product labels, ingredients, cross-contamination risks, and professional advice where appropriate.
- The app uses Google Fonts when internet access is available and falls back to system fonts otherwise.

## Reset demo data

Open the browser developer console and run:

```js
localStorage.removeItem('freshkeep-desktop-v1');
location.reload();
```
