package in.mh177.canteen;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import android.os.Build;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.OutputStream;
import java.util.Set;
import java.util.UUID;

/**
 * सब्ज़ी एक्सप्रेस — ब्लूटूथ थर्मल प्रिंटर (ESC/POS, Bluetooth Classic SPP) और A4 प्रिंट/PDF।
 * JS: BtPrinter.list(), BtPrinter.print({address, data(base64)}), BtPrinter.printHtml({html, name})
 */
@CapacitorPlugin(
    name = "BtPrinter",
    permissions = {
        @Permission(alias = "bt", strings = { Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN }),
        @Permission(alias = "loc", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "notif", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class BtPrinterPlugin extends Plugin {
    private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private WebView printView; // प्रिंट पूरा होने तक रखना ज़रूरी

    private boolean needPerm() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && getPermissionState("bt") != PermissionState.GRANTED;
    }

    private BluetoothAdapter adapter() {
        BluetoothManager m = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        return m == null ? null : m.getAdapter();
    }

    @PluginMethod
    public void list(PluginCall call) {
        if (needPerm()) { requestPermissionForAlias("bt", call, "afterPermList"); return; }
        doList(call);
    }

    @PermissionCallback
    private void afterPermList(PluginCall call) {
        if (needPerm()) { call.reject("Bluetooth की अनुमति नहीं मिली"); return; }
        doList(call);
    }

    @SuppressLint("MissingPermission")
    private void doList(PluginCall call) {
        BluetoothAdapter a = adapter();
        if (a == null) { call.reject("इस फोन में Bluetooth नहीं है"); return; }
        if (!a.isEnabled()) { call.reject("फोन का Bluetooth चालू करें"); return; }
        JSArray arr = new JSArray();
        Set<BluetoothDevice> bonded = a.getBondedDevices();
        if (bonded != null) for (BluetoothDevice d : bonded) {
            JSObject o = new JSObject();
            o.put("name", d.getName());
            o.put("address", d.getAddress());
            arr.put(o);
        }
        JSObject r = new JSObject();
        r.put("devices", arr);
        call.resolve(r);
    }

    /** 🔵 24-12 (दौर 2, भैरव में Bluetooth बंद रहने से पर्ची नहीं छपी): Android की अपनी "Bluetooth चालू करें?" खिड़की — साथी एक बार दबाए, बस।
        ऐप चुपचाप कभी चालू नहीं करता। {on:true/false} */
    @PluginMethod
    public void btOn(PluginCall call) {
        if (needPerm()) { requestPermissionForAlias("bt", call, "afterPermOn"); return; }
        doOn(call);
    }

    @PermissionCallback
    private void afterPermOn(PluginCall call) {
        if (needPerm()) { call.reject("Bluetooth की अनुमति नहीं मिली"); return; }
        doOn(call);
    }

    private void doOn(PluginCall call) {
        BluetoothAdapter a = adapter();
        if (a == null) { call.reject("इस फोन में Bluetooth नहीं है"); return; }
        if (a.isEnabled()) { JSObject r = new JSObject(); r.put("on", true); call.resolve(r); return; }
        try { startActivityForResult(call, new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), "btOnDone"); }
        catch (Exception e) { call.reject("bluetooth: " + e.getMessage()); }
    }

    @ActivityCallback
    private void btOnDone(PluginCall call, ActivityResult result) {
        if (call == null) return;
        BluetoothAdapter a = adapter();
        JSObject r = new JSObject();
        r.put("on", a != null && a.isEnabled());
        call.resolve(r);
    }

    private static final Object PRINT_LOCK = new Object();
    /** हर प्रिंटर (पता) का कौन-सा Bluetooth जुड़ाव चला — true = insecure */
    private static final java.util.concurrent.ConcurrentHashMap<String, Boolean> INSEC = new java.util.concurrent.ConcurrentHashMap<>();

    @PluginMethod
    public void print(PluginCall call) {
        if (needPerm()) { requestPermissionForAlias("bt", call, "afterPermPrint"); return; }
        doPrint(call);
    }

    @PermissionCallback
    private void afterPermPrint(PluginCall call) {
        if (needPerm()) { call.reject("Bluetooth की अनुमति नहीं मिली"); return; }
        doPrint(call);
    }

    /* 13-12-2026 (विक्रम जी: बिल छपने में 9-14 से., Sentry CANTEEN-1 — conn 5.9 से. + send 2.7 से.): हर छपाई पर नया Bluetooth जुड़ाव
       ही देरी की जड़ था। अब जुड़ाव "keep" ms तक खुला रहता है (JS बिल के लिए 60 से. भेजता है), अगला बिल उसी पर सीधा छपता है;
       warm() पहला सामान डालते ही पहले से जोड़ देता है। पुराना जुड़ाव टूटा मिले तो सिर्फ़ तब दोबारा जुड़कर पूरा काम दोबारा भेजते हैं
       जब गलती आगे वाली खाली (NUL) बाइट ("lead") के अंदर आई — यानी कागज़ पर कुछ छपा ही नहीं, इसलिए पर्ची कभी दो बार नहीं।
       keep न भेजा (लेबल/पुराना JS) = पहले जैसा: छापो और बंद। docs/बिल-छपाई-तेज़-जुड़ाव-खुला-प्रॉम्प्ट-13-12.txt */
    private static final java.util.concurrent.ConcurrentHashMap<String, BluetoothSocket> LIVE = new java.util.concurrent.ConcurrentHashMap<>();
    private static final java.util.concurrent.ConcurrentHashMap<String, Long> LIVE_TILL = new java.util.concurrent.ConcurrentHashMap<>();
    private static final Object CONN_LOCK = new Object();
    private static final java.util.concurrent.ScheduledExecutorService IDLE = java.util.concurrent.Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r, "bt-idle"); t.setDaemon(true); return t; });

    private static void dropLive(String address) {
        BluetoothSocket old = LIVE.remove(address);
        LIVE_TILL.remove(address);
        try { if (old != null) old.close(); } catch (Exception ignore) {}
    }

    /** जुड़ाव रखो — keep ms बाद (बीच में नई छपाई न हो तो) बंद */
    private static void holdLive(final String address, BluetoothSocket s, long keep) {
        final long till = System.currentTimeMillis() + keep;
        LIVE.put(address, s);
        LIVE_TILL.put(address, till);
        IDLE.schedule(() -> {
            synchronized (CONN_LOCK) {
                Long t = LIVE_TILL.get(address);
                if (t != null && t <= System.currentTimeMillis() && !PRINTING.contains(address)) dropLive(address);
            }
        }, keep + 500, java.util.concurrent.TimeUnit.MILLISECONDS);
    }
    /** प्रिंटर बंद हुआ / दूर गया (फ़ोन को पता चला) → खुला जुड़ाव तुरंत छोड़ो, ताकि अगला बिल नया जुड़ाव बनाए */
    private android.content.BroadcastReceiver aclRx;
    @Override
    public void load() {
        super.load();
        try {
            aclRx = new android.content.BroadcastReceiver() {
                @Override public void onReceive(Context c, Intent i) {
                    try {
                        BluetoothDevice d = i.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
                        if (d != null) { synchronized (CONN_LOCK) { if (!PRINTING.contains(d.getAddress())) dropLive(d.getAddress()); } }
                    } catch (Exception ignore) {}
                }
            };
            android.content.IntentFilter f = new android.content.IntentFilter(BluetoothDevice.ACTION_ACL_DISCONNECTED);
            if (Build.VERSION.SDK_INT >= 33) getContext().registerReceiver(aclRx, f, Context.RECEIVER_NOT_EXPORTED);
            else getContext().registerReceiver(aclRx, f);
        } catch (Exception ignore) {}
    }
    private static final Set<String> PRINTING = java.util.concurrent.ConcurrentHashMap.newKeySet();

    /** नया जुड़ाव — पिछली बार जो तरीका (secure/insecure) चला वही पहले; न चले तो दूसरा */
    @SuppressLint("MissingPermission")
    private BluetoothSocket openSocket(BluetoothDevice dev, String address, boolean[] insecOut) throws Exception {
        Boolean pref = INSEC.get(address);
        android.content.SharedPreferences sp = null;
        try { sp = getContext().getSharedPreferences("btprn", Context.MODE_PRIVATE); } catch (Exception ignore) {}
        if (pref == null && sp != null && sp.contains("in_" + address)) pref = sp.getBoolean("in_" + address, false);
        boolean insec = pref != null && pref;
        BluetoothSocket s = null;
        try {
            s = insec ? dev.createInsecureRfcommSocketToServiceRecord(SPP) : dev.createRfcommSocketToServiceRecord(SPP);
            s.connect();
        } catch (Exception first) {
            try { if (s != null) s.close(); } catch (Exception ignore) {}
            insec = !insec;
            s = insec ? dev.createInsecureRfcommSocketToServiceRecord(SPP) : dev.createRfcommSocketToServiceRecord(SPP);
            s.connect();
        }
        if (pref == null || pref != insec) {
            INSEC.put(address, insec);
            try { if (sp != null) sp.edit().putBoolean("in_" + address, insec).apply(); } catch (Exception ignore) {}
        }
        insecOut[0] = insec;
        return s;
    }

    private BluetoothDevice device(String address) throws Exception {
        BluetoothAdapter a = adapter();
        if (a == null || !a.isEnabled()) throw new Exception("फोन का Bluetooth चालू करें");
        // Android 12+ पर cancelDiscovery को BLUETOOTH_SCAN चाहिए — हम खोज करते ही नहीं, इसलिए न मिले तो छोड़ दो
        try { a.cancelDiscovery(); } catch (SecurityException ignore) {}
        return a.getRemoteDevice(address);
    }

    /** 🔌 13-12: पहले से जोड़ दो (बिल में पहला सामान आते ही) — कुछ भेजता नहीं, कभी गलती नहीं फेंकता */
    @PluginMethod
    public void warm(final PluginCall call) {
        final String address = call.getString("address");
        final long keep = Math.max(5000, Math.min(180000, call.getInt("keep", 60000)));
        if (address == null || needPerm()) { JSObject r = new JSObject(); r.put("ok", false); call.resolve(r); return; }
        new Thread(() -> {
            JSObject r = new JSObject();
            long t0 = System.currentTimeMillis();
            try {
                synchronized (CONN_LOCK) {
                    BluetoothSocket live = LIVE.get(address);
                    if (live != null && live.isConnected()) {
                        Long t = LIVE_TILL.get(address);
                        if (t == null || t < System.currentTimeMillis() + keep) holdLive(address, live, keep);
                        r.put("ok", true); r.put("had", true);
                    } else if (!PRINTING.contains(address)) {
                        dropLive(address);
                        boolean[] ins = new boolean[1];
                        BluetoothSocket s = openSocket(device(address), address, ins);
                        holdLive(address, s, keep);
                        r.put("ok", true); r.put("conn", System.currentTimeMillis() - t0);
                    } else r.put("ok", true);
                }
            } catch (Exception e) { r.put("ok", false); r.put("err", String.valueOf(e.getMessage())); }
            call.resolve(r);
        }).start();
    }

    /** 🤝 13-12 (विक्रम जी: बिल-प्रिंटर ज़्यादातर दिनेश जी के फ़ोन से, कभी-कभी मेरे फ़ोन से): दूसरा फ़ोन (मालिक) छापना चाहे और यह फ़ोन
        जुड़ाव पकड़े बैठा हो → खुला जुड़ाव छोड़ दो (छपाई चल रही हो तो नहीं — वह पूरी होगी)। कभी गलती नहीं फेंकता। */
    @PluginMethod
    public void release(final PluginCall call) {
        final String address = call.getString("address");
        new Thread(() -> {
            JSObject r = new JSObject();
            boolean had = false;
            if (address != null) {
                synchronized (CONN_LOCK) {
                    if (!PRINTING.contains(address)) { had = LIVE.containsKey(address); dropLive(address); }
                    else r.put("busy", true);
                }
            }
            r.put("ok", true); r.put("had", had);
            call.resolve(r);
        }).start();
    }

    @SuppressLint("MissingPermission")
    private void doPrint(final PluginCall call) {
        final String address = call.getString("address");
        final String data = call.getString("data");
        if (address == null || data == null) { call.reject("प्रिंटर या डेटा नहीं"); return; }
        final long keep = Math.max(0, Math.min(180000, call.getInt("keep", 0)));
        final int lead = Math.max(0, call.getInt("lead", 0));
        new Thread(() -> {
            BluetoothSocket s = null;
            boolean held = false;
            // 13-12: true = अभी जुड़ ही रहे हैं, प्रिंटर तक एक भी असली बाइट नहीं गई → गलती "NOCONN" (JS बिल को कतार में रखकर दोबारा जुड़ता है,
            // पर्ची दो बार नहीं छप सकती)। लिखना शुरू होने के बाद की गलती पर दोबारा नहीं।
            boolean connecting = true;
            PRINTING.add(address);
            try {
                byte[] bytes = Base64.decode(data, Base64.DEFAULT);
                // 04-12-2026: पहले 512 B / 12 ms (≈42 KB/s) — थर्मल प्रिंटर का बफ़र भरकर बीच की पट्टी गिरती थी (आधी लाइन, QR में लकीरें)।
                // अब JS से chunk/delay (पहले से 128 B / 25 ms ≈ 5 KB/s, छपाई की रफ़्तार से धीमा) + एक समय में एक छपाई।
                int chunk = Math.max(32, Math.min(1024, call.getInt("chunk", 128)));
                int delay = Math.max(5, Math.min(200, call.getInt("delay", 25)));
                long t0 = System.currentTimeMillis();
                boolean reused = false, insec = false;
                synchronized (CONN_LOCK) {
                    BluetoothSocket live = LIVE.get(address);
                    if (live != null && live.isConnected()) { s = live; reused = true; Boolean p = INSEC.get(address); insec = p != null && p; }
                    else {
                        dropLive(address);
                        boolean[] ins = new boolean[1];
                        s = openSocket(device(address), address, ins);
                        insec = ins[0];
                    }
                    LIVE.remove(address); LIVE_TILL.remove(address);
                }
                connecting = false;
                long t1 = System.currentTimeMillis();
                boolean again = false;
                synchronized (PRINT_LOCK) {
                    try {
                        writeAll(s.getOutputStream(), bytes, chunk, delay, reused ? lead : -1);
                    } catch (SafeRetry sr) {
                        // पुराना जुड़ाव टूटा था — कागज़ पर कुछ नहीं छपा (गलती खाली बाइट के अंदर) → नया जुड़ाव, पूरा काम एक बार
                        try { s.close(); } catch (Exception ignore) {}
                        again = true;
                        connecting = true;
                        boolean[] ins = new boolean[1];
                        s = openSocket(device(address), address, ins);
                        insec = ins[0];
                        connecting = false;
                        t1 = System.currentTimeMillis();
                        writeAll(s.getOutputStream(), bytes, chunk, delay, -1);
                    }
                    // जुड़ाव बंद करना हो तो आख़िरी बाइट प्रिंटर तक पहुँचने दो (06-12); खुला रहे तो छोटा विराम काफ़ी — बंद 60 से. बाद होगा
                    Thread.sleep(keep > 0 ? 150 : Math.max(600, Math.min(3000, bytes.length / 20)));
                }
                if (keep > 0) { synchronized (CONN_LOCK) { holdLive(address, s, keep); } held = true; }
                // कितना समय कहाँ गया — JS "छपाई धीमी" के साथ Sentry में भेजता है (जुड़ना / भेजना / पुराना जुड़ाव काम आया)
                JSObject r = new JSObject();
                r.put("conn", t1 - t0);
                r.put("send", System.currentTimeMillis() - t1);
                r.put("insec", insec);
                r.put("reuse", reused && !again);
                r.put("again", again);
                call.resolve(r);
            } catch (Exception e) {
                if (connecting) call.reject("प्रिंटर से जुड़ नहीं पाए — प्रिंटर चालू है? " + e.getMessage(), "NOCONN");
                else call.reject("प्रिंटर से जुड़ नहीं पाए — प्रिंटर चालू है? " + e.getMessage());
            } finally {
                PRINTING.remove(address);
                if (!held) { try { if (s != null) s.close(); } catch (Exception ignore) {} }
            }
        }).start();
    }

    /** पुराने जुड़ाव पर लिखते समय गलती, पर अभी तक सिर्फ़ खाली (NUL) बाइट गए थे */
    private static class SafeRetry extends Exception { SafeRetry(Throwable c) { super(c); } }

    /** safeUpTo >= 0: पुराना जुड़ाव — इतने बाइट तक (आगे की खाली बाइट; कम से कम पहला टुकड़ा) गलती आए तो SafeRetry */
    private static void writeAll(OutputStream out, byte[] bytes, int chunk, int delay, int safeUpTo) throws Exception {
        for (int i = 0; i < bytes.length; i += chunk) {
            try {
                out.write(bytes, i, Math.min(chunk, bytes.length - i));
                out.flush();
            } catch (java.io.IOException io) {
                if (safeUpTo >= 0 && (i == 0 || i + chunk <= safeUpTo)) throw new SafeRetry(io);
                throw io;
            }
            Thread.sleep(delay);
        }
    }

    @PluginMethod
    public void printHtml(final PluginCall call) {
        final String html = call.getString("html", "");
        final String name = call.getString("name", "सब्ज़ी एक्सप्रेस रिपोर्ट");
        getActivity().runOnUiThread(() -> {
            try {
                WebView wv = new WebView(getActivity());
                wv.getSettings().setJavaScriptEnabled(false);
                wv.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                        PrintDocumentAdapter ad = view.createPrintDocumentAdapter(name);
                        PrintAttributes attrs = new PrintAttributes.Builder()
                            .setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
                        pm.print(name, ad, attrs);
                        call.resolve();
                    }
                });
                printView = wv;
                wv.loadDataWithBaseURL("https://localhost/", html, "text/html", "UTF-8", null);
            } catch (Exception e) {
                call.reject("प्रिंट नहीं खुला: " + e.getMessage());
            }
        });
    }

    /** बिल PDF/फोटो बनाकर WhatsApp (या कोई भी ऐप) से भेजना। phone 10 अंक हो तो सीधे उसी नंबर की चैट खुलती है। */
    @PluginMethod
    public void shareFile(PluginCall call) {
        try {
            String b64 = call.getString("data");
            String name = call.getString("name", "bill").replaceAll("[^A-Za-z0-9_-]", "_");
            boolean pdf = Boolean.TRUE.equals(call.getBoolean("pdf", true));
            String phone = call.getString("phone", "");
            String text = call.getString("text", "");
            String mime = call.getString("mime", "");
            String ext = call.getString("ext", "").replaceAll("[^A-Za-z0-9]", "");
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            File dir = new File(getContext().getCacheDir(), "share");
            dir.mkdirs();
            File f;
            if (mime != null && !mime.isEmpty() && ext != null && !ext.isEmpty()) {
                f = new File(dir, name + "." + ext);
                FileOutputStream os = new FileOutputStream(f);
                os.write(bytes);
                os.close();
            } else if (pdf) {
                Bitmap bm = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                PdfDocument doc = new PdfDocument();
                PdfDocument.PageInfo pi = new PdfDocument.PageInfo.Builder(bm.getWidth(), bm.getHeight(), 1).create();
                PdfDocument.Page pg = doc.startPage(pi);
                pg.getCanvas().drawColor(Color.WHITE);
                pg.getCanvas().drawBitmap(bm, 0, 0, null);
                doc.finishPage(pg);
                f = new File(dir, name + ".pdf");
                FileOutputStream os = new FileOutputStream(f);
                doc.writeTo(os);
                os.close();
                doc.close();
            } else {
                f = new File(dir, name + ".png");
                FileOutputStream os = new FileOutputStream(f);
                os.write(bytes);
                os.close();
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent it = new Intent(Intent.ACTION_SEND);
            it.setType(mime != null && !mime.isEmpty() ? mime : (pdf ? "application/pdf" : "image/png"));
            it.putExtra(Intent.EXTRA_STREAM, uri);
            if (text != null && !text.isEmpty()) it.putExtra(Intent.EXTRA_TEXT, text);
            it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (phone != null && phone.length() == 10) {
                it.putExtra("jid", "91" + phone + "@s.whatsapp.net");
                for (String pkg : new String[] { "com.whatsapp", "com.whatsapp.w4b" }) {
                    try {
                        it.setPackage(pkg);
                        getActivity().startActivity(it);
                        call.resolve();
                        return;
                    } catch (ActivityNotFoundException ignore) { }
                }
                it.setPackage(null);
                it.removeExtra("jid");
            }
            Intent ch = Intent.createChooser(it, "बिल भेजें");
            ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(ch);
            call.resolve();
        } catch (Exception e) {
            call.reject("शेयर नहीं हुआ: " + e.getMessage());
        }
    }

    /* ================= 📍 गाड़ी की लोकेशन ================= */
    private boolean locOk() { return getPermissionState("loc") == PermissionState.GRANTED; }

    private boolean gpsOn() {
        android.location.LocationManager lm = (android.location.LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) return false;
        try { return lm.isProviderEnabled(android.location.LocationManager.GPS_PROVIDER); } catch (Exception e) { return false; }
    }

    private JSObject trackState() {
        JSObject o = new JSObject();
        o.put("perm", locOk());
        o.put("gps", gpsOn());
        o.put("running", TrackService.running);
        o.put("lastFix", TrackService.lastFix);
        return o;
    }

    @PluginMethod
    public void trackStatus(PluginCall call) { call.resolve(trackState()); }

    @PluginMethod
    public void trackStart(PluginCall call) {
        if (!locOk()) { requestPermissionForAlias("loc", call, "afterLoc"); return; }
        startTrack(call);
    }

    @PermissionCallback
    private void afterLoc(PluginCall call) {
        if (!locOk()) { call.resolve(trackState()); return; }
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notif") != PermissionState.GRANTED) {
            requestPermissionForAlias("notif", call, "afterNotif");
            return;
        }
        startTrack(call);
    }

    @PermissionCallback
    private void afterNotif(PluginCall call) { startTrack(call); }

    private void startTrack(PluginCall call) {
        try {
            Intent it = new Intent(getContext(), TrackService.class);
            it.putExtra("name", call.getString("name", ""));
            androidx.core.content.ContextCompat.startForegroundService(getContext(), it);
        } catch (Exception e) {
            JSObject o = trackState();
            o.put("error", String.valueOf(e.getMessage()));
            call.resolve(o);
            return;
        }
        call.resolve(trackState());
    }

    @PluginMethod
    public void trackStop(PluginCall call) {
        try { getContext().stopService(new Intent(getContext(), TrackService.class)); } catch (Exception ignore) { }
        call.resolve(trackState());
    }

    @PluginMethod
    public void trackDrain(PluginCall call) {
        JSObject o = trackState();
        o.put("data", TrackService.drain(getContext()));
        call.resolve(o);
    }

    @PluginMethod
    public void openLocationSettings(PluginCall call) {
        try {
            Intent it = new Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS);
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(it);
        } catch (Exception ignore) { }
        call.resolve();
    }

    /* ✉️ SMS ऐप खोलकर संदेश तैयार */
    @PluginMethod
    public void sms(PluginCall call) {
        try {
            Intent it = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + call.getString("phone", "")));
            it.putExtra("sms_body", call.getString("text", ""));
            getActivity().startActivity(it);
            call.resolve();
        } catch (Exception e) { call.reject("SMS नहीं खुला: " + e.getMessage()); }
    }

    /* कोई भी फाइल (जैसे AI वाली PDF) — base64 से बनाकर भेजना/सेव करना */
    @PluginMethod
    public void shareBytes(PluginCall call) {
        try {
            String name = call.getString("name", "file").replaceAll("[^A-Za-z0-9_.-]", "_");
            byte[] bytes = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
            File dir = new File(getContext().getCacheDir(), "share");
            dir.mkdirs();
            File f = new File(dir, name);
            FileOutputStream os = new FileOutputStream(f);
            os.write(bytes);
            os.close();
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent it = new Intent(Intent.ACTION_SEND);
            it.setType(call.getString("mime", "application/pdf"));
            it.putExtra(Intent.EXTRA_STREAM, uri);
            it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent ch = Intent.createChooser(it, "PDF भेजें / सेव करें");
            ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(ch);
            call.resolve();
        } catch (Exception e) { call.reject("फाइल नहीं बनी: " + e.getMessage()); }
    }

    /* टेक्स्ट फाइल (AI ऑडिट पैक) बनाकर भेजना/सेव करना */
    @PluginMethod
    public void shareText(PluginCall call) {
        try {
            String name = call.getString("name", "report").replaceAll("[^A-Za-z0-9_.-]", "_");
            File dir = new File(getContext().getCacheDir(), "share");
            dir.mkdirs();
            File f = new File(dir, name);
            FileOutputStream os = new FileOutputStream(f);
            os.write(call.getString("text", "").getBytes("UTF-8"));
            os.close();
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent it = new Intent(Intent.ACTION_SEND);
            it.setType(call.getString("mime", "text/plain"));
            it.putExtra(Intent.EXTRA_STREAM, uri);
            it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent ch = Intent.createChooser(it, "फाइल भेजें / सेव करें");
            ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(ch);
            call.resolve();
        } catch (Exception e) { call.reject("फाइल नहीं बनी: " + e.getMessage()); }
    }

    /* ================= 🔔 ऑर्डर की घंटी (ऐप बंद हो तब भी) ================= */
    private JSObject ringState() {
        Context c = getContext();
        JSObject o = new JSObject();
        android.content.SharedPreferences p = OrderRingService.prefs(c);
        o.put("on", p.getBoolean("on", false));
        o.put("gSnz", (double) p.getLong("gSnz", 0));
        o.put("running", OrderRingService.running);
        o.put("ringing", OrderRingService.ringing);
        o.put("pending", OrderRingService.pending);
        o.put("lastOk", OrderRingService.lastOk);
        o.put("lastErr", OrderRingService.lastErr);
        o.put("checks", OrderRingService.checks);
        o.put("opened", OrderRingService.opened);
        o.put("rk", true); // 🍛→🛒 12-12 दोपहर: स्वरूप जी (रसोई ऐप) ने ले लिया तो 177 के फ़ोन चुप
        o.put("ladder", true); // 📶 12-12: इस APK में घंटी की बारी (wait) + रसोई-नकल (rs)
        o.put("wait", p.getInt("wait", 0));
        o.put("rs", p.getBoolean("rs", false));
        o.put("notif", Build.VERSION.SDK_INT < 33 || getPermissionState("notif") == PermissionState.GRANTED);
        boolean bat = true;
        try {
            if (Build.VERSION.SDK_INT >= 23) bat = ((android.os.PowerManager) c.getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(c.getPackageName());
        } catch (Exception ignore) { }
        o.put("battery", bat);
        boolean fsi = true;
        try {
            if (Build.VERSION.SDK_INT >= 34) fsi = ((android.app.NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).canUseFullScreenIntent();
        } catch (Exception ignore) { }
        o.put("fsi", fsi);
        boolean chOn = true;
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                android.app.NotificationManager nm = (android.app.NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
                chOn = nm.areNotificationsEnabled();
                android.app.NotificationChannel ch = nm.getNotificationChannel(OrderRingService.CH_ALARM);
                if (ch != null && ch.getImportance() == android.app.NotificationManager.IMPORTANCE_NONE) chOn = false;
            }
        } catch (Exception ignore) { }
        o.put("chan", chOn);
        return o;
    }

    @PluginMethod
    public void ringStatus(PluginCall call) {
        JSObject o = ringState();
        if (call.getBoolean("consume", false)) OrderRingService.opened = false;
        call.resolve(o);
    }

    @PluginMethod
    public void ringStart(PluginCall call) {
        android.content.SharedPreferences.Editor e = OrderRingService.prefs(getContext()).edit();
        String rt = call.getString("rt", "");
        if (rt != null && rt.length() > 0) e.putString("rt", rt);
        e.putString("key", call.getString("key", ""));
        e.putString("pid", call.getString("pid", ""));
        e.putInt("every", call.getInt("every", 20));
        e.putInt("open", call.getInt("open", -1));
        e.putInt("close", call.getInt("close", -1));
        e.putBoolean("loud", call.getBoolean("loud", true));
        String tone = call.getString("tone", "");
        if (tone != null && tone.length() > 0) e.putString("tone", tone);
        // ⏰ हर घंटे गल्ला गिनती की घंटी (20-11-2026)
        e.putBoolean("gOn", call.getBoolean("gOn", false));
        e.putInt("gFrom", call.getInt("gFrom", 7));
        e.putInt("gTo", call.getInt("gTo", 22));
        e.putInt("gWait", call.getInt("gWait", 2));
        e.putBoolean("gOwner", call.getBoolean("gOwner", false));
        // 📶 12-12 (विक्रम जी): घंटी की सीढ़ी — यह फ़ोन ऑर्डर आने के कितने सेकंड बाद बजे (0 / 60 / 120); rs = रसोई का बचा ऑर्डर भी
        e.putInt("wait", Math.max(0, Math.min(900, call.getInt("wait", 0))));
        e.putBoolean("rs", call.getBoolean("rs", false));
        e.putString("rsPid", call.getString("rsPid", ""));
        e.putString("rsKey", call.getString("rsKey", ""));
        // ⏳ 06-12: साथी ने ऐप में "20 मिनट बाद" दबाया → उतनी देर चुप (उलटी गिनती की सूचना)
        try { Double gz = call.getDouble("gSnz"); if (gz != null && gz > 0) e.putLong("gSnz", gz.longValue()); } catch (Exception ignore) { }
        e.putBoolean("on", true);
        e.apply();
        Fs.set(getContext(), rt, call.getString("key", ""), call.getString("pid", ""), call.getString("name", null));
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notif") != PermissionState.GRANTED && call.getBoolean("ask", true)) {
            requestPermissionForAlias("notif", call, "afterRingNotif");
            return;
        }
        startRing(call, false);
    }

    @PermissionCallback
    private void afterRingNotif(PluginCall call) { startRing(call, false); }

    private void startRing(PluginCall call, boolean now) {
        try {
            Intent it = new Intent(getContext(), OrderRingService.class);
            if (now) it.putExtra("now", true);
            androidx.core.content.ContextCompat.startForegroundService(getContext(), it);
        } catch (Exception e) {
            JSObject o = ringState();
            o.put("error", String.valueOf(e.getMessage()));
            call.resolve(o);
            return;
        }
        call.resolve(ringState());
    }

    /** 🔑 लॉगिन की चाबी ऐप की निजी जगह में — ऐप बंद हो तब भी घंटी और लोकेशन Firestore से बात कर सकें */
    @PluginMethod
    public void authSet(PluginCall call) {
        Fs.set(getContext(), call.getString("rt", ""), call.getString("key", ""), call.getString("pid", ""), call.getString("name", null));
        JSObject o = new JSObject();
        o.put("ok", Fs.ready(getContext()));
        o.put("lastUp", TrackService.lastUp);
        o.put("upErr", TrackService.upErr);
        call.resolve(o);
    }

    @PluginMethod
    public void authClear(PluginCall call) {
        Fs.clear(getContext());
        call.resolve();
    }

    @PluginMethod
    public void ringStop(PluginCall call) {
        OrderRingService.prefs(getContext()).edit().putBoolean("on", false).remove("rt").apply();
        try { getContext().stopService(new Intent(getContext(), OrderRingService.class)); } catch (Exception ignore) { }
        call.resolve(ringState());
    }

    @PluginMethod
    public void ringSilence(PluginCall call) {
        if (OrderRingService.running) {
            try {
                androidx.core.content.ContextCompat.startForegroundService(getContext(), new Intent(getContext(), OrderRingService.class).setAction(OrderRingService.A_SILENCE));
            } catch (Exception ignore) { }
        }
        OrderRingService.opened = false;
        call.resolve(ringState());
    }

    @PluginMethod
    public void ringTest(PluginCall call) {
        try {
            androidx.core.content.ContextCompat.startForegroundService(getContext(), new Intent(getContext(), OrderRingService.class).setAction(OrderRingService.A_TEST));
        } catch (Exception e) { call.reject("घंटी नहीं बजी: " + e.getMessage()); return; }
        call.resolve(ringState());
    }

    /** 🔋 बैटरी बचत से छूट (नहीं तो कुछ फोन घंटी को सुला देते हैं) */
    @PluginMethod
    public void ringBattery(PluginCall call) {
        try {
            Intent it = new Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName()));
            getActivity().startActivity(it);
        } catch (Exception e) {
            try { getActivity().startActivity(new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignore) { }
        }
        call.resolve(ringState());
    }

    /** 📱 लॉक-स्क्रीन पर पूरी स्क्रीन वाली सूचना (Android 14+) / सूचना की सेटिंग */
    @PluginMethod
    public void ringSettings(PluginCall call) {
        String what = call.getString("what", "notif");
        try {
            Intent it;
            if ("fsi".equals(what) && Build.VERSION.SDK_INT >= 34) {
                it = new Intent(android.provider.Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getContext().getPackageName()));
            } else if (Build.VERSION.SDK_INT >= 26) {
                it = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            } else {
                it = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            }
            getActivity().startActivity(it);
        } catch (Exception e) {
            try { getActivity().startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()))); } catch (Exception ignore) { }
        }
        call.resolve(ringState());
    }

    /* ================= 📱 06-12-2026 फोन की सेहत (विक्रम जी: "सस्ता फोन धीमा — कैश सच में साफ़ हो, Google Files से जोड़ो, रीस्टार्ट बटन") =================
       सच्चाई: दूसरे ऐप्स का कैश आम ऐप नहीं मिटा सकता (Android 8+), फोन खुद रीस्टार्ट नहीं कर सकता — इसलिए:
       deviceHealth = RAM/जगह/कैश/बैटरी-बचत · clearCache = अपना कैश सच में (WebView HTTP + cache/ + code_cache/ + बाहरी cache) — localStorage/IndexedDB/लॉगिन/OTA बंडल नहीं छूते
       openCleaner = Google Files का "साफ़ करें" (न हो तो फोन का Storage) · restartApp = ऐप बंद होकर नया · powerMenu = सुलभता सेवा से पावर-मेन्यू */
    private static long dirSize(File f) {
        if (f == null || !f.exists()) return 0;
        if (f.isFile()) return f.length();
        long n = 0; File[] L = f.listFiles();
        if (L != null) for (File x : L) n += dirSize(x);
        return n;
    }
    private static long wipe(File f, boolean self) {
        if (f == null || !f.exists()) return 0;
        long n = 0;
        if (f.isDirectory()) { File[] L = f.listFiles(); if (L != null) for (File x : L) n += wipe(x, true); }
        else n += f.length();
        if (self) { try { f.delete(); } catch (Exception ignored) {} }
        return n;
    }
    private long cacheBytes() {
        Context c = getContext();
        return dirSize(c.getCacheDir()) + dirSize(c.getCodeCacheDir()) + dirSize(c.getExternalCacheDir());
    }
    @PluginMethod
    public void deviceHealth(PluginCall call) {
        try {
            Context c = getContext();
            JSObject r = new JSObject();
            android.app.ActivityManager am = (android.app.ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
            android.app.ActivityManager.MemoryInfo mi = new android.app.ActivityManager.MemoryInfo();
            if (am != null) { am.getMemoryInfo(mi); r.put("ramFree", mi.availMem); r.put("ramTotal", mi.totalMem); r.put("ramLow", mi.lowMemory); r.put("lowRamDevice", am.isLowRamDevice()); r.put("memClass", am.getMemoryClass()); }
            android.os.StatFs st = new android.os.StatFs(android.os.Environment.getDataDirectory().getPath());
            r.put("diskFree", st.getAvailableBytes()); r.put("diskTotal", st.getTotalBytes());
            r.put("cache", cacheBytes());
            File wv = new File(c.getApplicationInfo().dataDir, "app_webview");
            r.put("webData", dirSize(wv));
            android.os.PowerManager pm = (android.os.PowerManager) c.getSystemService(Context.POWER_SERVICE);
            if (pm != null) { r.put("powerSave", pm.isPowerSaveMode()); r.put("battOpt", !pm.isIgnoringBatteryOptimizations(c.getPackageName())); }
            android.os.BatteryManager bm = (android.os.BatteryManager) c.getSystemService(Context.BATTERY_SERVICE);
            if (bm != null) { int lv = bm.getIntProperty(android.os.BatteryManager.BATTERY_PROPERTY_CAPACITY); if (lv > 0 && lv <= 100) r.put("battery", lv); }
            r.put("cores", Runtime.getRuntime().availableProcessors());
            r.put("model", Build.MANUFACTURER + " " + Build.MODEL); r.put("sdk", Build.VERSION.SDK_INT);
            r.put("files", c.getPackageManager().getLaunchIntentForPackage("com.google.android.apps.nbu.files") != null);
            r.put("a11y", PowerA11yService.inst != null);
            call.resolve(r);
        } catch (Exception e) { call.reject("health: " + e.getMessage()); }
    }
    @PluginMethod
    public void clearCache(PluginCall call) {
        final Context c = getContext();
        final long before = cacheBytes();
        getActivity().runOnUiThread(() -> {
            try { WebView w = getBridge().getWebView(); if (w != null) w.clearCache(true); } catch (Exception ignored) {}
            new Thread(() -> {
                long gone = 0;
                try { gone += wipe(c.getCacheDir(), false); gone += wipe(c.getCodeCacheDir(), false); gone += wipe(c.getExternalCacheDir(), false); } catch (Exception ignored) {}
                try { Runtime.getRuntime().gc(); } catch (Exception ignored) {}
                JSObject r = new JSObject(); long after = cacheBytes();
                r.put("before", before); r.put("after", after); r.put("freed", Math.max(gone, before - after));
                call.resolve(r);
            }).start();
        });
    }
    @PluginMethod
    public void openCleaner(PluginCall call) {
        Context c = getContext(); String how = "";
        try {
            if (Build.VERSION.SDK_INT >= 25) {
                Intent i = new Intent("android.os.storage.action.MANAGE_STORAGE"); i.setPackage("com.google.android.apps.nbu.files"); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                if (i.resolveActivity(c.getPackageManager()) != null) { c.startActivity(i); how = "files-clean"; }
            }
            if (how.isEmpty()) { Intent i = c.getPackageManager().getLaunchIntentForPackage("com.google.android.apps.nbu.files"); if (i != null) { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(i); how = "files"; } }
            if (how.isEmpty() && Build.VERSION.SDK_INT >= 25) { Intent i = new Intent("android.os.storage.action.MANAGE_STORAGE"); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); if (i.resolveActivity(c.getPackageManager()) != null) { c.startActivity(i); how = "manage"; } }
            if (how.isEmpty()) { Intent i = new Intent(android.provider.Settings.ACTION_INTERNAL_STORAGE_SETTINGS); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(i); how = "settings"; }
            if (call.getBoolean("store", false) && how.equals("settings")) {
                Intent p = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.apps.nbu.files")); p.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(p); how = "store";
            }
            JSObject r = new JSObject(); r.put("how", how); call.resolve(r);
        } catch (Exception e) { call.reject("cleaner: " + e.getMessage()); }
    }
    @PluginMethod
    public void openSettings(PluginCall call) {
        String what = call.getString("what", "app"); Context c = getContext();
        try {
            Intent i;
            switch (what) {
                case "net": i = Build.VERSION.SDK_INT >= 29 ? new Intent(android.provider.Settings.Panel.ACTION_INTERNET_CONNECTIVITY) : new Intent(android.provider.Settings.ACTION_WIRELESS_SETTINGS); break;
                case "a11y": i = new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS); break;
                case "battery": i = new Intent(android.provider.Settings.ACTION_BATTERY_SAVER_SETTINGS); break;
                case "air": i = new Intent(android.provider.Settings.ACTION_AIRPLANE_MODE_SETTINGS); break; /* 13-12: बिल अटके तो एरोप्लेन बंद-चालू */
                case "bt": i = new Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS); break;
                case "wifi": i = new Intent(android.provider.Settings.ACTION_WIFI_SETTINGS); break;
                default: i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.getPackageName()));
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(i); call.resolve();
        } catch (Exception e) { call.reject("settings: " + e.getMessage()); }
    }
    @PluginMethod
    public void restartApp(PluginCall call) {
        try {
            Context c = getContext();
            Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
            if (i == null) { call.reject("no launch intent"); return; }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            android.app.PendingIntent pi = android.app.PendingIntent.getActivity(c, 7712, i, android.app.PendingIntent.FLAG_CANCEL_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
            android.app.AlarmManager al = (android.app.AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (al != null) al.set(android.app.AlarmManager.RTC, System.currentTimeMillis() + 400, pi);
            call.resolve();
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
                try { getActivity().finishAffinity(); } catch (Exception ignored) {}
                android.os.Process.killProcess(android.os.Process.myPid());
            }, 150);
        } catch (Exception e) { call.reject("restart: " + e.getMessage()); }
    }
    @PluginMethod
    public void powerMenu(PluginCall call) {
        JSObject r = new JSObject();
        if (PowerA11yService.powerMenu()) { r.put("ok", true); call.resolve(r); return; }
        try { Intent i = new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); } catch (Exception ignored) {}
        r.put("ok", false); r.put("need", "a11y"); call.resolve(r);
    }

    /* ================= 📲 13-12-2026 (विक्रम जी): ऐप के अंदर से नया APK — डाउनलोड + इंस्टॉल-स्क्रीन =================
       सिर्फ़ इसी संस्था के GitHub Releases का लिंक (repo JS से, लिंक github.com/<repo>/releases/download/ से ही शुरू हो),
       फ़ाइल का package इसी ऐप का हो और संस्करण नया हो — तभी इंस्टॉल-स्क्रीन। हमेशा ऊपर से इंस्टॉल (पुराना ऐप हटाना नहीं, डेटा/बिल सुरक्षित)। */
    private long myCode() {
        try {
            android.content.pm.PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) { return 0; }
    }
    private boolean canInstall() {
        try { return Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls(); } catch (Exception e) { return false; }
    }
    private File apkFile() { File d = new File(getContext().getCacheDir(), "apk"); d.mkdirs(); return new File(d, "naya.apk"); }

    @PluginMethod
    public void apkInfo(PluginCall call) {
        JSObject r = new JSObject();
        r.put("code", myCode()); r.put("pkg", getContext().getPackageName()); r.put("can", canInstall()); r.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(r);
    }
    @PluginMethod
    public void apkPerm(PluginCall call) {
        JSObject r = new JSObject(); boolean can = canInstall(); r.put("can", can);
        if (!can && Boolean.TRUE.equals(call.getBoolean("open", false)) && Build.VERSION.SDK_INT >= 26) {
            try {
                Intent i = new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); r.put("opened", true);
            } catch (Exception e) { r.put("opened", false); }
        }
        call.resolve(r);
    }
    @PluginMethod
    public void apkGet(final PluginCall call) {
        final String repo = call.getString("repo", "");
        final String url = call.getString("url", "");
        if (repo == null || !repo.matches("[\\w.-]+/[\\w.-]+") || url == null || url.contains("..")
            || !url.startsWith("https://github.com/" + repo + "/releases/download/") || !url.endsWith(".apk")) { call.reject("गलत लिंक — सिर्फ़ इसी ऐप के GitHub Releases से"); return; }
        new Thread(() -> {
            File f = apkFile(); File tmp = new File(f.getPath() + ".part");
            try {
                java.net.HttpURLConnection cn = null; String u = url;
                for (int hop = 0; ; hop++) {
                    if (hop > 6) throw new Exception("बहुत redirect");
                    cn = (java.net.HttpURLConnection) new java.net.URL(u).openConnection();
                    cn.setInstanceFollowRedirects(false); cn.setConnectTimeout(20000); cn.setReadTimeout(40000);
                    cn.setRequestProperty("User-Agent", "vbe-canteen-app");
                    int st = cn.getResponseCode();
                    if (st >= 300 && st < 400) {
                        String loc = cn.getHeaderField("Location"); cn.disconnect();
                        if (loc == null) throw new Exception("redirect");
                        String h = Uri.parse(loc).getHost();
                        if (!loc.startsWith("https://") || h == null || !(h.equals("github.com") || h.endsWith(".githubusercontent.com"))) throw new Exception("अनजाना पता");
                        u = loc; continue;
                    }
                    if (st != 200) throw new Exception("HTTP " + st);
                    break;
                }
                long tot = cn.getContentLengthLong(), got = 0; int last = -1;
                try (java.io.InputStream in = cn.getInputStream(); FileOutputStream os = new FileOutputStream(tmp)) {
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) > 0) {
                        os.write(buf, 0, n); got += n;
                        int pc = tot > 0 ? (int) (got * 100 / tot) : -1;
                        if (pc != last && (pc < 0 ? got % (1 << 20) < 65536 : true)) { last = pc; JSObject p = new JSObject(); p.put("pc", pc); p.put("got", got); p.put("tot", tot); notifyListeners("apkProgress", p); }
                    }
                }
                cn.disconnect();
                if (tot > 0 && got != tot) throw new Exception("फ़ाइल अधूरी आई");
                f.delete(); if (!tmp.renameTo(f)) throw new Exception("फ़ाइल सेव नहीं");
                android.content.pm.PackageInfo ai = getContext().getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
                if (ai == null) { f.delete(); throw new Exception("फ़ाइल खराब/अधूरी"); }
                if (!getContext().getPackageName().equals(ai.packageName)) { f.delete(); throw new Exception("यह दूसरे ऐप/संस्था का APK है — नहीं लगेगा"); }
                long nc = Build.VERSION.SDK_INT >= 28 ? ai.getLongVersionCode() : ai.versionCode;
                JSObject r = new JSObject(); r.put("ok", true); r.put("code", nc); r.put("mine", myCode()); r.put("size", f.length()); r.put("can", canInstall());
                call.resolve(r);
            } catch (Exception e) { tmp.delete(); call.reject("डाउनलोड नहीं हुआ: " + e.getMessage()); }
        }).start();
    }
    @PluginMethod
    public void apkOpen(PluginCall call) {
        File f = apkFile();
        if (!f.exists()) { call.reject("पहले डाउनलोड करें"); return; }
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            JSObject r = new JSObject(); r.put("can", canInstall()); call.resolve(r);
        } catch (Exception e) { call.reject("इंस्टॉल-स्क्रीन नहीं खुली: " + e.getMessage()); }
    }

    /* ================= 🔐 13-12-2026: रुके बिलों का ताले वाला बैकअप — फ़ोन के Downloads/VBE-बिल-बैकअप में =================
       फ़ाइल JS में पहले से ताले में (RSA+AES) आती है; यहाँ सिर्फ़ लिखना/पढ़ना। ऐप अपडेट / कैश-सफ़ाई में नहीं मिटती।
       Android 10+ : MediaStore Downloads · Android 7-9 : ऐप का बाहरी फ़ोल्डर (Android/data/<ऐप>/files/VBE-बिल-बैकअप) */
    private static final String BKP_DIR = "VBE-बिल-बैकअप";
    private String bkpName(PluginCall call) { String n = call.getString("name", "ruke-bill.vbe"); return n.replaceAll("[^A-Za-z0-9._-]", "_"); }
    private Uri bkpFind(String name) {
        if (Build.VERSION.SDK_INT < 29) return null;
        String rel = android.os.Environment.DIRECTORY_DOWNLOADS + "/" + BKP_DIR + "/";
        Uri col = android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI;
        try (android.database.Cursor c = getContext().getContentResolver().query(col, new String[] { android.provider.MediaStore.MediaColumns._ID },
                android.provider.MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + android.provider.MediaStore.MediaColumns.RELATIVE_PATH + "=?", new String[] { name, rel }, null)) {
            if (c != null && c.moveToFirst()) return android.content.ContentUris.withAppendedId(col, c.getLong(0));
        } catch (Exception ignored) {}
        return null;
    }
    @PluginMethod
    public void bkpWrite(PluginCall call) {
        String name = bkpName(call), text = call.getString("text", "");
        byte[] b = text.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        try {
            JSObject r = new JSObject();
            if (Build.VERSION.SDK_INT >= 29) {
                android.content.ContentResolver cr = getContext().getContentResolver();
                Uri u = bkpFind(name);
                if (u == null) {
                    android.content.ContentValues cv = new android.content.ContentValues();
                    cv.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name);
                    cv.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/octet-stream");
                    cv.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, android.os.Environment.DIRECTORY_DOWNLOADS + "/" + BKP_DIR + "/");
                    u = cr.insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                }
                if (u == null) throw new Exception("Downloads में जगह नहीं बनी");
                try (OutputStream os = cr.openOutputStream(u, "wt")) { if (os == null) throw new Exception("लिखना नहीं खुला"); os.write(b); }
                r.put("where", "Download/" + BKP_DIR + "/" + name);
            } else {
                File d = new File(getContext().getExternalFilesDir(null), BKP_DIR); d.mkdirs();
                File f = new File(d, name);
                try (FileOutputStream os = new FileOutputStream(f)) { os.write(b); }
                r.put("where", f.getPath());
            }
            r.put("ok", true); r.put("size", b.length); call.resolve(r);
        } catch (Exception e) { call.reject("बैकअप फ़ाइल नहीं लिखी: " + e.getMessage()); }
    }
    @PluginMethod
    public void bkpRead(PluginCall call) {
        String name = bkpName(call);
        try {
            java.io.InputStream in = null;
            if (Build.VERSION.SDK_INT >= 29) { Uri u = bkpFind(name); if (u != null) in = getContext().getContentResolver().openInputStream(u); }
            else { File f = new File(new File(getContext().getExternalFilesDir(null), BKP_DIR), name); if (f.exists()) in = new java.io.FileInputStream(f); }
            JSObject r = new JSObject();
            if (in == null) { r.put("ok", false); call.resolve(r); return; }
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[16384]; int n;
            try { while ((n = in.read(buf)) > 0) bo.write(buf, 0, n); } finally { in.close(); }
            r.put("ok", true); r.put("text", new String(bo.toByteArray(), java.nio.charset.StandardCharsets.UTF_8)); call.resolve(r);
        } catch (Exception e) { call.reject("बैकअप फ़ाइल नहीं पढ़ी: " + e.getMessage()); }
    }
}
