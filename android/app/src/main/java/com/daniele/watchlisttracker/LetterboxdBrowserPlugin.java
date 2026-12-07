package com.daniele.watchlisttracker;

import android.graphics.Bitmap;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.net.URLEncoder;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "LetterboxdBrowser")
public class LetterboxdBrowserPlugin extends Plugin {

    private static final int TASK_FETCH_HTML = 1;
    private static final int TASK_SCAN_WATCHLISTS = 2;
    private static final String WATCHLIST_WAIT_SELECTOR =
            "[data-item-slug], [data-film-slug], [data-item-link*='/film/'], [data-target-link*='/film/'], " +
                    "ul.poster-list a[href*='/film/'], .poster-grid a[href*='/film/'], .empty-text, .watchlist-empty";

    private static class Task {
        final int type;
        final PluginCall call;
        boolean alreadyWarmed = false;
        boolean waitingWarmupForScan = false;
        List<String> scanUsernames = new ArrayList<>();

        Task(int type, PluginCall call) {
            this.type = type;
            this.call = call;
        }
    }

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ArrayDeque<Task> queue = new ArrayDeque<>();

    private WebView hiddenWebView;
    private Task activeTask;
    private Runnable activePollRunnable;
    private Runnable activeTimeoutRunnable;
    private int requestSeq = 0;
    private int activeHttpStatus = 200;
    private boolean pageFinished = false;
    private long pageFinishedAt = 0L;
    private String activeWaitSelector = "";
    private String lastHtml = "";
    private boolean lastWasCf = false;
    private boolean lastMatched = false;
    private boolean sessionWarmed = false;

