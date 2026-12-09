package it.bolognatoday.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Due volte al giorno controlla:
 * - se sono arrivati eventi nuovi (il file della persona ha una data "aggiornato" diversa);
 * - se domani c'è un evento segnato con il pollice in su.
 */
public class AvvisiJob extends JobService {

    static final String PREFS = "avvisi";
    private static final int JOB_ID = 42;
    private static final String CHANNEL = "eventi";

    static void attiva(Context c, boolean on) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        if (!on) { js.cancel(JOB_ID); return; }
        JobInfo job = new JobInfo.Builder(JOB_ID, new ComponentName(c, AvvisiJob.class))
                .setPeriodic(12L * 60 * 60 * 1000)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build();
        js.schedule(job);
    }

    @Override
    public boolean onStartJob(final JobParameters params) {
        new Thread(() -> {
            try { controlla(this); } catch (Exception ignored) { }
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }

    static void controlla(Context c) throws Exception {
        SharedPreferences p = c.getSharedPreferences(PREFS, MODE_PRIVATE);
        if (!p.getBoolean("on", false)) return;
        String repo = p.getString("repo", ""), profilo = p.getString("profilo", "");
        if (repo.isEmpty() || profilo.isEmpty()) return;

        JSONObject j = new JSONObject(scarica("https://raw.githubusercontent.com/" + repo
                + "/main/data/eventi/" + profilo + ".json?t=" + System.currentTimeMillis()));
        String agg = j.optString("aggiornato", "");
        String visto = p.getString("visto", "");
        SharedPreferences.Editor ed = p.edit();
        if (!agg.isEmpty() && !agg.equals(visto)) {
            if (!visto.isEmpty()) notifica(c, 1, "Sono arrivati i nuovi eventi",
                    "Apri l'app per vedere gli eventi scelti per te.");
            ed.putString("visto", agg);
        }

        // promemoria: eventi con pollice in su che iniziano domani
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.DAY_OF_YEAR, 1);
        String domani = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(cal.getTime());
        Set<String> fatti = new HashSet<>(p.getStringSet("ricordati", new HashSet<>()));
        JSONArray liked = new JSONArray(p.getString("liked", "[]"));
        for (int i = 0; i < liked.length(); i++) {
            JSONObject e = liked.getJSONObject(i);
            String id = e.optString("id"), inizio = e.optString("inizio");
            if (domani.equals(inizio) && !fatti.contains(id + inizio)) {
                notifica(c, 100 + Math.abs(id.hashCode() % 10000), "Domani: " + e.optString("titolo"),
                        e.optString("quando", "Ti avevamo detto che ti interessava."));
                fatti.add(id + inizio);
            }
        }
        // nuova versione dell'app
        try {
            JSONObject v = new JSONObject(scarica("https://raw.githubusercontent.com/" + repo
                    + "/main/data/versione.json?t=" + System.currentTimeMillis()));
            int nuova = v.optInt("versionCode", 0);
            if (nuova > versione(c) && nuova > p.getInt("versioneAvvisata", 0)) {
                notifica(c, 2, "C'è una nuova versione dell'app", "Apri l'app e tocca «Scarica la nuova versione».");
                ed.putInt("versioneAvvisata", nuova);
            }
        } catch (Exception ignored) { }
        ed.putStringSet("ricordati", fatti).apply();
    }

    static int versione(Context c) {
        try {
            android.content.pm.PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? (int) pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    private static String scarica(String u) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(u).openConnection();
        con.setConnectTimeout(15000);
        con.setReadTimeout(15000);
        try (InputStream in = con.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toString(StandardCharsets.UTF_8.name());
        } finally {
            con.disconnect();
        }
    }

    private static void notifica(Context c, int id, String titolo, String testo) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Eventi", NotificationManager.IMPORTANCE_DEFAULT));
        }
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_notify).setContentTitle(titolo).setContentText(testo)
                .setStyle(new Notification.BigTextStyle().bigText(testo))
                .setContentIntent(pi).setAutoCancel(true);
        nm.notify(id, b.build());
    }
}
