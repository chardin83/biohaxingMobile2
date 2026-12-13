# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

Use the Node.js version specified in `.nvmrc`. With [nvm](https://github.com/nvm-sh/nvm), run `nvm install` and `nvm use` in the project directory before starting the app.

1. Install dependencies

   ```bash
   npm install
   ```

   After upgrading to Expo SDK 57, run `cd ios && pod install` on macOS and commit the updated `ios/Podfile.lock` before building iOS.

2. Start the app with local mobile for debugging

   ```bash
    REACT_NATIVE_PACKAGER_HOSTNAME=192.168.68.74 npx expo start --lan -c
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Linting

Run `npm run lint` with Node.js 22.13+ in the 22.x series, 24.3+ in the 24.x series, or 26+. ESLint 10 uses replacement React and import plugins because the previous React Native config does not support ESLint 10. The migration removes its inline-style, Flow, JSX duplicate-prop and undefined-component, string-ref, and self-closing-component checks; the remaining rules are not identical.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
