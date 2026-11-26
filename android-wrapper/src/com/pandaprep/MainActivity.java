package com.pandaprep;

import android.app.Activity;
import android.content.res.AssetManager;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;
import android.os.Build;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private WebView webView;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(false);

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        webView.setWebViewClient(new AssetClient(getAssets()));
        setContentView(webView);
        String hostedUrl = "";
        try {
            Bundle metadata = getPackageManager().getApplicationInfo(getPackageName(), PackageManager.GET_META_DATA).metaData;
            if (metadata != null) hostedUrl = metadata.getString("com.pandaprep.SERVER_URL", "");
        } catch (PackageManager.NameNotFoundException ignored) { }
        android.net.Uri hosted = android.net.Uri.parse(hostedUrl);
        webView.loadUrl("https".equals(hosted.getScheme()) && hosted.getHost() != null ? hostedUrl : "https://" + APP_HOST + "/index.html");
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private static final class AssetClient extends WebViewClient {
        private final AssetManager assets;

        private AssetClient(AssetManager assets) {
            this.assets = assets;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (!"https".equals(request.getUrl().getScheme()) || !APP_HOST.equals(request.getUrl().getHost())) return null;
            return openAsset(request.getUrl().getPath());
        }

        @SuppressWarnings("deprecation")
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
            android.net.Uri uri = android.net.Uri.parse(url);
            if (!"https".equals(uri.getScheme()) || !APP_HOST.equals(uri.getHost())) return null;
            return openAsset(uri.getPath());
        }

        private WebResourceResponse openAsset(String path) {
            if (path == null || path.contains("..")) return null;
            String assetPath = path.startsWith("/") ? path.substring(1) : path;
            if (assetPath.isEmpty()) assetPath = "index.html";
            try {
                InputStream stream = assets.open(assetPath, AssetManager.ACCESS_STREAMING);
                return new WebResourceResponse(contentType(assetPath), "UTF-8", stream);
            } catch (IOException ignored) {
                return null;
            }
        }

        private static String contentType(String path) {
            String lower = path.toLowerCase(Locale.US);
            if (lower.endsWith(".html")) return "text/html";
            if (lower.endsWith(".js")) return "application/javascript";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".webp")) return "image/webp";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".mp3")) return "audio/mpeg";
            if (lower.endsWith(".wav")) return "audio/wav";
            if (lower.endsWith(".woff2")) return "font/woff2";
            return "application/octet-stream";
        }
    }
}
