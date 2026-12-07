package com.daniele.watchlisttracker;

import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayDeque;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "LetterboxdBrowser")
public class LetterboxdBrowserPlugin extends Plugin {

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ArrayDeque<PluginCall> queue = new ArrayDeque<>();

    private WebView hiddenWebView;
    private PluginCall activeCall;
    private Runnable activePollRunnable;
    private Runnable activeTimeoutRunnable;
    private int requestSeq = 0;
    private int activeHttpStatus = 200;
    private boolean pageFinished = false;
    private long pageFinishedAt = 0L;
    private String activeWaitSelector = "";
    private String lastHtml = "";
    private boolean lastWasCf = false;

    @PluginMethod
    public void fetchHtml(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || url.trim().isEmpty()) {
            JSObject err = new JSObject();
            err.put("ok", false);
            err.put("status", 0);
            err.put("blocked", false);
            err.put("html", "");
            err.put("error", "url_mancante");
            call.resolve(err);
            return;
        }

        mainHandler.post(() -> {
            queue.addLast(call);
            if (activeCall == null) {
                processNextCall();
            }
        });
    }

    private void processNextCall() {
        if (queue.isEmpty()) {
            activeCall = null;
            return;
        }

        activeCall = queue.removeFirst();
        requestSeq += 1;
        final int seq = requestSeq;

        String url = activeCall.getString("url", "");
        String waitSel = activeCall.getString("waitSelector", "");
        Integer timeoutObj = activeCall.getInt("timeoutMs", 12000);
        int timeoutMs = timeoutObj != null ? Math.max(4000, timeoutObj) : 12000;

        activeHttpStatus = 200;
        pageFinished = false;
        pageFinishedAt = 0L;
        activeWaitSelector = waitSel != null ? waitSel : "";
        lastHtml = "";
        lastWasCf = false;

        ensureHiddenWebView();
        if (hiddenWebView == null) {
            finishActiveCall(false, 0, false, "", "webview_non_disponibile");
            return;
        }

        clearScheduledRunnables();

        activeTimeoutRunnable = () -> {
            if (seq != requestSeq || activeCall == null) return;
            boolean blocked = lastWasCf || activeHttpStatus == 403 || activeHttpStatus == 429 || activeHttpStatus == 503;
            boolean ok = !blocked && lastHtml != null && lastHtml.length() > 200 && activeHttpStatus >= 200 && activeHttpStatus < 300;
            finishActiveCall(ok, activeHttpStatus, blocked, lastHtml != null ? lastHtml : "", ok ? "" : "timeout");
        };
        mainHandler.postDelayed(activeTimeoutRunnable, timeoutMs);

        hiddenWebView.stopLoading();
        hiddenWebView.loadUrl(url);
        schedulePoll(seq, 1200);
    }

    private void ensureHiddenWebView() {
        if (hiddenWebView != null || getActivity() == null) return;

        hiddenWebView = new WebView(getActivity());
        WebSettings settings = hiddenWebView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setLoadsImagesAutomatically(false);
        settings.setBlockNetworkImage(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        String ua = settings.getUserAgentString();
        if (ua != null) {
            ua = ua.replace("; wv)", ")").replace("Version/4.0 ", "");
            settings.setUserAgentString(ua);
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            cookieManager.setAcceptThirdPartyCookies(hiddenWebView, true);
        }

        hiddenWebView.setAlpha(0f);
        hiddenWebView.setFocusable(false);
        hiddenWebView.setFocusableInTouchMode(false);
        hiddenWebView.setClickable(false);
        hiddenWebView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);

        hiddenWebView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                if (activeCall == null || url == null || "about:blank".equals(url)) return;
                pageFinished = true;
                if (pageFinishedAt == 0L) {
                    pageFinishedAt = System.currentTimeMillis();
                }
                schedulePoll(requestSeq, 350);
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && request != null && request.isForMainFrame() && errorResponse != null) {
                    activeHttpStatus = errorResponse.getStatusCode();
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && request != null && request.isForMainFrame()) {
                    String msg = error != null && error.getDescription() != null
                            ? error.getDescription().toString()
                            : "errore_webview";
                    finishActiveCall(false, 0, false, "", msg);
                }
            }
        });

        FrameLayout content = getActivity().findViewById(android.R.id.content);
        if (content != null) {
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(1, 1);
            content.addView(hiddenWebView, lp);
        }
    }

    private void schedulePoll(final int seq, long delayMs) {
        if (activePollRunnable != null) {
            mainHandler.removeCallbacks(activePollRunnable);
        }
        activePollRunnable = () -> inspectPage(seq);
        mainHandler.postDelayed(activePollRunnable, delayMs);
    }

    private void inspectPage(final int seq) {
        if (seq != requestSeq || activeCall == null || hiddenWebView == null) return;

        String quotedSel = JSONObject.quote(activeWaitSelector);
        String js =
                "(function(){" +
                        "var title = document.title || '';" +
                        "var html = document.documentElement ? document.documentElement.outerHTML : '';" +
                        "var isCf = /Just a moment|Attention Required|Verify you are human/i.test(title) || " +
                        "  !!document.querySelector('#challenge-running, #challenge-stage, .cf-browser-verification');" +
                        "var sel = " + quotedSel + ";" +
                        "var matched = sel ? !!document.querySelector(sel) : true;" +
                        "var ready = document.readyState === 'complete' || document.readyState === 'interactive';" +
                        "return JSON.stringify({ title: title, isCf: isCf, ready: ready, matched: matched, html: html });" +
                        "})()";

        hiddenWebView.evaluateJavascript(js, rawResult -> {
            if (seq != requestSeq || activeCall == null) return;

            try {
                if (rawResult == null || "null".equals(rawResult)) {
                    schedulePoll(seq, 500);
                    return;
                }
                String jsonStr = new JSONArray("[" + rawResult + "]").getString(0);
                JSONObject obj = new JSONObject(jsonStr);
                boolean isCf = obj.optBoolean("isCf", false);
                boolean ready = obj.optBoolean("ready", false);
                boolean matched = obj.optBoolean("matched", true);
                String html = obj.optString("html", "");

                lastHtml = html;
                lastWasCf = isCf;

                if (isCf) {
                    schedulePoll(seq, 700);
                    return;
                }

                long elapsedAfterLoad = pageFinishedAt > 0 ? (System.currentTimeMillis() - pageFinishedAt) : 0;

                if (ready && html.length() > 200 && (matched || (pageFinished && elapsedAfterLoad >= 2800))) {
                    boolean blocked = activeHttpStatus == 403 || activeHttpStatus == 429 || activeHttpStatus == 503;
                    boolean ok = !blocked && activeHttpStatus >= 200 && activeHttpStatus < 300;
                    finishActiveCall(ok, activeHttpStatus, blocked, html, "");
                    return;
                }
            } catch (Exception ignored) {
                // Riprova al ciclo successivo
            }

            schedulePoll(seq, 500);
        });
    }

    private void clearScheduledRunnables() {
        if (activePollRunnable != null) {
            mainHandler.removeCallbacks(activePollRunnable);
            activePollRunnable = null;
        }
        if (activeTimeoutRunnable != null) {
            mainHandler.removeCallbacks(activeTimeoutRunnable);
            activeTimeoutRunnable = null;
        }
    }

    private void finishActiveCall(boolean ok, int status, boolean blocked, String html, String error) {
        clearScheduledRunnables();
        if (activeCall == null) return;

        JSObject res = new JSObject();
        res.put("ok", ok);
        res.put("status", status);
        res.put("blocked", blocked);
        res.put("html", html != null ? html : "");
        res.put("error", error != null ? error : "");

        PluginCall done = activeCall;
        activeCall = null;
        done.resolve(res);

        mainHandler.post(this::processNextCall);
    }

    @Override
    protected void handleOnDestroy() {
        mainHandler.post(() -> {
            clearScheduledRunnables();
            queue.clear();
            activeCall = null;
            if (hiddenWebView != null) {
                if (hiddenWebView.getParent() instanceof FrameLayout) {
                    ((FrameLayout) hiddenWebView.getParent()).removeView(hiddenWebView);
                }
                hiddenWebView.destroy();
                hiddenWebView = null;
            }
        });
    }
}