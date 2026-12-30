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

1. In the Cloudflare dashboard, create a tunnel of type Cloudflared. Copy the install command it shows, but do not run it: it contains the token that the setup needs. Keep the page open.
2. On the server, run the setup and paste that command when it asks for the tunnel token. The setup then connects the tunnel with Docker:

```bash
git clone https://github.com/JeanNicG/JN-GYM-TRACKER.git
cd JN-GYM-TRACKER/server
./setup.sh
```

3. Go back to the Cloudflare page. Once it shows the tunnel as connected, continue and add a public hostname, such as `gym.example.com`, with the service `http://sync:8080`.
4. Type that address in the setup, which is waiting for it. It checks the connection and shows a QR code.
5. Scan the QR code with your phone and tap **Copy link**. In the app, open **Settings**, paste it in **Server address**, then press **Sync now**.

Run `./setup.sh` again to show the code for another phone. Press Enter at the first question to keep the current tunnel token.

The setup creates the sync token for you and keeps it in `server/.env`. To replace it, for example if your link leaked, delete the `SYNC_TOKEN` line from that file and run `./setup.sh` again. Then connect each phone with the new link.

To write `server/.env` yourself instead, copy `server/.env.example` and fill in both values. Generate the sync token with `openssl rand -hex 16`.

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
