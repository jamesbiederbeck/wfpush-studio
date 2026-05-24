package xyz.hiddencove.wfpush.server

import android.content.Context
import android.net.wifi.WifiManager
import io.ktor.serialization.kotlinx.json.json
import io.ktor.server.application.install
import io.ktor.server.cio.CIO
import io.ktor.server.engine.embeddedServer
import io.ktor.server.plugins.contentnegotiation.ContentNegotiation
import io.ktor.server.routing.routing
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import xyz.hiddencove.wfpush.server.routes.installRoute
import xyz.hiddencove.wfpush.server.routes.staticEditorRoutes
import java.net.InetAddress

const val SERVER_PORT = 8080

class HttpServer(private val context: Context, private val auth: Auth) {

    private var serverJob: Job? = null
    var isRunning = false
        private set

    /** Returns the wlan0 IP address, or null if not on Wi-Fi. */
    fun wlanIp(): String? {
        val wifiMgr = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
        val ip = wifiMgr.connectionInfo.ipAddress
        if (ip == 0) return null
        return InetAddress.getByAddress(
            byteArrayOf((ip and 0xff).toByte(), (ip shr 8 and 0xff).toByte(), (ip shr 16 and 0xff).toByte(), (ip shr 24 and 0xff).toByte()),
        ).hostAddress
    }

    fun start() {
        val ip = wlanIp() ?: return  // refuse to start off Wi-Fi
        serverJob = CoroutineScope(Dispatchers.IO).launch {
            val server = embeddedServer(CIO, port = SERVER_PORT, host = ip) {
                install(ContentNegotiation) { json() }
                routing {
                    staticEditorRoutes(context)
                    installRoute(context, auth)
                }
            }
            server.start(wait = true)
        }
        isRunning = true
    }

    fun stop() {
        serverJob?.cancel()
        serverJob = null
        isRunning = false
    }
}
