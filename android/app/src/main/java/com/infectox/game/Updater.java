package com.infectox.game;

import android.content.Context;
import android.util.Log;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/** Vérifie la version sur GitHub et remplace les fichiers du jeu. */
final class Updater {

    private static final String TAG = "InfectoX";
    static final String VERSION_URL =
            "https://raw.githubusercontent.com/RxZen-EXP/infecto-x/main/version.json";

    interface Progress {
        void onProgress(String message);
    }

    interface Done {
        void onDone(boolean ok);
    }

    private Updater() {
    }

    static String check(Context context) {
        String current = AssetSeeder.readLocalVersion(context);
        try {
            JSONObject remote = new JSONObject(httpGet(VERSION_URL));
            String latest = remote.optString("version", current);
            JSONObject result = new JSONObject();
            result.put("current", current);
            result.put("latest", latest);
            result.put("notes", remote.optString("notes", ""));
            result.put("zipUrl", remote.optString("zipUrl", ""));
            result.put("update", isNewer(latest, current));
            return result.toString();
        } catch (Exception error) {
            try {
                JSONObject result = new JSONObject();
                result.put("update", false);
                result.put("error", String.valueOf(error.getMessage()));
                return result.toString();
            } catch (Exception ignored) {
                return "{\"update\":false}";
            }
        }
    }

    static void install(Context context, String zipUrl, Progress progress, Done done) {
        File webDir = AssetSeeder.webDir(context);
        File staging = new File(context.getFilesDir(), "www.new");
        File backup = new File(context.getFilesDir(), "www.old");
        File archive = new File(context.getCacheDir(), "update.zip");

        try {
            progress.onProgress("Téléchargement…");
            download(zipUrl, archive, progress);

            progress.onProgress("Installation…");
            AssetSeeder.deleteRec(staging);
            if (!staging.mkdirs()) throw new IOException("dossier temporaire impossible");
            unzip(archive, staging);
            if (!new File(staging, "index.html").isFile()) {
                throw new IOException("archive incomplète");
            }

            AssetSeeder.deleteRec(backup);
            if (webDir.isDirectory() && !webDir.renameTo(backup)) {
                throw new IOException("sauvegarde impossible");
            }
            if (!staging.renameTo(webDir)) {
                if (backup.isDirectory()) backup.renameTo(webDir);
                throw new IOException("remplacement impossible");
            }

            AssetSeeder.deleteRec(backup);
            //noinspection ResultOfMethodCallIgnored
            archive.delete();
            Log.i(TAG, "Mise à jour installée");
            done.onDone(true);
        } catch (Exception error) {
            Log.e(TAG, "Mise à jour échouée", error);
            if (!webDir.exists() && backup.isDirectory()) {
                backup.renameTo(webDir);
            }
            AssetSeeder.deleteRec(staging);
            done.onDone(false);
        }
    }

    private static void download(String url, File target, Progress progress) throws IOException {
        HttpURLConnection connection = open(url);
        try (InputStream in = new BufferedInputStream(connection.getInputStream());
             FileOutputStream out = new FileOutputStream(target)) {
            int total = connection.getContentLength();
            byte[] buffer = new byte[16384];
            int read;
            long done = 0;
            int lastPercent = -1;
            while ((read = in.read(buffer)) > 0) {
                out.write(buffer, 0, read);
                done += read;
                if (total > 0) {
                    int percent = (int) (done * 100 / total);
                    if (percent != lastPercent) {
                        lastPercent = percent;
                        progress.onProgress("Téléchargement… " + percent + " %");
                    }
                }
            }
        } finally {
            connection.disconnect();
        }
    }

    private static void unzip(File archive, File target) throws IOException {
        String root = target.getCanonicalPath() + File.separator;
        try (ZipInputStream zip = new ZipInputStream(new BufferedInputStream(
                new java.io.FileInputStream(archive)))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                File out = new File(target, entry.getName());
                if (!(out.getCanonicalPath() + File.separator).startsWith(root)) {
                    throw new IOException("entrée refusée : " + entry.getName());
                }
                if (entry.isDirectory()) {
                    if (!out.isDirectory() && !out.mkdirs()) {
                        throw new IOException("dossier impossible : " + out);
                    }
                    continue;
                }
                File parent = out.getParentFile();
                if (parent != null && !parent.isDirectory() && !parent.mkdirs()) {
                    throw new IOException("dossier impossible : " + parent);
                }
                try (FileOutputStream fileOut = new FileOutputStream(out)) {
                    byte[] buffer = new byte[16384];
                    int read;
                    while ((read = zip.read(buffer)) > 0) {
                        fileOut.write(buffer, 0, read);
                    }
                }
            }
        }
    }

    private static String httpGet(String url) throws IOException {
        HttpURLConnection connection = open(url);
        try (InputStream in = connection.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) > 0) {
                out.write(buffer, 0, read);
            }
            return out.toString(StandardCharsets.UTF_8.name());
        } finally {
            connection.disconnect();
        }
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(20000);
        connection.setInstanceFollowRedirects(true);
        connection.setRequestProperty("Cache-Control", "no-cache");
        connection.setRequestProperty("User-Agent", "InfectoX-Android");
        return connection;
    }

    /** Vrai si latest est plus récente que current, en comparant les nombres. */
    static boolean isNewer(String latest, String current) {
        String[] a = latest.split("\\.");
        String[] b = current.split("\\.");
        int count = Math.max(a.length, b.length);
        for (int i = 0; i < count; i++) {
            int left = i < a.length ? toInt(a[i]) : 0;
            int right = i < b.length ? toInt(b[i]) : 0;
            if (left != right) return left > right;
        }
        return false;
    }

    private static int toInt(String value) {
        try {
            return Integer.parseInt(value.replaceAll("[^0-9]", ""));
        } catch (Exception error) {
            return 0;
        }
    }
}
