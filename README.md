# gymTracker

A phone app for logging your sets at the gym and seeing whether you are getting stronger.

There is no account. Your data is stored on your phone, and you can sync it with your own server if you want.

## Features

- **Workout**: log exercise, weight, reps and optional RIR (reps in reserve). The form fills in your last set.
- **Programs**: group exercises into programs, such as "Push day".
- **Calendar**: look back at any day's workout.
- **Progress**: follow your estimated one-rep max and your body weight.
- **Settings**: English or French, kg or lb, and Light, Dark or Everforest theme.
- **Sync** (optional): keep a copy of your data on your own server, and share it between phones.

## Run it

You need [Node.js](https://nodejs.org) and the [Expo Go](https://expo.dev/go) app on your phone.

```bash
git clone https://github.com/JeanNicG/JN-GYM-TRACKER.git
cd JN-GYM-TRACKER
npm install
npm start
```

Then scan the QR code with your phone.

## Sync with your own server

You need Docker with the Compose plugin, and a domain on Cloudflare. The server is reached through a Cloudflare Tunnel, so it opens no port.

1. In the Cloudflare dashboard, create a tunnel of type Cloudflared and copy the install command it shows. Do not run it: the setup only needs the token inside.
2. Add a public hostname to the tunnel, such as `gym.example.com`, with the service `http://sync:8080`.
3. On the server, run the setup and answer its two questions:

```bash
git clone https://github.com/JeanNicG/JN-GYM-TRACKER.git
cd JN-GYM-TRACKER/server
./setup.sh
```

4. Scan the QR code with your phone and tap **Copy link**. In the app, open **Settings**, paste it in **Server address**, then press **Sync now**.

Run `./setup.sh` again to show the code for another phone. Press Enter at the second question to keep the current tunnel token.

- Each sync copies all the data one way. If the phone and the server both changed since the last sync, the app asks which copy to keep. It does not merge them.
- The language, theme and weight unit are not synced.
- The address is public, and the token in your link is what protects the data, so keep the link private. Do not put a Cloudflare Access login on the hostname: the app cannot pass it.
- The data is in the `sync-data` volume: `data.json`, and `previous.json` for the copy it replaced. To back it up: `docker compose cp sync:/data ./backup`.
- If the server loses its data, do not restore a backup while a phone still has the data: the phones would take the older copy. Start the server empty and sync from your most up-to-date phone first.

## Development

| Command | What it does |
| --- | --- |
| `npm test` | Run the tests |
| `npm run typecheck` | Check the types |
| `npm run lint` | Check the code style |
| `npm run migration <name>` | Create a database migration |

Built with Expo, React Native, TypeScript and SQLite.
