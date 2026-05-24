package xyz.hiddencove.wfpush.storage

import android.content.Context
import java.io.File

class ApkCache(private val context: Context) {

    private val cacheDir: File get() = File(context.filesDir, "installed").also { it.mkdirs() }

    fun write(slug: String, bytes: ByteArray): File {
        val file = File(cacheDir, "$slug.apk")
        file.writeBytes(bytes)
        return file
    }

    fun delete(slug: String) {
        File(cacheDir, "$slug.apk").delete()
    }

    fun get(slug: String): File? = File(cacheDir, "$slug.apk").takeIf { it.exists() }
}
