package com.magdy.amgadsamir;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(StreamExtractorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
