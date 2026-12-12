package com.infectox.game;

import android.content.Context;
import android.content.res.AssetManager;
import android.util.Log;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Copie les fichiers du jeu de l'APK vers un dossier modifiable (files/www). */
final class AssetSeeder {

    private static final String TAG = "InfectoX";

    private AssetSeeder() {
    }

    static File webDir(Context context) {
        return new File(context.getFilesDir(), "www");
    }

    /** Au premier lancement seulement : recopie l'APK vers files/www. */
    static void seedIfNeeded(Context context) throws IOException {
        File dir = webDir(context);
        if (new File(dir, "index.html").isFile()) return;
        Log.i(TAG, "Premier lancement : copie des fichiers du jeu");
        deleteRec(dir);
        copyAssetTree(context.getAssets(), "www", dir);
    }

    private static void copyAssetTree(AssetManager assets, String assetPath, File dest) throws IOException {
        String[] children = assets.list(assetPath);
        if (children == null || children.length == 0) {
            File parent = dest.getParentFile();
            if (parent != null && !parent.exists() && !parent.mkdirs()) {
                throw new IOException("Dossier impossible : " + parent);
            }
            copyFile(assets, assetPath, dest);
            return;
        }
        if (!dest.isDirectory() && !dest.mkdirs()) {
            throw new IOException("Dossier impossible : " + dest);
        }
        for (String child : children) {
            copyAssetTree(assets, assetPath + "/" + child, new File(dest, child));
        }
    }

    private static void copyFile(AssetManager assets, String assetPath, File dest) throws IOException {
        try (InputStream in = assets.open(assetPath);
             FileOutputStream out = new FileOutputStream(dest)) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) > 0) {
                out.write(buffer, 0, read);
            }
        }
    }

    static void deleteRec(File file) {
        if (file == null) return;
        File[] children = file.listFiles();
        if (children != null) {
            for (File child : children) deleteRec(child);
        }
        //noinspection ResultOfMethodCallIgnored
        file.delete();
    }

    /** Version installée, lue dans le version.json du dossier du jeu. */
    static String readLocalVersion(Context context) {
        File file = new File(webDir(context), "version.json");
        try (InputStream in = new FileInputStream(file)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[4096];
            int read;
            while ((read = in.read(buffer)) > 0) {
                out.write(buffer, 0, read);
            }
            String text = out.toString(StandardCharsets.UTF_8.name());
            return new JSONObject(text).optString("version", "0.0.0");
        } catch (Exception error) {
            return "0.0.0";
        }
    }
}
