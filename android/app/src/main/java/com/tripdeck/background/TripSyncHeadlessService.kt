package com.tripdeck.background

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

class TripSyncHeadlessService : HeadlessJsTaskService() {
    override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig =
        HeadlessJsTaskConfig(
            TASK_NAME,
            Arguments.createMap(),
            TIMEOUT_MS,
            true,
        )

    companion object {
        const val TASK_NAME = "TripDeckBackgroundSync"
        private const val TIMEOUT_MS = 30_000L
    }
}
