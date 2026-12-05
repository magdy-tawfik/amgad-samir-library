package com.magdy.amgadsamir;

import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.RequestBody;

/** OkHttp-backed downloader for the stream extractor. */
public final class OkHttpDownloader extends Downloader {
    private static final String USER_AGENT =
            "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";
    private final OkHttpClient client;

    public OkHttpDownloader() {
        this.client = new OkHttpClient.Builder()
                .connectTimeout(30, TimeUnit.SECONDS)
                .readTimeout(30, TimeUnit.SECONDS)
                .build();
    }

    @Override
    public Response execute(Request request) throws IOException, ReCaptchaException {
        final String url = request.url();
        final okhttp3.Request.Builder rb = new okhttp3.Request.Builder().url(url);
        for (Map.Entry<String, List<String>> h : request.headers().entrySet()) {
            for (String v : h.getValue()) rb.addHeader(h.getKey(), v);
        }
        if (!request.headers().containsKey("User-Agent")) rb.header("User-Agent", USER_AGENT);

        byte[] data = request.dataToSend();
        if (data != null && data.length > 0) {
            rb.method(request.httpMethod(),
                    RequestBody.create(data, MediaType.parse("application/json")));
        } else {
            rb.method(request.httpMethod(), null);
        }

        try (okhttp3.Response r = client.newCall(rb.build()).execute()) {
            String body = r.body() != null ? r.body().string() : "";
            if (r.code() == 429) throw new ReCaptchaException("reCAPTCHA requested", url);
            return new Response(r.code(), r.message(), r.headers().toMultimap(), body, url);
        }
    }
}
