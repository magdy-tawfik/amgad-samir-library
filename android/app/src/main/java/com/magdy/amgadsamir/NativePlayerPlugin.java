package com.magdy.amgadsamir;

import android.os.Handler;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;

import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.PlaybackParameters;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;
import android.content.Intent;
import android.os.Build;
import android.net.Uri;
import androidx.media3.common.MediaMetadata;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.PlayerView;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.yausername.youtubedl_android.YoutubeDL;
import com.yausername.youtubedl_android.YoutubeDLRequest;

import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.ServiceList;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.DeliveryMethod;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.VideoStream;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/** Native media playback (Media3) fed by on-device stream extraction. */
@CapacitorPlugin(name = "NativePlayer")
public class NativePlayerPlugin extends Plugin {
    private final ExecutorService io = Executors.newCachedThreadPool();
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile boolean npInit = false;
    private volatile boolean ydInit = false;
    private ExoPlayer player;
    private PlayerView view;
    private volatile JSObject snap = new JSObject();
    private volatile String lastError = "";

    private static class Res {
        String url; String mime; boolean video; String source;
    }

    private static String tail(Throwable e) {
        String m = String.valueOf(e.getMessage()).replace('\n', ' ');
        return m.length() > 160 ? m.substring(m.length() - 160) : m;
    }

    private void initNewPipe() {
        if (!npInit) synchronized (this) {
            if (!npInit) { NewPipe.init(new OkHttpDownloader()); npInit = true; }
        }
    }

    private Res newPipeYouTube(String id, boolean audioOnly) throws Exception {
        initNewPipe();
        StreamInfo info = StreamInfo.getInfo(ServiceList.YouTube, "https://www.youtube.com/watch?v=" + id);
        Res r = new Res(); r.source = "youtube";
        if (!audioOnly) {
            VideoStream best = null;
            for (VideoStream v : info.getVideoStreams()) {
                if (v.isVideoOnly()) continue;
                if (v.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP) continue;
                if (v.getHeight() > 720) continue;
                if (best == null || v.getHeight() > best.getHeight()) best = v;
            }
            if (best != null) { r.url = best.getContent(); r.video = true; return r; }
            String hls = info.getHlsUrl();
            if (hls != null && !hls.isEmpty()) { r.url = hls; r.video = true; r.mime = MimeTypes.APPLICATION_M3U8; return r; }
        }
        AudioStream bestA = null;
        for (AudioStream a : info.getAudioStreams()) {
            if (a.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP) continue;
            if (bestA == null || a.getAverageBitrate() > bestA.getAverageBitrate()) bestA = a;
        }
        if (bestA != null) { r.url = bestA.getContent(); r.video = false; return r; }
        throw new Exception("no youtube stream");
    }

