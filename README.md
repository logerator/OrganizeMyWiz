# OrganizeMyWiz

A website for keeping track of Wizard101 across several accounts and wizards. It replaces the "Wiz pets" Google Sheet.

- **Today**: everything that needs doing right now: daily assignments, gardens ready to check, pets in training, upcoming hatches, snacks and routines.
- **Pets**: every pet with its wizard, role, goal and talents. You can search, and filter by wizard and role.
- **Hatch planner**: parent + parent (+ kiosk pet) and the goal for each hatch. Status goes Planned → Waiting → Hatched. A hatched plan can add the baby to your pets.
- **Daily assignments**: one per wizard. Each counts down 24 hours from when you mark it done.
- **Gardening**: gardens you name yourself. Stages are Seedling → Young (5h 23m) → Mature (12h) → Elder (90h). A garden **only moves on when you check on it**, never by itself.
- **Routines**: reusable checklists, such as *Noob hatching 101*.
- **Settings**: add, edit and reorder wizards; sign in to sync; download or load a backup.

The first time it opens, it loads the pets, hatch plans, snacks and hatching routine from the sheet.

## Run it on your computer

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints. `npm test` runs the tests. `npm run build` makes the site in `dist/`.

## Syncing your phone and PC (Firebase)

Without this step, the app saves data only in the browser you are using. To share the same data across devices:

1. Go to <https://console.firebase.google.com>, create a project, and register a **Web app** in it.
2. Copy the config it shows into `src/firebase-config.ts`. These values are not secret.
3. In **Build → Authentication → Sign-in method**, turn on **Google**.
4. In **Authentication → Settings → Authorized domains**, add `logerator.github.io`, or wherever the site is hosted.
5. In **Build → Firestore Database**, create a database. Then open its **Rules** tab and paste in the contents of `firestore.rules`, so each person can only read their own data.
6. Open the app, go to **Settings**, and press **Sign in with Google**. The first time, the data already on that device is copied into your account. After that, every device where you sign in shows the same data, and changes made offline are sent once you reconnect.

## Putting it online (GitHub Pages)

1. In the GitHub repository, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
2. Every push to `main` then tests, builds and publishes the site to `https://logerator.github.io/OrganizeMyWiz/`.
3. On your phone, open that address and choose **Add to Home Screen** so it opens like an app.
