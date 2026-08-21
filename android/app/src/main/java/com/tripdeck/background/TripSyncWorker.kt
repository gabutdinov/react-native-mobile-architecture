package com.tripdeck.background

import android.content.Context
import android.content.Intent
import androidx.work.Worker
import androidx.work.WorkerParameters

class TripSyncWorker(
    context: Context,
    parameters: WorkerParameters,
) : Worker(context, parameters) {
    override fun doWork(): Result =
        try {
            val service = Intent(applicationContext, TripSyncHeadlessService::class.java)
            if (applicationContext.startService(service) === null) {
                Result.retry()
            } else {
                Result.success()
            }
        } catch (_: IllegalStateException) {
            Result.retry()
        }
}
