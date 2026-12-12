package in.mh177.canteen;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * 🔔 177 MH — ऑर्डर की घंटी (Blinkit के राइडर जैसी)।
 * ऐप बंद हो, स्क्रीन बंद हो, तब भी: हर 20 सेकंड Firestore से "orders where status == new" पूछती है (लॉगिन वाले की चाबी से),
 * नया ऑर्डर मिले तो अलार्म की आवाज़ (पूरी आवाज़, लूप) + कंपन + लॉक-स्क्रीन पर पूरी स्क्रीन की सूचना।
 * घंटी तब तक (60 सेकंड बजे, 45 सेकंड रुके, फिर बजे) जब तक कोई साथी ऑर्डर स्वीकार न करे या "🔕 चुप" न दबाए।
 * चाबी (refresh token) सिर्फ़ ऐप की अपनी निजी जगह (SharedPreferences) में।
 */
public class OrderRingService extends Service {
    static final String PREF = "se_ring";
    static final String CH_WATCH = "se_ring_watch";
    static final String CH_ALARM = "se_order_alarm_v1";
    static final int NID_WATCH = 4611;
    static final int NID_ALARM = 4612;
    static final String A_SILENCE = "in.mh177.canteen.RING_SILENCE";
    static final String A_TEST = "in.mh177.canteen.RING_TEST";

    static volatile boolean running = false;
    static volatile boolean ringing = false;
    static volatile long lastOk = 0;
    static volatile String lastErr = "";
    static volatile int pending = 0;
    static volatile long checks = 0;
    static volatile boolean opened = false; // सूचना से ऐप खुला — JS ऑर्डर दिखाए

