# PandaPrep Android release wrapper

This small native shell packages the production Vite build in `dist/client`
as an installable Android APK. Build it from the `lingoloot` directory with:

```sh
./android-wrapper/build-release.sh
```

The release APK is written to `android-wrapper/out/PandaPrep-release.apk`.