    private class ScanJsBridge {
        @JavascriptInterface
        public void onScanResult(final int seq, final String payloadJson) {
            mainHandler.post(() -> handleJsScanResult(seq, payloadJson));
        }
    }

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
            queue.addLast(new Task(TASK_FETCH_HTML, call));
            if (activeTask == null) {
                processNextTask();
            }
        });
    }

    @PluginMethod
    public void scanWatchlists(PluginCall call) {
        JSArray arr = call.getArray("usernames");
        List<String> usernames = new ArrayList<>();
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                String u = arr.optString(i, "").trim().toLowerCase();
                if (!u.isEmpty() && !usernames.contains(u)) {
                    usernames.add(u);
                }
            }
        }
        if (usernames.isEmpty()) {
            JSObject res = new JSObject();
            res.put("ok", false);
            res.put("results", new JSObject());
            call.resolve(res);
            return;
        }

        mainHandler.post(() -> {
            Task t = new Task(TASK_SCAN_WATCHLISTS, call);
            t.scanUsernames = usernames;
            queue.addLast(t);
            if (activeTask == null) {
                processNextTask();
            }
        });
    }

    private void processNextTask() {
        if (queue.isEmpty()) {
            activeTask = null;
            return;
        }

        activeTask = queue.removeFirst();
        requestSeq += 1;
        final int seq = requestSeq;

        ensureHiddenWebView();
        if (hiddenWebView == null) {
            if (activeTask.type == TASK_SCAN_WATCHLISTS) {
                JSObject err = new JSObject();
                err.put("ok", false);
                err.put("results", new JSObject());
                resolveActiveTask(err);
            } else {
                finishFetchHtmlTask(false, 0, false, "", "webview_non_disponibile");
            }
            return;
        }

        if (activeTask.type == TASK_FETCH_HTML) {
            startFetchHtmlTask(seq, activeTask);
        } else {
            startScanWatchlistsTask(seq, activeTask);
        }
    }

    private void startFetchHtmlTask(final int seq, Task task) {
        String url = task.call.getString("url", "");
        String waitSel = task.call.getString("waitSelector", "");
        Integer timeoutObj = task.call.getInt("timeoutMs", 14000);
        int timeoutMs = timeoutObj != null ? Math.max(4000, timeoutObj) : 14000;

        activeHttpStatus = 200;
        pageFinished = false;
        pageFinishedAt = 0L;
        activeWaitSelector = waitSel != null ? waitSel : "";
        lastHtml = "";
        lastWasCf = false;
        lastMatched = false;

        clearScheduledRunnables();
        activeTimeoutRunnable = () -> {
            if (seq != requestSeq || activeTask == null) return;
            boolean hasWaitSelector = activeWaitSelector != null && !activeWaitSelector.isEmpty();
            boolean selectorMatched = hasWaitSelector && lastMatched;
            boolean blocked = lastWasCf || (!selectorMatched && (activeHttpStatus == 403 || activeHttpStatus == 429 || activeHttpStatus == 503));
            int effectiveStatus = (selectorMatched && !lastWasCf) ? 200 : activeHttpStatus;
            boolean ok = !blocked && lastHtml != null && lastHtml.length() > 200 && effectiveStatus >= 200 && effectiveStatus < 300;
            finishFetchHtmlTask(ok, effectiveStatus, blocked, lastHtml != null ? lastHtml : "", ok ? "" : "timeout");
        };
        mainHandler.postDelayed(activeTimeoutRunnable, timeoutMs);

        hiddenWebView.stopLoading();
        hiddenWebView.clearCache(false);
        hiddenWebView.loadUrl(url);
        schedulePoll(seq, 900);
    }

    private void startScanWatchlistsTask(final int seq, Task task) {
        clearScheduledRunnables();
        Integer timeoutObj = task.call.getInt("timeoutMs", 18000);
        int timeoutMs = timeoutObj != null ? Math.max(6000, timeoutObj) : 18000;

        activeTimeoutRunnable = () -> {
            if (seq != requestSeq || activeTask == null) return;
            JSObject res = new JSObject();
            res.put("ok", false);
            res.put("results", new JSObject());
            res.put("error", "timeout");
            resolveActiveTask(res);
        };
        mainHandler.postDelayed(activeTimeoutRunnable, timeoutMs);

        String currentUrl = hiddenWebView.getUrl();
        boolean onLetterboxd = sessionWarmed && currentUrl != null && currentUrl.startsWith("https://letterboxd.com/");

        if (onLetterboxd) {
            task.waitingWarmupForScan = false;
            runFastJsScan(seq, task.scanUsernames, false);
        } else {
            warmupForScan(seq, task);
        }
    }

    private void warmupForScan(final int seq, Task task) {
        task.alreadyWarmed = true;
        task.waitingWarmupForScan = true;
        activeHttpStatus = 200;
        pageFinished = false;
        pageFinishedAt = 0L;
        activeWaitSelector = WATCHLIST_WAIT_SELECTOR;
        lastHtml = "";
        lastWasCf = false;
        lastMatched = false;

        String firstUser = task.scanUsernames.get(0);
        String encodedUser;
        try {
            encodedUser = URLEncoder.encode(firstUser, "UTF-8");
        } catch (Exception e) {
            encodedUser = firstUser;
        }

        hiddenWebView.stopLoading();
        hiddenWebView.clearCache(false);
        hiddenWebView.loadUrl("https://letterboxd.com/" + encodedUser + "/watchlist/");
        schedulePoll(seq, 800);
    }

    private void runFastJsScan(final int seq, List<String> usernames, boolean reuseCurrentDomForFirst) {
        JSONArray usersJson = new JSONArray();
        for (String u : usernames) {
            usersJson.put(u);
        }

        String js =
                "(async function(){" +
                        "var seq = " + seq + ";" +
                        "var users = " + usersJson.toString() + ";" +
                        "var reuseFirst = " + (reuseCurrentDomForFirst ? "true" : "false") + ";" +
                        "function extractSlug(url){" +
                        "  var m = String(url || '').match(/\\/film\\/([^\\/?#]+)/i);" +
                        "  return m ? m[1].toLowerCase() : '';" +
                        "}" +
                        "function parsePage(html){" +
                        "  var isCf = /Just a moment|Attention Required|Verify you are human|cf-browser-verification/i.test(html);" +
                        "  if(isCf) return { isCf:true, slugs:[], maxPage:1, nextHref:null, isEmpty:false };" +
                        "  var doc = new DOMParser().parseFromString(html, 'text/html');" +
                        "  var slugs = []; var seen = new Set();" +
                        "  function addNode(node){" +
                        "    if(node.closest && node.closest('header,footer,nav,.site-nav,.site-footer')) return;" +
                        "    var rawLink = node.getAttribute('data-item-link') || node.getAttribute('data-target-link') || node.getAttribute('href') || '';" +
                        "    var s = (node.getAttribute('data-item-slug') || node.getAttribute('data-film-slug') || '').trim().toLowerCase() || extractSlug(rawLink);" +
                        "    if(!s || seen.has(s)) return;" +
                        "    seen.add(s); slugs.push(s);" +
                        "  }" +
                        "  doc.querySelectorAll(\"[data-item-slug],[data-film-slug],[data-item-link*='/film/'],[data-target-link*='/film/']\").forEach(addNode);" +
                        "  if(slugs.length === 0){" +
                        "    doc.querySelectorAll(\"ul.poster-list a[href*='/film/'],.poster-grid a[href*='/film/'],ul.grid a[href*='/film/'],li.poster-container a[href*='/film/'],li.griditem a[href*='/film/'],main a[href^='/film/']\").forEach(addNode);" +
                        "  }" +
                        "  var maxPage = 1;" +
                        "  doc.querySelectorAll('.paginate-pages a').forEach(function(a){" +
                        "    var n = parseInt((a.textContent || '').trim(), 10);" +
                        "    if(!isNaN(n) && n > maxPage) maxPage = n;" +
                        "  });" +
                        "  var nextEl = doc.querySelector('a.next, .paginate-nextprev a.next, link[rel=\"next\"]');" +
                        "  var nextHref = nextEl ? nextEl.getAttribute('href') : null;" +
                        "  var bodyText = doc.body ? (doc.body.textContent || '') : '';" +
                        "  var isEmpty = !!doc.querySelector('.empty-text,.watchlist-empty,.no-results') || /wants to see 0 films|no films yet|watchlist is empty/i.test(bodyText);" +
                        "  return { isCf:false, slugs:slugs, maxPage:maxPage, nextHref:nextHref, isEmpty:isEmpty };" +
                        "}" +
                        "async function fetchPage(url){" +
                        "  try{" +
                        "    var r = await fetch(url, { credentials:'include', cache:'no-store' });" +
                        "    var txt = await r.text();" +
                        "    var parsed = parsePage(txt);" +
                        "    if(r.status === 403 || r.status === 429 || r.status === 503 || parsed.isCf){" +
                        "      return { ok:false, blocked:true, parsed:parsed };" +
                        "    }" +
                        "    if(!r.ok) return { ok:false, blocked:false, parsed:parsed };" +
                        "    return { ok:true, blocked:false, parsed:parsed };" +
                        "  }catch(e){" +
                        "    return { ok:false, blocked:false, parsed:{ isCf:false, slugs:[], maxPage:1, nextHref:null, isEmpty:false } };" +
                        "  }" +
                        "}" +
                        "var results = {}; var needsReload = false;" +
                        "for(var i = 0; i < users.length; i++){" +
                        "  var u = users[i];" +
                        "  var base = 'https://letterboxd.com/' + encodeURIComponent(u) + '/watchlist/';" +
                        "  var p1 = null;" +
                        "  if(i === 0 && reuseFirst && window.location.pathname.toLowerCase().indexOf('/' + u + '/watchlist') === 0){" +
                        "    var domHtml = document.documentElement ? document.documentElement.outerHTML : '';" +
                        "    var domParsed = parsePage(domHtml);" +
                        "    if(!domParsed.isCf && (domParsed.slugs.length > 0 || domParsed.isEmpty)){" +
                        "      p1 = { ok:true, blocked:false, parsed:domParsed };" +
                        "    }" +
                        "  }" +
                        "  if(!p1){ p1 = await fetchPage(base); }" +
                        "  if(!p1.ok){" +
                        "    if(p1.blocked) needsReload = true;" +
                        "    results[u] = { ok:false, complete:false, slugs:[] };" +
                        "    continue;" +
                        "  }" +
                        "  if(p1.parsed.slugs.length === 0 && !p1.parsed.isEmpty){" +
                        "    results[u] = { ok:false, complete:false, slugs:[] };" +
                        "    continue;" +
                        "  }" +
                        "  var allSlugs = []; var seenAll = new Set();" +
                        "  p1.parsed.slugs.forEach(function(s){ if(!seenAll.has(s)){ seenAll.add(s); allSlugs.push(s); } });" +
                        "  var complete = true;" +
                        "  var maxP = Math.min(25, p1.parsed.maxPage || 1);" +
                        "  if(maxP > 1){" +
                        "    var batchSize = 4;" +
                        "    for(var startP = 2; startP <= maxP; startP += batchSize){" +
                        "      var reqs = [];" +
                        "      for(var p = startP; p < startP + batchSize && p <= maxP; p++){" +
                        "        reqs.push(fetchPage(base + 'page/' + p + '/'));" +
                        "      }" +
                        "      var batchRes = await Promise.all(reqs);" +
                        "      for(var b = 0; b < batchRes.length; b++){" +
                        "        if(!batchRes[b].ok){" +
                        "          complete = false;" +
                        "          if(batchRes[b].blocked) needsReload = true;" +
                        "        }else{" +
                        "          batchRes[b].parsed.slugs.forEach(function(s){ if(!seenAll.has(s)){ seenAll.add(s); allSlugs.push(s); } });" +
                        "        }" +
                        "      }" +
                        "    }" +
                        "  } else if(p1.parsed.nextHref){" +
                        "    var nextHref = p1.parsed.nextHref;" +
                        "    var pg = 2;" +
                        "    while(nextHref && pg <= 25){" +
                        "      var nextUrl = nextHref.indexOf('http') === 0 ? nextHref : ('https://letterboxd.com' + (nextHref.indexOf('/') === 0 ? '' : '/') + nextHref);" +
                        "      var rNext = await fetchPage(nextUrl);" +
                        "      if(!rNext.ok){ complete = false; if(rNext.blocked) needsReload = true; break; }" +
                        "      rNext.parsed.slugs.forEach(function(s){ if(!seenAll.has(s)){ seenAll.add(s); allSlugs.push(s); } });" +
                        "      nextHref = rNext.parsed.nextHref;" +
                        "      pg++;" +
                        "    }" +
                        "    if(nextHref) complete = false;" +
                        "  }" +
                        "  results[u] = { ok:true, complete:complete, slugs:allSlugs };" +
                        "}" +
                        "window.WatchlistScanBridge.onScanResult(seq, JSON.stringify({ ok:true, needsReload:needsReload, results:results }));" +
                        "})().catch(function(err){" +
                        "  window.WatchlistScanBridge.onScanResult(" + seq + ", JSON.stringify({ ok:false, needsReload:true, results:{}, error:String(err) }));" +
                        "});";

        hiddenWebView.evaluateJavascript(js, null);
    }

    private void handleJsScanResult(final int seq, final String payloadJson) {
        if (seq != requestSeq || activeTask == null || activeTask.type != TASK_SCAN_WATCHLISTS) return;

        try {
            JSONObject obj = new JSONObject(payloadJson);
            boolean needsReload = obj.optBoolean("needsReload", false);
            if (needsReload && !activeTask.alreadyWarmed) {
                sessionWarmed = false;
                warmupForScan(seq, activeTask);
                return;
            }
            if (!needsReload) {
                sessionWarmed = true;
            }
            JSObject res = new JSObject(payloadJson);
            resolveActiveTask(res);
        } catch (Exception e) {
            JSObject err = new JSObject();
            err.put("ok", false);
            err.put("results", new JSObject());
            err.put("error", "parse_scan_error");
            resolveActiveTask(err);
        }
    }

    private void ensureHiddenWebView() {
        if (hiddenWebView != null || getActivity() == null) return;

        hiddenWebView = new WebView(getActivity());
        WebSettings settings = hiddenWebView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setLoadsImagesAutomatically(false);
        settings.setBlockNetworkImage(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);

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

        hiddenWebView.addJavascriptInterface(new ScanJsBridge(), "WatchlistScanBridge");

        hiddenWebView.setAlpha(0f);
        hiddenWebView.setFocusable(false);
        hiddenWebView.setFocusableInTouchMode(false);
        hiddenWebView.setClickable(false);
        hiddenWebView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);

        hiddenWebView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                if (activeTask == null || url == null || "about:blank".equals(url)) return;
                activeHttpStatus = 200;
                pageFinished = false;
                pageFinishedAt = 0L;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (activeTask == null || url == null || "about:blank".equals(url)) return;
                pageFinished = true;
                if (pageFinishedAt == 0L) {
                    pageFinishedAt = System.currentTimeMillis();
                }
                if (activeTask.type == TASK_FETCH_HTML || activeTask.waitingWarmupForScan) {
                    schedulePoll(requestSeq, 250);
                }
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
                    if (activeTask == null) return;
                    String msg = error != null && error.getDescription() != null
                            ? error.getDescription().toString()
                            : "errore_webview";
                    if (activeTask.type == TASK_SCAN_WATCHLISTS) {
                        JSObject res = new JSObject();
                        res.put("ok", false);
                        res.put("results", new JSObject());
                        res.put("error", msg);
                        resolveActiveTask(res);
                    } else {
                        finishFetchHtmlTask(false, 0, false, "", msg);
                    }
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
        if (seq != requestSeq || activeTask == null || hiddenWebView == null) return;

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
            if (seq != requestSeq || activeTask == null) return;

            try {
                if (rawResult == null || "null".equals(rawResult)) {
                    schedulePoll(seq, 400);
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
                lastMatched = matched;

                if (isCf) {
                    schedulePoll(seq, 650);
                    return;
                }

                long elapsedAfterLoad = pageFinishedAt > 0 ? (System.currentTimeMillis() - pageFinishedAt) : 0;

                if (ready && html.length() > 200 && (matched || (pageFinished && elapsedAfterLoad >= 2500))) {
                    sessionWarmed = true;
                    if (activeTask.type == TASK_SCAN_WATCHLISTS && activeTask.waitingWarmupForScan) {
                        activeTask.waitingWarmupForScan = false;
                        runFastJsScan(seq, activeTask.scanUsernames, true);
                        return;
                    }

                    boolean hasWaitSelector = activeWaitSelector != null && !activeWaitSelector.isEmpty();
                    boolean selectorMatched = hasWaitSelector && matched;
                    boolean blocked = !selectorMatched && (activeHttpStatus == 403 || activeHttpStatus == 429 || activeHttpStatus == 503);
                    int effectiveStatus = selectorMatched ? 200 : activeHttpStatus;
                    boolean ok = !blocked && effectiveStatus >= 200 && effectiveStatus < 300;
                    finishFetchHtmlTask(ok, effectiveStatus, blocked, html, "");
                    return;
                }
            } catch (Exception ignored) {
                // Riprova al ciclo successivo
            }

            schedulePoll(seq, 400);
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

    private void finishFetchHtmlTask(boolean ok, int status, boolean blocked, String html, String error) {
        JSObject res = new JSObject();
        res.put("ok", ok);
        res.put("status", status);
        res.put("blocked", blocked);
        res.put("html", html != null ? html : "");
        res.put("error", error != null ? error : "");
        resolveActiveTask(res);
    }

    private void resolveActiveTask(JSObject res) {
        clearScheduledRunnables();
        if (activeTask == null) return;
        PluginCall done = activeTask.call;
        activeTask = null;
        done.resolve(res);
        mainHandler.post(this::processNextTask);
    }

    @Override
    protected void handleOnDestroy() {
        mainHandler.post(() -> {
            clearScheduledRunnables();
            queue.clear();
            activeTask = null;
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