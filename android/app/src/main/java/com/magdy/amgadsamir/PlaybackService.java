package com.magdy.amgadsamir;

import android.content.Intent;

import androidx.annotation.Nullable;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.ForwardingPlayer;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.session.DefaultMediaNotificationProvider;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;

/** Keeps playback alive in the background with a media notification. */
public class PlaybackService extends MediaSessionService {
    static volatile ExoPlayer player;
    private MediaSession session;

    @Override
    public void onCreate() {
        super.onCreate();
        final ExoPlayer ep = new ExoPlayer.Builder(this)
                .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(C.USAGE_MEDIA)
                        .setContentType(C.AUDIO_CONTENT_TYPE_SPEECH).build(), true)
                .setHandleAudioBecomingNoisy(true)
                .setWakeMode(C.WAKE_MODE_NETWORK)
                .setSeekBackIncrementMs(15000)
                .setSeekForwardIncrementMs(15000)
                .build();
        Player fp = new ForwardingPlayer(ep) {
            @Override public Player.Commands getAvailableCommands() {
                return super.getAvailableCommands().buildUpon()
                        .add(Player.COMMAND_SEEK_TO_NEXT).add(Player.COMMAND_SEEK_TO_PREVIOUS).build();
            }
            @Override public boolean isCommandAvailable(int c) {
                if (c == Player.COMMAND_SEEK_TO_NEXT || c == Player.COMMAND_SEEK_TO_PREVIOUS) return true;
                return super.isCommandAvailable(c);
            }
            @Override public boolean hasNextMediaItem() { return true; }
            @Override public boolean hasPreviousMediaItem() { return true; }
            @Override public void seekToNext() { ep.seekForward(); }
            @Override public void seekToPrevious() { ep.seekBack(); }
            @Override public void seekToNextMediaItem() { ep.seekForward(); }
            @Override public void seekToPreviousMediaItem() { ep.seekBack(); }
        };
        session = new MediaSession.Builder(this, fp).build();
        addSession(session);
        DefaultMediaNotificationProvider np = new DefaultMediaNotificationProvider.Builder(this).build();
        np.setSmallIcon(R.drawable.ic_stat);
        setMediaNotificationProvider(np);
        player = ep;
    }

    @Nullable @Override
    public MediaSession onGetSession(MediaSession.ControllerInfo controllerInfo) { return session; }

    @Override
    public void onTaskRemoved(@Nullable Intent rootIntent) {
        Player p = player;
        if (p == null || !p.getPlayWhenReady()) stopSelf();
    }

    @Override
    public void onDestroy() {
        player = null;
        if (session != null) { session.getPlayer().release(); session.release(); session = null; }
        super.onDestroy();
    }
}
