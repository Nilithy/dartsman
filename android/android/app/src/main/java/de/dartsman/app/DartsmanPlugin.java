package de.dartsman.app;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowManager;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

/** Was die Seite in der App nicht selbst kann: Teilen-Menü, Bild in die Galerie legen, Display anlassen. */
@CapacitorPlugin(name = "Dartsman")
public class DartsmanPlugin extends Plugin {

    /** Text teilen ({ text }) oder ein PNG ({ data: Base64, name }). */
    @PluginMethod
    public void share(PluginCall call) {
        try {
            Intent send = new Intent(Intent.ACTION_SEND);
            if (call.getString("data") != null) {
                File dir = new File(getContext().getCacheDir(), "teilen");
                File file = new File(dir, fileName(call));
                if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Ordner fehlt");
                try (OutputStream out = new FileOutputStream(file)) {
                    out.write(image(call));
                }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
                send.setType("image/png").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                send.setClipData(ClipData.newRawUri(null, uri)); // Vorschau im Teilen-Menü
            } else {
                send.setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
            }
            getActivity().startActivity(Intent.createChooser(send, null));
            call.resolve();
        } catch (Exception e) {
            call.reject("Teilen: " + e.getMessage(), e);
        }
    }

    /** PNG in die Galerie legen ({ data: Base64, name }). Geht ohne Erlaubnis erst ab Android 10. */
    @PluginMethod
    public void saveImage(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Erst ab Android 10");
            return;
        }
        ContentResolver files = getContext().getContentResolver();
        Uri uri = null;
        try {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName(call));
            v.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Dartsman");
            uri = files.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (uri == null) throw new IOException("Galerie nicht erreichbar");
            try (OutputStream out = files.openOutputStream(uri)) {
                if (out == null) throw new IOException("Galerie nicht erreichbar");
                out.write(image(call));
            }
            call.resolve();
        } catch (Exception e) {
            if (uri != null) files.delete(uri, null, null);
            call.reject("Speichern: " + e.getMessage(), e);
        }
    }

    /** Display während Training und Spiel anlassen ({ on }). */
    @PluginMethod
    public void awake(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }

    private static byte[] image(PluginCall call) {
        return Base64.decode(call.getString("data", ""), Base64.DEFAULT);
    }

    private static String fileName(PluginCall call) {
        return call.getString("name", "dartsman.png").replaceAll("[^A-Za-z0-9._-]", "_");
    }
}