    private volatile boolean ydUpdated = false;
    private volatile String lastYd = "";
    private Res ytdlp(String id, boolean audioOnly) throws Exception {
        if (!ydInit) synchronized (this) {
            if (!ydInit) { YoutubeDL.getInstance().init(getContext().getApplicationContext()); ydInit = true; }
        }
        if (!ydUpdated) {
            ydUpdated = true;
            try { YoutubeDL.getInstance().updateYoutubeDL(getContext().getApplicationContext(), YoutubeDL.UpdateChannel.NIGHTLY.INSTANCE); }
            catch (Throwable ignored) {}
        }
        java.io.File dir = new java.io.File(getContext().getCacheDir(), "lectures");
        dir.mkdirs();
        String prefix = (audioOnly ? "a_" : "v_") + id;
        java.io.File[] have = dir.listFiles((d, n) -> n.startsWith(prefix + ".") && !n.endsWith(".part") && !n.endsWith(".ytdl"));
        if (have != null && have.length > 0 && have[0].length() > 100000) {
            Res r = new Res(); r.source = "youtube"; r.url = Uri.fromFile(have[0]).toString(); r.video = !audioOnly; return r;
        }
        String[] clients = {"", "android_vr", "ios", "tv_embedded", "mweb", "tv", "web_safari"};
        StringBuilder errs = new StringBuilder();
        for (String cl : clients) {
            try {
                YoutubeDLRequest req = new YoutubeDLRequest("https://www.youtube.com/watch?v=" + id);
                req.addOption("-f", audioOnly ? "bestaudio[ext=m4a]/bestaudio" : "18/best[ext=mp4][height<=720]/best[height<=720]/best");
                req.addOption("-o", new java.io.File(dir, prefix + ".%(ext)s").getAbsolutePath());
                req.addOption("--no-playlist");
                req.addOption("--no-mtime");
                if (!cl.isEmpty()) req.addOption("--extractor-args", "youtube:player_client=" + cl);
                YoutubeDL.getInstance().execute(req, "dl-" + id, (progress, eta, line) -> {
                    JSObject ev = new JSObject();
                    ev.put("pct", progress);
                    ev.put("eta", eta);
                    notifyListeners("dl", ev);
                    return kotlin.Unit.INSTANCE;
                });
                java.io.File[] got = dir.listFiles((d, n) -> n.startsWith(prefix + ".") && !n.endsWith(".part") && !n.endsWith(".ytdl"));
                if (got != null && got.length > 0 && got[0].length() > 100000) {
                    Res r = new Res(); r.source = "youtube"; r.url = Uri.fromFile(got[0]).toString(); r.video = !audioOnly;
                    return r;
                }
            } catch (Throwable e) { errs.append(cl.isEmpty() ? "default" : cl).append(" "); lastYd = tail(e); }
        }
        throw new Exception("all clients failed: " + errs + lastYd);
    }

    private volatile String scClientId = null;
    private final okhttp3.OkHttpClient http = new okhttp3.OkHttpClient();
    private static final String DESKTOP_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

    private String httpGet(String url) throws Exception {
        try (okhttp3.Response resp = http.newCall(new okhttp3.Request.Builder().url(url).header("User-Agent", DESKTOP_UA).build()).execute()) {
            if (!resp.isSuccessful()) throw new Exception("http " + resp.code());
            return resp.body().string();
        }
    }

    private String scClient() throws Exception {
        if (scClientId != null) return scClientId;
        String html = httpGet("https://soundcloud.com");
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("https://a-v2\\.sndcdn\\.com/assets/[^\"]*\\.js").matcher(html);
        java.util.List<String> js = new java.util.ArrayList<>();
        while (m.find()) js.add(m.group());
        java.util.Collections.reverse(js);
        java.util.regex.Pattern cp = java.util.regex.Pattern.compile("client_id:\"([A-Za-z0-9]+)\"");
        for (String u : js) {
            try {
                java.util.regex.Matcher cm = cp.matcher(httpGet(u));
                if (cm.find()) { scClientId = cm.group(1); return scClientId; }
            } catch (Exception ignored) {}
        }
        throw new Exception("no client id");
    }

    private Res soundcloud(String id) throws Exception {
        String cid = scClient();
        org.json.JSONObject t = new org.json.JSONObject(httpGet("https://api-v2.soundcloud.com/tracks/" + id + "?client_id=" + cid));
        String auth = t.optString("track_authorization", "");
        org.json.JSONArray tc = t.getJSONObject("media").getJSONArray("transcodings");
        String pickUrl = null, pickProto = null;
        for (int pass = 0; pass < 3 && pickUrl == null; pass++) {
            for (int i = 0; i < tc.length(); i++) {
                org.json.JSONObject o = tc.getJSONObject(i);
                org.json.JSONObject f = o.getJSONObject("format");
                String proto = f.optString("protocol"), mime = f.optString("mime_type");
                boolean ok = pass == 0 ? proto.equals("progressive")
                        : pass == 1 ? (proto.equals("hls") && (mime.contains("mpeg") || mime.contains("mp4")))
                        : true;
                if (ok) { pickUrl = o.getString("url"); pickProto = proto; break; }
            }
        }
        if (pickUrl == null) throw new Exception("no transcodings");
        org.json.JSONObject st = new org.json.JSONObject(httpGet(pickUrl + "?client_id=" + cid + (auth.isEmpty() ? "" : "&track_authorization=" + auth)));
        Res r = new Res(); r.source = "soundcloud"; r.video = false; r.url = st.getString("url");
        if (pickProto.equals("hls")) r.mime = MimeTypes.APPLICATION_M3U8;
        return r;
    }

