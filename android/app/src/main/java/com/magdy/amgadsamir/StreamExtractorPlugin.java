package com.magdy.amgadsamir;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.ServiceList;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.VideoStream;

import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Extracts playable stream URLs for a YouTube video id on-device, so lectures
 * whose owner disabled embedding still play inside the app's own player.
 */
@CapacitorPlugin(name = "StreamExtractor")
public class StreamExtractorPlugin extends Plugin {
    private final ExecutorService io = Executors.newCachedThreadPool();
    private volatile boolean initialized = false;

    private void ensureInit() {
        if (!initialized) {
            synchronized (this) {
                if (!initialized) {
                    NewPipe.init(new OkHttpDownloader());
                    initialized = true;
                }
            }
        }
    }

    @PluginMethod
    public void getStream(PluginCall call) {
        String videoId = call.getString("videoId");
        boolean audioOnly = call.getBoolean("audioOnly", false);
        if (videoId == null || videoId.isEmpty()) {
            call.reject("videoId required");
            return;
        }
        io.execute(() -> {
            try {
                ensureInit();
                StreamInfo info = StreamInfo.getInfo(ServiceList.YouTube,
                        "https://www.youtube.com/watch?v=" + videoId);

                JSObject ret = new JSObject();
                ret.put("title", info.getName());

                if (audioOnly) {
                    AudioStream best = null;
                    for (AudioStream a : info.getAudioStreams()) {
                        if (best == null || a.getBitrate() > best.getBitrate()) best = a;
                    }
                    if (best != null) {
                        ret.put("url", best.getContent());
                        ret.put("type", "audio");
                        call.resolve(ret);
                        return;
                    }
                }

                // Prefer a muxed (progressive) mp4, highest quality up to 720p.
                List<VideoStream> muxed = info.getVideoStreams();
                VideoStream best = null;
                for (VideoStream v : muxed) {
                    if (v.isVideoOnly()) continue;
                    if (!"MPEG-4".equalsIgnoreCase(String.valueOf(v.getFormat()))) continue;
                    int h = v.getHeight();
                    if (h > 720) continue;
                    if (best == null || h > best.getHeight()) best = v;
                }
                if (best == null) { // any muxed stream
                    for (VideoStream v : muxed) {
                        if (!v.isVideoOnly() && (best == null || v.getHeight() > best.getHeight())) best = v;
                    }
                }
                if (best != null) {
                    ret.put("url", best.getContent());
                    ret.put("type", "mp4");
                    ret.put("height", best.getHeight());
                    call.resolve(ret);
                    return;
                }
                String hls = info.getHlsUrl();
                if (hls != null && !hls.isEmpty()) {
                    ret.put("url", hls);
                    ret.put("type", "hls");
                    call.resolve(ret);
                    return;
                }
                call.reject("no playable stream found");
            } catch (Exception e) {
                call.reject("extraction failed: " + e.getMessage(), e);
            }
        });
    }
}
