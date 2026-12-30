# gymTracker

A phone app for logging your sets at the gym and seeing whether you are getting stronger.

There is no account and no server. Your data is stored on your phone.

## Features

- **Workout**: log exercise, weight, reps and optional RIR (reps in reserve). The form fills in your last set.
- **Programs**: group exercises into programs, such as "Push day".
- **Calendar**: look back at any day's workout.
- **Progress**: follow your estimated one-rep max and your body weight.
- **Settings**: English or French, kg or lb, and Light, Dark or Everforest theme.

## Run it

You need [Node.js](https://nodejs.org) and the [Expo Go](https://expo.dev/go) app on your phone.

```bash
git clone https://github.com/JeanNicG/JN-GYM-TRACKER.git
cd JN-GYM-TRACKER
npm install
npm start
```

Then scan the QR code with your phone.

## Development

| Command | What it does |
| --- | --- |
| `npm test` | Run the tests |
| `npm run typecheck` | Check the types |
| `npm run lint` | Check the code style |
| `npm run migration <name>` | Create a database migration |

Built with Expo, React Native, TypeScript and SQLite.