    private void ensureService() {
        Intent i = new Intent(getContext(), PlaybackService.class);
        getContext().startService(i);
        for (int k = 0; k < 60 && PlaybackService.player == null; k++) {
            try { Thread.sleep(100); } catch (InterruptedException ignored) {}
        }
        if (Build.VERSION.SDK_INT >= 33 && getContext().checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            getActivity().runOnUiThread(() -> getActivity().requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1001));
        }
    }

    @PluginMethod
    public void load(PluginCall call) {
        final String yt = call.getString("youtube", "");
        final String sc = call.getString("soundcloud", "");
        final boolean audioOnly = call.getBoolean("audioOnly", false);
        final String title = call.getString("title", "");
        final JSObject rect = call.getObject("rect");
        final String poster = call.getString("poster", "");
        io.execute(() -> {
            ensureService();
            StringBuilder errs = new StringBuilder();
            Res res = null;
            if (!yt.isEmpty()) {
                try { res = ytdlp(yt, audioOnly); }
                catch (Throwable e) { errs.append("yd:").append(tail(e)).append(";"); }
                if (res == null) {
                    try { res = newPipeYouTube(yt, audioOnly); }
                    catch (Throwable e) { errs.append("np:").append(tail(e)).append(";"); }
                }
            }
            if (res == null && !sc.isEmpty()) {
                try { res = soundcloud(sc); }
                catch (Throwable e) { errs.append("sc:").append(tail(e)).append(";"); }
            }
            if (res == null) { call.reject("no source: " + errs); return; }
            final Res fr = res;
            final CountDownLatch latch = new CountDownLatch(1);
            getActivity().runOnUiThread(() -> {
                try { start(fr, title, poster, rect); } finally { latch.countDown(); }
            });
            try { latch.await(10, TimeUnit.SECONDS); } catch (InterruptedException ignored) {}
            JSObject ret = new JSObject();
            ret.put("source", fr.source);
            ret.put("video", fr.video);
            ret.put("fellBack", !yt.isEmpty() && "soundcloud".equals(fr.source));
            ret.put("log", errs.toString());
            call.resolve(ret);
        });
    }

    private void start(Res r, String title, String poster, JSObject rect) {
        releaseInternal();
        lastError = "";
        player = PlaybackService.player;
        if (player == null) { lastError = "SERVICE"; return; }
        player.addListener(errListener);
        MediaMetadata.Builder md = new MediaMetadata.Builder().setTitle(title).setArtist("الشيخ أمجد سمير");
        if (poster != null && !poster.isEmpty()) md.setArtworkUri(Uri.parse(poster));
        MediaItem.Builder mb = new MediaItem.Builder().setUri(r.url).setMediaMetadata(md.build());
        if (r.mime != null) mb.setMimeType(r.mime);
        player.setMediaItem(mb.build());
        player.prepare();
        player.setPlayWhenReady(true);
        view = new PlayerView(getContext());
        view.setUseController(false);
        view.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
        view.setBackgroundColor(0xFF000000);
        view.setPlayer(player);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(10, 10);
        lp.gravity = Gravity.TOP | Gravity.START;
        getActivity().addContentView(view, lp);
        view.setVisibility(r.video ? View.VISIBLE : View.GONE);
        if (rect != null) applyRect(rect, r.video);
        tick();
    }

    private final Player.Listener errListener = new Player.Listener() {
        @Override public void onPlayerError(PlaybackException e) { lastError = e.getErrorCodeName(); }
    };

    private void applyRect(JSObject rect, boolean visible) {
        if (view == null) return;
        DisplayMetrics dm = getContext().getResources().getDisplayMetrics();
        float d = dm.density;
        int[] wv = new int[2]; getBridge().getWebView().getLocationOnScreen(wv);
        View content = getActivity().findViewById(android.R.id.content);
        int[] ct = new int[2]; content.getLocationOnScreen(ct);
        int x = (int) (rect.optDouble("x", 0) * d) + wv[0] - ct[0];
        int y = (int) (rect.optDouble("y", 0) * d) + wv[1] - ct[1];
        int w = (int) (rect.optDouble("w", 0) * d);
        int h = (int) (rect.optDouble("h", 0) * d);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(Math.max(w, 1), Math.max(h, 1));
        lp.gravity = Gravity.TOP | Gravity.START;
        lp.leftMargin = x; lp.topMargin = y;
        view.setLayoutParams(lp);
        view.setVisibility(visible && h > 0 ? View.VISIBLE : View.GONE);
    }

    private final Runnable ticker = this::tick;
    private void tick() {
        if (player == null) return;
        JSObject s = new JSObject();
        s.put("pos", player.getCurrentPosition() / 1000.0);
        long d = player.getDuration();
        s.put("dur", d < 0 ? 0 : d / 1000.0);
        s.put("playing", player.isPlaying());
        s.put("state", player.getPlaybackState());
        s.put("speed", player.getPlaybackParameters().speed);
        s.put("error", lastError);
        snap = s;
        main.postDelayed(ticker, 250);
    }

    private void releaseInternal() {
        main.removeCallbacks(ticker);
        if (view != null) {
            view.setPlayer(null);
            if (view.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) view.getParent()).removeView(view);
            view = null;
        }
        if (player != null) {
            player.removeListener(errListener);
            player.stop();
            player.clearMediaItems();
            player = null;
        }
        snap = new JSObject();
    }

    @PluginMethod public void openWatch(PluginCall call) {
        Intent i = new Intent(getContext(), WatchActivity.class);
        i.putExtra("videoId", call.getString("videoId", ""));
        getActivity().startActivity(i);
        call.resolve();
    }

    @PluginMethod public void state(PluginCall call) { call.resolve(snap); }

    @PluginMethod public void play(PluginCall call) {
        getActivity().runOnUiThread(() -> { if (player != null) { if (player.getPlaybackState() == Player.STATE_ENDED) player.seekTo(0); player.play(); } call.resolve(); });
    }
    @PluginMethod public void pause(PluginCall call) {
        getActivity().runOnUiThread(() -> { if (player != null) player.pause(); call.resolve(); });
    }
    @PluginMethod public void seekTo(PluginCall call) {
        final double sec = call.getDouble("sec", 0.0);
        getActivity().runOnUiThread(() -> { if (player != null) player.seekTo((long) (Math.max(sec, 0) * 1000)); call.resolve(); });
    }
    @PluginMethod public void seekBy(PluginCall call) {
        final double sec = call.getDouble("sec", 0.0);
        getActivity().runOnUiThread(() -> {
            if (player != null) player.seekTo(Math.max(0, player.getCurrentPosition() + (long) (sec * 1000)));
            call.resolve();
        });
    }
    @PluginMethod public void setSpeed(PluginCall call) {
        final double sp = call.getDouble("speed", 1.0);
        getActivity().runOnUiThread(() -> { if (player != null) player.setPlaybackParameters(new PlaybackParameters((float) sp)); call.resolve(); });
    }
    @PluginMethod public void setRect(PluginCall call) {
        final JSObject rect = call.getData();
        final boolean vis = call.getBoolean("visible", true);
        getActivity().runOnUiThread(() -> { applyRect(rect, vis); call.resolve(); });
    }
    @PluginMethod public void release(PluginCall call) {
        getActivity().runOnUiThread(() -> { releaseInternal(); call.resolve(); });
    }

    @Override protected void handleOnDestroy() { releaseInternal(); }
}
