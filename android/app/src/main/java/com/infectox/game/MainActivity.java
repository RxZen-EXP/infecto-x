package com.infectox.game;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Process;
import android.util.Log;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

import org.json.JSONObject;

/** Conteneur Android : affiche le jeu et branche la mise à jour sur la page. */
public class MainActivity extends Activity {

    private static final String TAG = "InfectoX";
    private static final String START_URL = "https://appassets.androidplatform.net/index.html";

    private WebView webView;
    private WebViewAssetLoader assetLoader;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        try {
            AssetSeeder.seedIfNeeded(this);
        } catch (Exception error) {
            Log.e(TAG, "Copie initiale impossible", error);
        }

        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.InternalStoragePathHandler(
                        this, AssetSeeder.webDir(this)))
                .build();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#070909"));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setAllowFileAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.addJavascriptInterface(new Bridge(), "AndroidApp");
        webView.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
        });

        setContentView(webView);
        webView.loadUrl(START_URL);
    }

    /** Fonctions appelées depuis js/updater.js */
    private class Bridge {

        @JavascriptInterface
        public String platform() {
            return "android";
        }

        @JavascriptInterface
        public void check() {
            new Thread(() -> {
                final String json = Updater.check(MainActivity.this);
                postJs("window.__infectoUpdateCheck && window.__infectoUpdateCheck(" + json + ")");
            }).start();
        }

        @JavascriptInterface
        public void install(final String zipUrl) {
            new Thread(() -> Updater.install(
                    MainActivity.this,
                    zipUrl,
                    message -> postJs("window.__infectoUpdateStatus && window.__infectoUpdateStatus("
                            + JSONObject.quote(message) + ")"),
                    ok -> {
                        if (ok) restartApp();
                        else postJs("window.__infectoUpdateDone && window.__infectoUpdateDone()");
                    }
            )).start();
        }
    }

    private void postJs(final String script) {
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    /** Redémarre l'application pour charger les nouveaux fichiers. */
    private void restartApp() {
        runOnUiThread(() -> {
            Intent intent = new Intent(MainActivity.this, MainActivity.class);
            intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
            Process.killProcess(Process.myPid());
        });
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
