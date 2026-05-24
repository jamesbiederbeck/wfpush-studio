package xyz.hiddencove.wfpush.wfpush

import android.content.Context
import android.os.Build
import android.util.Log
import androidx.wear.watchface.push.WatchFacePushManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.withContext
import java.io.File

private const val TAG = "WfPush/Installer"

data class InstallResult(val ok: Boolean, val error: String? = null)

class Installer(private val context: Context) {

    private val mgr: WatchFacePushManager? by lazy {
        if (Build.VERSION.SDK_INT >= 36) WatchFacePushManager(context) else null
    }
    private var activeSlotId: String? = null

    suspend fun installOrUpdate(apk: File, validationToken: String): InstallResult {
        if (Build.VERSION.SDK_INT < 36) {
            return InstallResult(ok = false, error = "Watch Face Push requires Wear OS 6 (API 36+)")
        }
        // NonCancellable + Main: the WatchFacePushManager IPC must run to completion on the main
        // dispatcher and must not be interrupted by Ktor's route-handler cancellation.
        return withContext(NonCancellable + Dispatchers.Main) {
            try {
                // Recover slotId across process restarts by querying existing slots.
                if (activeSlotId == null) {
                    val existing = mgr!!.listWatchFaces()
                    if (existing.installedWatchFaceDetails.isNotEmpty()) {
                        activeSlotId = existing.installedWatchFaceDetails.first().slotId
                        Log.i(TAG, "Recovered existing slotId=$activeSlotId")
                    }
                }
                val pfd = android.os.ParcelFileDescriptor.open(apk, android.os.ParcelFileDescriptor.MODE_READ_ONLY)
                val slotId = activeSlotId
                if (slotId == null) {
                    Log.i(TAG, "Adding new watch face slot")
                    val result = mgr!!.addWatchFace(pfd, validationToken)
                    activeSlotId = result.slotId
                    Log.i(TAG, "Added, slotId=${result.slotId}")
                } else {
                    Log.i(TAG, "Updating slot=$slotId")
                    mgr!!.updateWatchFace(slotId, pfd, validationToken)
                    Log.i(TAG, "Updated slot=$slotId")
                }
                InstallResult(ok = true)
            } catch (e: Exception) {
                Log.e(TAG, "installOrUpdate failed", e)
                InstallResult(ok = false, error = e.message)
            }
        }
    }
}
