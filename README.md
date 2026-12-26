# Sika Receipts

A receipt app for people who sell on WhatsApp. Plain HTML and JavaScript: no build step and no server code.

## Put it online

Unzip the project first. The host must serve HTTPS, which all of these do.

- **Netlify**: open https://app.netlify.com/drop and upload the `receipt-app` folder.
- **GitHub Pages**: put these files in a repository, then turn on Pages in the repository's settings.
- **Vercel**: import the repository. Choose no framework and leave the build command empty.

Open the link on a phone and choose "Add to Home screen" from the browser menu to install it.

## Try it on a computer

    python3 -m http.server 8000

Then open http://localhost:8000

## Change it

- App name: `index.html` (title and header) and `manifest.webmanifest`
- Payment methods and currencies: top of `app.js`
- Colours: `:root` in `index.html`; the receipt picture uses `INK` and `RED` in `app.js`

## Where data is kept

Each seller's receipts are stored in their own browser (localStorage). They are not sent to you or to any server, and do not sync between phones. "Save a backup" and "Restore" under My shop move them.

Moving the app to a different web address starts sellers with an empty app, so set up your final domain before they begin.
