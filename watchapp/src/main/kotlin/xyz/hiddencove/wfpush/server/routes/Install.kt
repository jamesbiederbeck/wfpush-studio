package xyz.hiddencove.wfpush.server.routes

import android.content.Context
import android.util.Log
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.call
import io.ktor.server.request.receiveMultipart
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.post
import io.ktor.http.content.PartData
import io.ktor.http.content.readAllParts
import io.ktor.http.content.streamProvider
import kotlinx.serialization.Serializable
import xyz.hiddencove.wfpush.server.Auth
import xyz.hiddencove.wfpush.storage.ApkCache
import xyz.hiddencove.wfpush.wfpush.Installer
import xyz.hiddencove.wfpush.wfpush.Validator

private const val TAG = "WfPush/Install"
private val SLUG_RE = Regex("^[a-z][a-z0-9_]*$")

@Serializable
data class InstallResponse(val status: String, val error: String? = null, val failures: List<String>? = null)

fun Route.installRoute(context: Context, auth: Auth) {
    val cache = ApkCache(context)
    val validator = Validator(context)
    val installer = Installer(context)

    post("/install") {
        Log.i(TAG, "POST /install received")

        // PSK auth
        val token = call.request.headers["Authorization"]?.removePrefix("Bearer ")?.trim()
        if (token == null || !auth.verify(token)) {
            Log.w(TAG, "Unauthorized request")
            call.respond(HttpStatusCode.Unauthorized, InstallResponse(status = "error", error = "unauthorized"))
            return@post
        }

        var slug: String? = null
        var apkBytes: ByteArray? = null

        val multipart = call.receiveMultipart()
        multipart.readAllParts().forEach { part ->
            when {
                part is PartData.FormItem && part.name == "slug" -> slug = part.value
                part is PartData.FileItem && part.name == "apk"  -> apkBytes = part.streamProvider().readBytes()
                else -> Unit
            }
            part.dispose()
        }

        val s = slug
        val apk = apkBytes

        Log.i(TAG, "slug=$s apkBytes=${apk?.size}")

        if (s == null || !SLUG_RE.matches(s)) {
            Log.e(TAG, "Invalid slug: $s")
            call.respond(HttpStatusCode.BadRequest, InstallResponse(status = "error", error = "invalid slug"))
            return@post
        }
        if (apk == null) {
            Log.e(TAG, "Missing APK")
            call.respond(HttpStatusCode.BadRequest, InstallResponse(status = "error", error = "missing apk"))
            return@post
        }

        val apkFile = cache.write(s, apk)
        Log.i(TAG, "APK cached at ${apkFile.absolutePath}")
        try {
            Log.i(TAG, "Validating…")
            val validation = validator.validate(apkFile)
            if (!validation.ok) {
                Log.e(TAG, "Validation failed: ${validation.failures}")
                cache.delete(s)
                call.respond(
                    HttpStatusCode.UnprocessableEntity,
                    InstallResponse(status = "error", failures = validation.failures),
                )
                return@post
            }

            Log.i(TAG, "Installing…")
            val result = installer.installOrUpdate(apkFile, validationToken = validation.token ?: "")
            if (!result.ok) {
                Log.e(TAG, "Install failed: ${result.error}")
                cache.delete(s)
                call.respond(HttpStatusCode.InternalServerError, InstallResponse(status = "error", error = result.error))
                return@post
            }

            Log.i(TAG, "Install succeeded for slug=$s")
            call.respond(InstallResponse(status = "ok"))
        } catch (t: Throwable) {
            Log.e(TAG, "Throwable during install", t)
            cache.delete(s)
            call.respond(HttpStatusCode.InternalServerError, InstallResponse(status = "error", error = t.toString()))
        }
    }
}
