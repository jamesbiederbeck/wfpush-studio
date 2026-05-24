package xyz.hiddencove.wfpush.server.routes

import android.content.Context
import io.ktor.http.ContentType
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.call
import io.ktor.server.response.respond
import io.ktor.server.response.respondBytes
import io.ktor.server.routing.Route
import io.ktor.server.routing.get

private val MIME_MAP = mapOf(
    "html" to ContentType.Text.Html,
    "js"   to ContentType.Application.JavaScript,
    "wasm" to ContentType.parse("application/wasm"),
    "css"  to ContentType.Text.CSS,
    "png"  to ContentType.Image.PNG,
    "svg"  to ContentType.Image.SVG,
)

fun Route.staticEditorRoutes(context: Context) {
    get("/") {
        call.serveAsset(context, "editor/index.html", ContentType.Text.Html)
    }

    get("/assets/{path...}") {
        val path = call.parameters.getAll("path")?.joinToString("/") ?: return@get call.respond(HttpStatusCode.NotFound)
        val ext = path.substringAfterLast('.', "")
        val contentType = MIME_MAP[ext] ?: ContentType.Application.OctetStream
        call.serveAsset(context, "editor/$path", contentType)
    }
}

private suspend fun io.ktor.server.application.ApplicationCall.serveAsset(
    context: Context,
    assetPath: String,
    contentType: ContentType,
) {
    val bytes = try {
        context.assets.open(assetPath).readBytes()
    } catch (_: Exception) {
        respond(HttpStatusCode.NotFound)
        return
    }
    respondBytes(bytes, contentType)
}
