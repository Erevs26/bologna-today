package it.bolognatoday.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;

/**
 * Foto degli eventi: la pagina le chiede come https://app.bolognatoday.local/foto?u=<indirizzo>&f=<data di fine>.
 * La prima volta si scaricano, si rimpiccioliscono (circa 100 KB) e si salvano sul telefono;
 * poi si leggono da lì, senza internet. Quando l'evento è finito il file viene cancellato.
 */
final class Foto {
    private static final int LARGHEZZA = 1000;
    private static final int MAX_BYTE = 15 * 1024 * 1024;

    private Foto() {}

    private static File cartella(Context ctx) {
        File d = new File(ctx.getFilesDir(), "foto");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static WebResourceResponse servi(Context ctx, Uri richiesta) {
        String u = richiesta.getQueryParameter("u");
        String fine = richiesta.getQueryParameter("f");
        if (u == null || !(u.startsWith("https://") || u.startsWith("http://"))) return nonTrovata();
        if (fine == null || !fine.matches("\\d{4}-\\d{2}-\\d{2}")) fine = oggi(30);
        File f = new File(cartella(ctx), fine + "_" + sha1(u) + ".jpg");
        try {
            if (!f.exists()) {
                byte[] dati = scarica(u);
                if (dati == null || !salvaRidotta(dati, f)) return nonTrovata();
            }
            WebResourceResponse r = new WebResourceResponse("image/jpeg", null, new FileInputStream(f));
            HashMap<String, String> h = new HashMap<>();
            h.put("Cache-Control", "max-age=86400");
            r.setResponseHeaders(h);
            return r;
        } catch (Exception e) {
            return nonTrovata();
        }
    }

    /** Cancella le foto degli eventi già finiti. */
    static void pulisci(Context ctx) {
        String oggi = oggi(0);
        File[] tutti = cartella(ctx).listFiles();
        if (tutti == null) return;
        for (File f : tutti) {
            String n = f.getName();
            if (n.endsWith(".tmp") || (n.length() > 10 && n.substring(0, 10).compareTo(oggi) < 0)) f.delete();
        }
    }

    private static String oggi(int piuGiorni) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(System.currentTimeMillis() + piuGiorni * 86400000L));
    }

    private static byte[] scarica(String indirizzo) throws Exception {
        String u = indirizzo;
        for (int salti = 0; salti < 5; salti++) {
            HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
            c.setConnectTimeout(10000);
            c.setReadTimeout(20000);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) BolognaToday");
            c.setRequestProperty("Accept", "image/webp,image/jpeg,image/png,image/*");
            int code = c.getResponseCode();
            if (code >= 300 && code < 400 && c.getHeaderField("Location") != null) {
                u = new URL(new URL(u), c.getHeaderField("Location")).toString();
                c.disconnect();
                continue;
            }
            if (code != 200) { c.disconnect(); return null; }
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    if (out.size() > MAX_BYTE) return null;
                }
                return out.toByteArray();
            } finally {
                c.disconnect();
            }
        }
        return null;
    }

    private static boolean salvaRidotta(byte[] dati, File dest) throws Exception {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeStream(new ByteArrayInputStream(dati), null, o);
        if (o.outWidth <= 0) return false;
        int campione = 1;
        while (o.outWidth / (campione * 2) >= LARGHEZZA) campione *= 2;
        o = new BitmapFactory.Options();
        o.inSampleSize = campione;
        Bitmap b = BitmapFactory.decodeStream(new ByteArrayInputStream(dati), null, o);
        if (b == null) return false;
        if (b.getWidth() > LARGHEZZA * 1.3) {
            Bitmap r = Bitmap.createScaledBitmap(b, LARGHEZZA, b.getHeight() * LARGHEZZA / b.getWidth(), true);
            if (r != b) b.recycle();
            b = r;
        }
        File tmp = new File(dest.getPath() + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            b.compress(Bitmap.CompressFormat.JPEG, 80, out);
        } finally {
            b.recycle();
        }
        return tmp.renameTo(dest);
    }

    private static WebResourceResponse nonTrovata() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    private static String sha1(String s) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-1").digest(s.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 10; i++) sb.append(String.format("%02x", d[i]));
            return sb.toString();
        } catch (Exception e) {
            return Integer.toHexString(s.hashCode());
        }
    }
}