    private HandlerThread th;
    private Handler h;
    private PowerManager.WakeLock wl;
    private MediaPlayer mp;
    private Vibrator vib;
    private int oldVol = -1;
    private long ringStart = 0, ringEnd = 0;
    private final Set<String> silenced = new HashSet<>();
    private List<String[]> cur = new ArrayList<>();

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREF, Context.MODE_PRIVATE); }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        th = new HandlerThread("se-ring");
        th.start();
        h = new Handler(th.getLooper());
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "mh177:orderRing");
            wl.setReferenceCounted(false);
            wl.acquire();
        } catch (Exception ignore) { }
        try { vib = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE); } catch (Exception ignore) { }
        try {
            String s = prefs(this).getString("sil", "");
            for (String x : s.split(",")) if (x.length() > 0) silenced.add(x);
        } catch (Exception ignore) { }
    }

    private void channels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel w = new NotificationChannel(CH_WATCH, "ऑर्डर की घंटी चालू", NotificationManager.IMPORTANCE_MIN);
        w.setShowBadge(false);
        nm.createNotificationChannel(w);
        NotificationChannel a = new NotificationChannel(CH_ALARM, "🔔 नया ऑर्डर (अलार्म)", NotificationManager.IMPORTANCE_HIGH);
        a.setSound(null, null); // आवाज़ हम खुद अलार्म की तरह बजाते हैं
        a.enableVibration(false);
        a.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        a.setBypassDnd(true);
        nm.createNotificationChannel(a);
    }

    private PendingIntent openApp(int req, boolean ring) {
        Intent it = new Intent(this, MainActivity.class);
        it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (ring) it.putExtra("seRing", true);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getActivity(this, req, it, fl);
    }

    private Notification watchNote() {
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CH_WATCH) : new Notification.Builder(this);
        String sub = lastErr.length() > 0 ? "⚠ " + lastErr : "ऐप बंद हो तब भी नया ऑर्डर आते ही घंटी बजेगी";
        return b.setContentTitle("🔔 ऑर्डर की घंटी चालू")
                .setContentText(sub)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setOngoing(true)
                .setContentIntent(openApp(1, false))
                .build();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        channels();
        Notification n = watchNote();
        try {
            if (Build.VERSION.SDK_INT >= 34) startForeground(NID_WATCH, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            else startForeground(NID_WATCH, n);
        } catch (Exception e) {
            lastErr = "शुरू नहीं हुई: " + e.getMessage();
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!prefs(this).getBoolean("on", false)) { stopSelf(); return START_NOT_STICKY; }
        String a = intent != null ? intent.getAction() : null;
        if (A_GSIL.equals(a)) {
            h.post(new Runnable() { public void run() { long u = System.currentTimeMillis() + G_SNZ; gSnooze = u; prefs(OrderRingService.this).edit().putLong("gSnz", u).apply(); if (pending == 0) stopSound(); stopGTone(); gallaCd(u); } });
        } else if (A_SILENCE.equals(a)) {
            h.post(new Runnable() { public void run() { silenceAll(); } });
        } else if (A_TEST.equals(a)) {
            h.post(new Runnable() { public void run() { test(); } });
        }
        if (!running) {
            running = true;
            h.post(loop);
        } else if (intent != null && intent.getBooleanExtra("now", false)) {
            h.removeCallbacks(loop);
            h.post(loop);
        }
        return START_STICKY;
    }

    private final Runnable loop = new Runnable() {
        public void run() {
            if (!running) return;
            try { poll(); } catch (Exception e) { lastErr = String.valueOf(e.getMessage()); }
            try { galla(); } catch (Exception ignore) { }
            h.postDelayed(this, every() * 1000L);
        }
    };

    /** दुकान खुली हो तो 20 सेकंड, बंद समय में 2 मिनट (Firestore की मुफ़्त सीमा बचाने को) */
    private int every() {
        SharedPreferences p = prefs(this);
        int ev = Math.max(10, p.getInt("every", 20));
        int o = p.getInt("open", -1), c = p.getInt("close", -1);
        if (o < 0 || c < 0 || o == c) return ev;
        Calendar k = Calendar.getInstance();
        int m = k.get(Calendar.HOUR_OF_DAY) * 60 + k.get(Calendar.MINUTE);
        boolean open = o < c ? (m >= o - 30 && m <= c + 30) : (m >= o - 30 || m <= c + 30);
        return open ? ev : Math.max(ev, 120);
    }

    private static String sv(JSONObject f, String k) {
        JSONObject o = f.optJSONObject(k);
        if (o == null) return "";
        if (o.has("stringValue")) return o.optString("stringValue", "");
        if (o.has("integerValue")) return o.optString("integerValue", "");
        if (o.has("doubleValue")) return o.optString("doubleValue", "");
        return "";
    }

    /** नोट में "🔁RS<रसोई का ऑर्डर id>" हो तो वह id, नहीं तो "" */
    static String rsOf(String note) {
        int i = note == null ? -1 : note.indexOf("🔁RS");
        if (i < 0) return "";
        StringBuilder b = new StringBuilder();
        for (int k = i + "🔁RS".length(); k < note.length() && b.length() < 40; k++) {
            char ch = note.charAt(k);
            if (Character.isLetterOrDigit(ch) && ch < 128) b.append(ch); else break;
        }
        return b.toString();
    }

    /** 🍛→🛒 12-12 दोपहर: 177 के ऑर्डर के नोट में "🍛RK<रसोई-नकल id>" — स्वरूप जी (रसोई ऐप) के पास गई नकल; नहीं तो "" */
    static String rkOf(String note) {
        int i = note == null ? -1 : note.indexOf("🍛RK");
        if (i < 0) return "";
        StringBuilder b = new StringBuilder();
        for (int k = i + "🍛RK".length(); k < note.length() && b.length() < 40; k++) {
            char ch = note.charAt(k);
            if (Character.isLetterOrDigit(ch) && ch < 128) b.append(ch); else break;
        }
        return b.toString();
    }

    private final Set<String> rkDone = new HashSet<>();
    private final java.util.Map<String, Long> rkAt = new java.util.HashMap<>();
    private final java.util.Map<String, Boolean> rkNew = new java.util.HashMap<>();

    /** रसोई-नकल अब भी "new"? (स्वरूप जी ने स्वीकार नहीं किया) — हर नकल 30 सेकंड में एक बार। सिर्फ़ पढ़ना; 177 का ऑर्डर नहीं बदलता।
        नकल न मिले (404 — बनी ही नहीं) या नेट न हो = "new" मानो, ताकि 177 के फ़ोन बजें (चूकने से बेहतर)। */
    private boolean rkStillNew(SharedPreferences p, String rkId) {
        if (rkDone.contains(rkId)) return false;
        long t = System.currentTimeMillis();
        Long at = rkAt.get(rkId);
        if (at != null && t - at < 30000L && rkNew.containsKey(rkId)) return rkNew.get(rkId);
        rkAt.put(rkId, t);
        String rp = p.getString("rsPid", ""), rk = p.getString("rsKey", "");
        if (rp.length() == 0 || rk.length() == 0) return true;
        boolean isNew = true;
        try {
            java.net.HttpURLConnection h = (java.net.HttpURLConnection) new java.net.URL("https://firestore.googleapis.com/v1/projects/" + rp
                    + "/databases/(default)/documents/orders/" + java.net.URLEncoder.encode(rkId, "UTF-8") + "?key=" + java.net.URLEncoder.encode(rk, "UTF-8")).openConnection();
            h.setConnectTimeout(12000);
            h.setReadTimeout(15000);
            if (h.getResponseCode() < 400) {
                JSONObject j = new JSONObject(Fs.readAll(h.getInputStream()));
                JSONObject f = j.optJSONObject("fields");
                isNew = f == null || "new".equals(sv(f, "status")) || sv(f, "status").length() == 0;
            }
        } catch (Exception ignore) { }
        rkNew.put(rkId, isNew);
        if (!isNew) { rkDone.add(rkId); if (rkDone.size() > 300) rkDone.clear(); }
        return isNew;
    }

    private final Set<String> rsDone = new HashSet<>();
    private final java.util.Map<String, Long> rsAt = new java.util.HashMap<>();
    private final java.util.Map<String, Boolean> rsNew = new java.util.HashMap<>();

    /** रसोई के Firebase में असली ऑर्डर अब भी "new"? (बिना लॉगिन — रसोई के नियम में orders get सबको खुला) — हर ऑर्डर 45 सेकंड में एक बार।
        नहीं रहा तो 177 की नकल को "rs" कर दो (सूची से हटे, किसी फ़ोन पर न बजे)। नेट न हो तो बजने दो (चूकने से बेहतर)। */
    private boolean rsStillNew(SharedPreferences p, String myId, String rsId) {
        if (rsDone.contains(rsId)) return false;
        long t = System.currentTimeMillis();
        Long at = rsAt.get(rsId);
        if (at != null && t - at < 45000L && rsNew.containsKey(rsId)) return rsNew.get(rsId);
        rsAt.put(rsId, t);
        String rp = p.getString("rsPid", ""), rk = p.getString("rsKey", "");
        if (rp.length() == 0 || rk.length() == 0) return true;
        boolean isNew = true;
        try {
            java.net.HttpURLConnection h = (java.net.HttpURLConnection) new java.net.URL("https://firestore.googleapis.com/v1/projects/" + rp
                    + "/databases/(default)/documents/orders/" + java.net.URLEncoder.encode(rsId, "UTF-8") + "?key=" + java.net.URLEncoder.encode(rk, "UTF-8")).openConnection();
            h.setConnectTimeout(12000);
            h.setReadTimeout(15000);
            int code = h.getResponseCode();
            if (code == 404) isNew = false;
            else if (code < 400) {
                JSONObject j = new JSONObject(Fs.readAll(h.getInputStream()));
                JSONObject f = j.optJSONObject("fields");
                isNew = f == null || "new".equals(sv(f, "status")) || sv(f, "status").length() == 0;
            }
        } catch (Exception ignore) { }
        rsNew.put(rsId, isNew);
        if (!isNew) {
            rsDone.add(rsId);
            if (rsDone.size() > 300) rsDone.clear();
            try {
                JSONObject fl = new JSONObject().put("status", Fs.str("rs")).put("rsSt", Fs.str("app")).put("dts", Fs.intv(t));
                JSONObject w = new JSONObject().put("update", new JSONObject().put("name", Fs.docPath(this, "orders/" + myId)).put("fields", fl))
                        .put("updateMask", new JSONObject().put("fieldPaths", new JSONArray().put("status").put("rsSt").put("dts")));
                Fs.commit(this, new JSONArray().put(w));
            } catch (Exception ignore) { }
        }
        return isNew;
    }

    private void poll() throws Exception {
        SharedPreferences p = prefs(this);
        String pid = p.getString("pid", "");
        if (pid.length() == 0) pid = Fs.pid(this);
        if (pid.length() == 0) throw new Exception("प्रोजेक्ट नहीं");
        String q = "{\"structuredQuery\":{\"from\":[{\"collectionId\":\"orders\"}],\"where\":{\"fieldFilter\":{\"field\":{\"fieldPath\":\"status\"},\"op\":\"EQUAL\",\"value\":{\"stringValue\":\"new\"}}},\"limit\":30}}";
        if (!Fs.ready(this)) { // पुरानी APK से आई चाबी (se_ring) हो तो उसे साझा जगह में ले जाओ
            Fs.set(this, p.getString("rt", ""), p.getString("key", ""), pid, null);
        }
        String s = Fs.runQuery(this, q);
        JSONArray arr = new JSONArray(s);
        List<String[]> now = new ArrayList<>();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject d = arr.getJSONObject(i).optJSONObject("document");
            if (d == null) continue;
            JSONObject f = d.optJSONObject("fields");
            if (f == null) f = new JSONObject();
            if ("signup".equals(sv(f, "src"))) continue; // नया खाता — ऑर्डर नहीं
            String name = d.optString("name", "");
            String id = name.substring(name.lastIndexOf('/') + 1);
            // 📶 12-12 (विक्रम जी): घंटी की सीढ़ी — ऑर्डर की उम्र (ts) इस फ़ोन की बारी (wait) से कम हो तो अभी नहीं।
            // 🍛 रसोई-नकल (नोट में "🔁RS<id>"): असली ऑर्डर रसोई ऐप में — सिर्फ़ rs वाले फ़ोन पर, 1 मिनट बाद, और तभी जब रसोई में अब भी "new" हो
            long age = -1;
            try { String tv = sv(f, "ts"); if (tv.length() > 0) age = System.currentTimeMillis() - (long) Double.parseDouble(tv); } catch (Exception ignore) { }
            String rsId = rsOf(sv(f, "note"));
            if (rsId.length() > 0) {
                if (!p.getBoolean("rs", false)) continue;
                if (age >= 0 && (age < 60000L || age > 3 * 3600000L)) continue;
                if (!rsStillNew(p, id, rsId)) continue;
            } else {
                // 🍛→🛒 12-12 दोपहर: स्वरूप जी (रसोई ऐप) पहले — नकल गई हो तो पूरी बारी (कैंटीन 1 मि, मालिक 2 मि) और तभी जब नकल अब भी "new";
                // नकल नहीं गई (रात / नेट) तो सीढ़ी 1 मिनट आगे (कैंटीन तुरंत, मालिक 1 मि)
                int wait = p.getInt("wait", 0);
                String rkId = rkOf(sv(f, "note"));
                if (rkId.length() > 0) {
                    if (wait > 0 && age >= 0 && age < wait * 1000L) continue;
                    if (!rkStillNew(p, rkId)) continue;
                } else {
                    int w2 = Math.max(0, wait - 60);
                    if (w2 > 0 && age >= 0 && age < w2 * 1000L) continue;
                }
            }
            int items = 0;
            JSONObject it = f.optJSONObject("items");
            if (it != null && it.optJSONObject("arrayValue") != null) {
                JSONArray v = it.optJSONObject("arrayValue").optJSONArray("values");
                if (v != null) items = v.length();
            }
            now.add(new String[]{id, sv(f, "name"), String.valueOf(items), sv(f, "addr")});
        }
        cur = now;
        checks++;
        lastOk = System.currentTimeMillis();
        boolean hadErr = lastErr.length() > 0;
        lastErr = "";
        if (hadErr) refreshWatch();
        // जो ऑर्डर अब "new" नहीं रहे, उनकी चुप्पी भी भूल जाओ
        Set<String> ids = new HashSet<>();
        for (String[] o : now) ids.add(o[0]);
        if (silenced.retainAll(ids)) saveSil();
        List<String[]> loud = new ArrayList<>();
        for (String[] o : now) if (!silenced.contains(o[0])) loud.add(o);
        pending = loud.size();
        long t = System.currentTimeMillis();
        if (loud.isEmpty()) {
            if (ringing) stopSound();
            cancelAlarm();
            return;
        }
        alarmNote(loud);
        if (ringing && t - ringStart > 60000) { stopSound(); ringEnd = t; }
        else if (!ringing && (ringEnd == 0 || t - ringEnd > 45000)) startSound();
    }

    /* ⏰ हर घंटे गल्ला गिनती (20-11-2026, विक्रम जी): सुबह gFrom से रात gTo तक हर घंटे days/{आज}/meta/gh देखो (1 doc, हर 3 मिनट)।
       इस घंटे की गिनती न हो — साथी: घंटा शुरू होने के gWait मिनट बाद, मालिक: 15 मिनट बाद — अलार्म (40 सेकंड, फिर हर 5 मिनट जब तक न हो)। */
    private long gNext = 0, gSnooze = 0, gRang = 0;
    private int gDoneH = -1;
    private String gDoneD = "";
    static final int NID_GALLA = 4417;
    static final String A_GSIL = "in.mh177.canteen.GSIL";

    private void galla() throws Exception {
        SharedPreferences p = prefs(this);
        if (!p.getBoolean("gOn", false)) return;
        long t = System.currentTimeMillis();
        if (t < gNext) return;
        gNext = t + 180000L;
        Calendar k = Calendar.getInstance();
        int H = k.get(Calendar.HOUR_OF_DAY), M = k.get(Calendar.MINUTE);
        String d = String.format(java.util.Locale.US, "%04d-%02d-%02d", k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH));
        boolean owner = p.getBoolean("gOwner", false);
        if (owner) { gallaOff(); return; }   // 06-12 (विक्रम जी): मालिक के फोन पर गल्ला-बज़र/सूचना कभी नहीं
        int wait = owner ? 15 : Math.max(0, p.getInt("gWait", 2));
        if (H < p.getInt("gFrom", 7) || H >= p.getInt("gTo", 22) || M < wait) { gallaOff(); return; }
        if (d.equals(gDoneD) && gDoneH >= H) { gallaOff(); return; }
        JSONObject doc = Fs.getDoc(this, "days/" + d + "/meta/gh");
        int lh = -1; boolean closed = false; String dd = "", by = "";
        if (doc != null) {
            JSONObject f = doc.optJSONObject("fields");
            if (f != null) {
                dd = sv(f, "d"); by = sv(f, "by");
                try { lh = Integer.parseInt(sv(f, "h")); } catch (Exception ignore) { }
                JSONObject c = f.optJSONObject("closed");
                closed = c != null && c.optBoolean("booleanValue", false);
            }
        }
        if (d.equals(dd) && (closed || lh >= H)) { gDoneD = d; gDoneH = closed ? 99 : lh; gallaOff(); return; }
        long snz = Math.max(gSnooze, p.getLong("gSnz", 0));
        if (t < snz) { gallaCd(snz); return; }
        gN++;
        gallaNote(H, owner, d.equals(dd) && lh >= 0 ? lh : -1, by);
        // 06-12 (विक्रम जी: "बज़र से परेशानी न हो, धुन बदलती रहे"): एक छोटी धुन (≈5 से., हर बार अलग), हर 10 मिनट में एक बार — लंबा अलार्म नहीं
        if (!ringing && pending == 0 && t - gRang > 600000L) { gRang = t; playGTone(); }
    }

    static final long G_SNZ = 20 * 60000L;
    private int gN = 0;
    private MediaPlayer gmp;
    private static final String[][] G_MSG = {
        {"💵 गल्ला गिनती का समय — %s", "नोट गिनकर ऐप में लिख दें — बस 1 मिनट"},
        {"🧮 %s की गिनती बाकी", "ऐप खोलें → 💵 अभी गिनें। बिज़ी हों तो ⏰ 20 मिनट बाद"},
        {"📢 विक्रम जी ने बोला है — %s", "गल्ला गिनकर डालना है, फिर आराम से बिलिंग करें"},
        {"✅ एक मिनट का काम — %s", "गल्ले के नोट गिनें और ऐप में लिखें"},
        {"⏰ %s — गल्ला याद है?", "गिनती लिखते ही यह सूचना अपने-आप हट जाएगी"},
        {"🙏 %s की गल्ला गिनती", "हिसाब साफ़ रहेगा — नोट गिनकर लिख दें"}
    };

    /** 🎵 हर बार अलग धुन (t1..t10 घूमती), एक बार बजे, फोन की अपनी आवाज़ पर — आवाज़ बढ़ाते नहीं */
    private synchronized void playGTone() {
        stopGTone();
        try {
            int k = 1 + (int) ((System.currentTimeMillis() / 60000L + gN * 3) % 10);
            int id = getResources().getIdentifier("order_t" + k, "raw", getPackageName());
            if (id == 0) return;
            gmp = new MediaPlayer();
            gmp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            gmp.setDataSource(this, Uri.parse("android.resource://" + getPackageName() + "/" + id));
            gmp.setLooping(false);
            gmp.prepare();
            gmp.start();
            h.postDelayed(new Runnable() { public void run() { stopGTone(); } }, 5000);
        } catch (Exception e) { stopGTone(); }
        try {
            if (vib != null) {
                long[] pat = new long[]{0, 250, 150, 250};
                if (Build.VERSION.SDK_INT >= 26) vib.vibrate(VibrationEffect.createWaveform(pat, -1));
                else vib.vibrate(pat, -1);
            }
        } catch (Exception ignore) { }
    }

    private synchronized void stopGTone() {
        try { if (gmp != null) { gmp.stop(); gmp.release(); } } catch (Exception ignore) { }
        gmp = null;
    }

    /** ⏳ चुप के 20 मिनट: चुपचाप सूचना में उलटी घड़ी (बिना आवाज़) */
    private long gCdShown = 0;
    private void gallaCd(long until) {
        if (gCdShown == until) return;
        gCdShown = until;
        try {
            Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CH_WATCH) : new Notification.Builder(this);
            b.setContentTitle("⏳ गल्ला गिनती — 20 मिनट का समय चल रहा है").setContentText("समय पूरा होने से पहले नोट गिनकर ऐप में लिख दें")
                    .setSmallIcon(R.mipmap.ic_launcher).setOnlyAlertOnce(true).setOngoing(false).setAutoCancel(true)
                    .setContentIntent(openApp(5, false)).setWhen(until).setShowWhen(true);
            if (Build.VERSION.SDK_INT >= 24) { b.setUsesChronometer(true); b.setChronometerCountDown(true); }
            if (Build.VERSION.SDK_INT >= 31) b.setTimeoutAfter(Math.max(1000L, until - System.currentTimeMillis()));
            ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(NID_GALLA, b.build());
        } catch (Exception ignore) { }
    }

    private void gallaOff() {
        gCdShown = 0;
        try { ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancel(NID_GALLA); } catch (Exception ignore) { }
    }

    private void gallaNote(int H, boolean owner, int lastH, String by) {
        int a = H % 12 == 0 ? 12 : H % 12;
        String hh = a + (H < 12 ? " AM" : " PM");
        String[] m = G_MSG[(gN + H) % G_MSG.length];
        String title = String.format(java.util.Locale.US, m[0], hh);
        String txt = m[1];
        gCdShown = 0;
        Intent si = new Intent(this, OrderRingService.class).setAction(A_GSIL);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent sp = PendingIntent.getService(this, 9, si, fl);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CH_ALARM) : new Notification.Builder(this);
        b.setContentTitle(title).setContentText(txt).setStyle(new Notification.BigTextStyle().bigText(txt))
                .setSmallIcon(R.mipmap.ic_launcher).setCategory(Notification.CATEGORY_REMINDER)
                .setPriority(Notification.PRIORITY_MAX).setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true).setAutoCancel(true)
                .setContentIntent(openApp(5, false))
                .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon) null, "⏰ 20 मिनट बाद", sp).build());
        try { ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(NID_GALLA, b.build()); } catch (Exception ignore) { }
    }

    private void saveSil() {
        StringBuilder b = new StringBuilder();
        for (String x : silenced) { if (b.length() > 0) b.append(','); b.append(x); }
        prefs(this).edit().putString("sil", b.toString()).apply();
    }

    private void refreshWatch() {
        try { ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(NID_WATCH, watchNote()); } catch (Exception ignore) { }
    }

    private void alarmNote(List<String[]> loud) {
        String title = loud.size() == 1 ? "🛵 नया ऑर्डर — " + (loud.get(0)[1].length() > 0 ? loud.get(0)[1] : "ग्राहक") : "🛵 " + loud.size() + " नए ऑर्डर";
        StringBuilder t = new StringBuilder();
        for (String[] o : loud) {
            if (t.length() > 0) t.append(" · ");
            t.append(o[1].length() > 0 ? o[1] : "ग्राहक").append(" (").append(o[2]).append(" सामान)");
        }
        t.append(" — खोलकर स्वीकार करें");
        Intent si = new Intent(this, OrderRingService.class).setAction(A_SILENCE);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent sp = PendingIntent.getService(this, 7, si, fl);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CH_ALARM) : new Notification.Builder(this);
        b.setContentTitle(title)
                .setContentText(t.toString())
                .setStyle(new Notification.BigTextStyle().bigText(t.toString()))
                .setSmallIcon(R.mipmap.ic_launcher)
                .setCategory(Notification.CATEGORY_ALARM)
                .setPriority(Notification.PRIORITY_MAX)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(openApp(2, true))
                .setFullScreenIntent(openApp(3, true), true)
                .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon) null, "🔕 चुप", sp).build())
                .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon) null, "📥 खोलें", openApp(4, true)).build());
        try { ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(NID_ALARM, b.build()); } catch (Exception ignore) { }
    }

    private void cancelAlarm() {
        try { ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancel(NID_ALARM); } catch (Exception ignore) { }
    }

    /** 🎵 चुनी हुई धुन: t1..t10 (APK में res/raw/order_tN) या "sys" = फोन का अलार्म */
    private Uri tone() {
        String t = prefs(this).getString("tone", "t1");
        if (t != null && t.matches("t\\d{1,2}")) {
            int id = getResources().getIdentifier("order_" + t, "raw", getPackageName());
            if (id != 0) return Uri.parse("android.resource://" + getPackageName() + "/" + id);
        }
        Uri u = null;
        try { u = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM); } catch (Exception ignore) { }
        if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        return u;
    }

    private synchronized void startSound() {
        if (ringing) return;
        ringing = true;
        ringStart = System.currentTimeMillis();
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            int mx = am.getStreamMaxVolume(AudioManager.STREAM_ALARM), v = am.getStreamVolume(AudioManager.STREAM_ALARM);
            int want = (int) Math.ceil(mx * 0.85);
            if (prefs(this).getBoolean("loud", true) && v < want) { oldVol = v; am.setStreamVolume(AudioManager.STREAM_ALARM, want, 0); }
        } catch (Exception ignore) { }
        try {
            mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            mp.setDataSource(this, tone());
            mp.setLooping(true);
            mp.prepare();
            mp.start();
        } catch (Exception e) {
            try { if (mp != null) mp.release(); } catch (Exception ignore) { }
            mp = null;
        }
        try {
            if (vib != null) {
                long[] pat = new long[]{0, 700, 400, 700, 400, 1200, 800};
                if (Build.VERSION.SDK_INT >= 26) vib.vibrate(VibrationEffect.createWaveform(pat, 0), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
                else vib.vibrate(pat, 0);
            }
        } catch (Exception ignore) { }
    }

    private synchronized void stopSound() {
        ringing = false;
        try { if (mp != null) { mp.stop(); mp.release(); } } catch (Exception ignore) { }
        mp = null;
        try { if (vib != null) vib.cancel(); } catch (Exception ignore) { }
        try {
            if (oldVol >= 0) { ((AudioManager) getSystemService(Context.AUDIO_SERVICE)).setStreamVolume(AudioManager.STREAM_ALARM, oldVol, 0); oldVol = -1; }
        } catch (Exception ignore) { }
    }

    private void silenceAll() {
        for (String[] o : cur) silenced.add(o[0]);
        saveSil();
        pending = 0;
        stopSound();
        ringEnd = 0;
        cancelAlarm();
    }

    private void test() {
        List<String[]> l = new ArrayList<>();
        l.add(new String[]{"_test", "जाँच — घंटी ठीक है ✓", "0", ""});
        alarmNote(l);
        stopSound();
        startSound();
        h.postDelayed(new Runnable() { public void run() { if (pending == 0) { stopSound(); cancelAlarm(); } } }, 8000);
    }

    @Override
    public void onDestroy() {
        running = false;
        try { h.removeCallbacksAndMessages(null); } catch (Exception ignore) { }
        stopSound();
        cancelAlarm();
        try { th.quitSafely(); } catch (Exception ignore) { }
        try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception ignore) { }
        super.onDestroy();
    }

    /** फोन चालू होते ही / ऐप अपडेट के बाद — घंटी चालू थी तो फिर से */
    public static class Boot extends android.content.BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            try {
                if (!prefs(c).getBoolean("on", false)) return;
                androidx.core.content.ContextCompat.startForegroundService(c, new Intent(c, OrderRingService.class));
            } catch (Exception ignore) { }
        }
    }
}
