package com.tripdeck.background

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class BackgroundSyncPackage : BaseReactPackage() {
    override fun getModule(
        name: String,
        reactContext: ReactApplicationContext,
    ): NativeModule? =
        if (name == BackgroundSyncModule.NAME) {
            BackgroundSyncModule(reactContext)
        } else {
            null
        }

    override fun getReactModuleInfoProvider() =
        ReactModuleInfoProvider {
            mapOf(
                BackgroundSyncModule.NAME to
                    ReactModuleInfo(
                        BackgroundSyncModule.NAME,
                        BackgroundSyncModule::class.java.name,
                        false,
                        false,
                        false,
                        true,
                    ),
            )
        }
}
