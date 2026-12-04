package com.omiidam.bookvision;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {

    private static final String APP_URL = "file:///android_asset/index.html";
    private static final int BACKGROUND_COLOR = Color.rgb(8, 2, 17);

    private WebView webView;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(BACKGROUND_COLOR);
        getWindow().setNavigationBarColor(BACKGROUND_COLOR);

        webView = new WebView(this);
        webView.setBackgroundColor(BACKGROUND_COLOR);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());

        setContentView(webView);

        if (savedInstanceState == null) {
            webView.loadUrl(APP_URL);
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) {
            webView.saveState(outState);
        }
        super.onSaveInstanceState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }

        // Let the web app close its overlays before leaving the activity.
        webView.evaluateJavascript(
                "(function(){" +
                "var er=document.getElementById('examRunner');" +
                "if(er&&er.classList.contains('open')){" +
                "  var cf=document.getElementById('examConfirm');" +
                "  if(cf&&cf.classList.contains('on')){var y=document.getElementById('ecYes');if(y){y.click();return 'handled';}}" +
                "  var ec=document.getElementById('examClose');if(ec){ec.click();return 'handled';}" +
                "}" +
                "var eh=document.getElementById('examHall');" +
                "if(eh&&eh.classList.contains('open')){var ch=document.getElementById('closeExamHall');if(ch){ch.click();return 'handled';}}" +
                "var r=document.getElementById('reader');" +
                "if(r&&r.classList.contains('toc-open')){" +
                "  var t=document.getElementById('closeToc');" +
                "  if(t){t.click();return 'handled';}" +
                "}" +
                "if(r&&r.classList.contains('open')){" +
                "  var c=document.getElementById('closeReader');" +
                "  if(c){c.click();return 'handled';}" +
                "}" +
                "var sp=document.getElementById('studyPlanPage');" +
                "if(sp&&sp.classList.contains('open')){var sc=document.getElementById('closeStudyPage');if(sc){sc.click();return 'handled';}}" +
                "return 'exit';" +
                "})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (!"\"handled\"".equals(value)) {
                            finish();
                        }
                    }
                }
        );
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
