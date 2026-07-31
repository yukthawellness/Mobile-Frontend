# Yuktha app icons

This directory contains the store and native source assets supplied in `AppIcons.zip`.

- `stores/appstore.png`: 1024 px App Store artwork.
- `stores/playstore.png`: 512 px Play Store artwork.
- `ios/AppIcon.appiconset`: complete legacy Xcode app-icon catalog.
- `android/mipmap-*`: complete legacy Android launcher mipmaps.
- `android/adaptive-foreground.png`: Android adaptive icon source.

The Expo build uses:

- `assets/icon.png` for the default app icon and web favicon.
- `assets/AppIcon.icon` for the iOS Icon Composer asset.
- `assets/adaptive-icon.png` for Android adaptive launchers.
- `assets/notification-icon.png` for Android monochrome themed and notification icons.

`distribution/` is excluded from EAS uploads because these source/store assets are not
runtime resources. Keep them in the repository for store submissions and bare native builds.
