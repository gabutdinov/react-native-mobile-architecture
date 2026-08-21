package com.tripdeck.background

import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequest
import androidx.work.WorkManager
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.tripdeck.specs.NativeBackgroundSyncSchedulerSpec
import java.util.concurrent.TimeUnit

@ReactModule(name = BackgroundSyncModule.NAME)
class BackgroundSyncModule(
    private val context: ReactApplicationContext,
) : NativeBackgroundSyncSchedulerSpec(context) {
    override fun isAvailable(promise: Promise) {
        promise.resolve(true)
    }

    override fun schedule(promise: Promise) {
        try {
            val constraints =
                Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .build()
            val work =
                PeriodicWorkRequest.Builder(
                        TripSyncWorker::class.java,
                        REPEAT_INTERVAL_HOURS,
                        TimeUnit.HOURS,
                    )
                    .setConstraints(constraints)
                    .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                UNIQUE_WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                work,
            )
            promise.resolve(null)
        } catch (error: Exception) {
            promise.reject("schedule_failed", "Could not schedule background sync", error)
        }
    }

    override fun cancel(promise: Promise) {
        WorkManager.getInstance(context).cancelUniqueWork(UNIQUE_WORK_NAME)
        promise.resolve(null)
    }

    override fun getPendingRequest(promise: Promise) {
        promise.resolve(null)
    }

    override fun complete(requestId: String, succeeded: Boolean) = Unit

    companion object {
        const val NAME = NativeBackgroundSyncSchedulerSpec.NAME
        private const val UNIQUE_WORK_NAME = "saved-trip-refresh"
        private const val REPEAT_INTERVAL_HOURS = 12L
    }
}
