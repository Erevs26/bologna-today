package it.bolognatoday.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.CalendarContract;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.content.res.Configuration;
import android.graphics.Color;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;
import java.util.TimeZone;

/**
 * L'interfaccia è una pagina HTML inclusa nell'app (assets/index.html).
 * I link agli eventi si aprono nel browser del telefono.
 */
public class MainActivity extends Activity {

    private static final String BASE_URL = "https://app.bolognatoday.local/";
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#7A2E1F"));   // stesso colore della schermata di avvio
        new Thread(() -> Foto.pulisci(this)).start();
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new Bridge(), "AndroidBridge");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (u.toString().startsWith(BASE_URL + "foto?")) return Foto.servi(MainActivity.this, u);
                return null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith(BASE_URL)) return false;
                openExternal(url);
                return true;
            }
        });

        webView.loadDataWithBaseURL(BASE_URL, readAsset("index.html"), "text/html", "UTF-8", null);
    }

    private String readAsset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toString(StandardCharsets.UTF_8.name());
        } catch (IOException e) {
            return "<h3>Errore nel caricamento dell'app</h3>";
        }
    }

    private void openExternal(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException ignored) {
        }
    }

    /** Giorno "yyyy-MM-dd" come mezzanotte UTC, come vuole il calendario per gli eventi di tutto il giorno. */
    private static long giornoUtc(String d, int piuGiorni) {
        String[] p = d.split("-");
        Calendar c = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
        c.clear();
        c.set(Integer.parseInt(p[0]), Integer.parseInt(p[1]) - 1, Integer.parseInt(p[2]));
        c.add(Calendar.DAY_OF_YEAR, piuGiorni);
        return c.getTimeInMillis();
    }

    private boolean scuro() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (webView != null) webView.evaluateJavascript("window.temaTelefono && temaTelefono(" + scuro() + ")", null);
    }

    /** Quando si torna nell'app (anche dopo ore in sottofondo) la pagina scarica gli eventi nuovi. */
    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.evaluateJavascript("window.alRitorno && alRitorno()", null);
    }

    private class Bridge {
        /** Grandezza del testo: 100 normale, di più per leggere meglio. */
        @JavascriptInterface
        public void testo(int percento) {
            runOnUiThread(() -> webView.getSettings().setTextZoom(percento));
        }

        /** Il telefono è in modalità scura? */
        @JavascriptInterface
        public boolean isDark() {
            return scuro();
        }

        /** Colore della barra in alto e di quella in basso, per seguire il tema chiaro o scuro. */
        @JavascriptInterface
        public void colori(final String sopra, final String sotto, final boolean sottoChiaro) {
            runOnUiThread(() -> {
                try {
                    getWindow().setStatusBarColor(Color.parseColor(sopra));
                    getWindow().setNavigationBarColor(Color.parseColor(sotto));
                    if (Build.VERSION.SDK_INT >= 26) {
                        View d = getWindow().getDecorView();
                        int f = d.getSystemUiVisibility();
                        d.setSystemUiVisibility(sottoChiaro ? f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                    }
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void addToCalendar(final String titolo, final String inizio, final String fine,
                                  final String luogo, final String note) {
            runOnUiThread(() -> {
                try {
                    String f = (fine == null || fine.isEmpty()) ? inizio : fine;
                    Intent i = new Intent(Intent.ACTION_INSERT)
                            .setData(CalendarContract.Events.CONTENT_URI)
                            .putExtra(CalendarContract.Events.TITLE, titolo)
                            .putExtra(CalendarContract.Events.EVENT_LOCATION, luogo)
                            .putExtra(CalendarContract.Events.DESCRIPTION, note)
                            .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, true)
                            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, giornoUtc(inizio, 0))
                            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, giornoUtc(f, 1));
                    startActivity(i);
                } catch (Exception ignored) {
                }
            });
        }

        /** Salva cosa controllare per gli avvisi e accende o spegne il controllo periodico. */
        @JavascriptInterface
        public void setAvvisi(boolean on, String profilo, String repo, String liked) {
            getSharedPreferences(AvvisiJob.PREFS, MODE_PRIVATE).edit()
                    .putBoolean("on", on).putString("profilo", profilo)
                    .putString("repo", repo).putString("liked", liked).apply();
            AvvisiJob.attiva(MainActivity.this, on);
            if (on && Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7));
            }
        }

        /** Data degli eventi già visti nell'app: per non avvisare di cose già viste. */
        @JavascriptInterface
        public void seen(String aggiornato) {
            getSharedPreferences(AvvisiJob.PREFS, MODE_PRIVATE).edit().putString("visto", aggiornato).apply();
        }

        @JavascriptInterface
        public void shareText(final String text, final String titolo) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                try {
                    startActivity(Intent.createChooser(i, titolo));
                } catch (ActivityNotFoundException ignored) {
                }
            });
        }

        @JavascriptInterface
        public int appVersion() {
            return AvvisiJob.versione(MainActivity.this);
        }

        @JavascriptInterface
        public boolean hasAvvisi() {
            return true;
        }

        @JavascriptInterface
        public void openUrl(final String url) {
            runOnUiThread(() -> openExternal(url));
        }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                try {
                    startActivity(Intent.createChooser(i, "Invia i tuoi gusti"));
                } catch (ActivityNotFoundException ignored) {
                }
            });
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
