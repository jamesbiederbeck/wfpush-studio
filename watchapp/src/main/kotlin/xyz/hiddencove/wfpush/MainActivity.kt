package xyz.hiddencove.wfpush

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Text
import xyz.hiddencove.wfpush.server.Auth
import xyz.hiddencove.wfpush.server.HttpServer
import xyz.hiddencove.wfpush.server.SERVER_PORT

class MainActivity : ComponentActivity() {

    private lateinit var auth: Auth
    private lateinit var server: HttpServer

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        auth = Auth(this)
        server = HttpServer(this, auth)
        server.start()

        setContent {
            WfPushApp(
                ip = server.wlanIp() ?: "no Wi-Fi",
                port = SERVER_PORT,
                psk = auth.getPsk(),
                serverRunning = server.isRunning,
                onRotatePsk = { auth.rotatePsk() },
            )
        }
    }

    override fun onDestroy() {
        server.stop()
        super.onDestroy()
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun WfPushApp(
    ip: String,
    port: Int,
    psk: String,
    serverRunning: Boolean,
    onRotatePsk: () -> String,
) {
    var currentPsk by remember { mutableStateOf(psk) }
    var pskVisible by remember { mutableStateOf(true) }

    MaterialTheme {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black)
                .padding(12.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                text = if (serverRunning) "● WF Push" else "○ WF Push",
                color = if (serverRunning) Color(0xFF4CAF50) else Color.Gray,
                fontSize = 14.sp,
            )

            Text(
                text = "$ip:$port",
                color = Color.White,
                fontSize = 12.sp,
                fontFamily = FontFamily.Monospace,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = 6.dp),
            )

            Text(
                text = if (pskVisible) currentPsk else "••••••",
                color = Color(0xFFFFEB3B),
                fontSize = 22.sp,
                fontFamily = FontFamily.Monospace,
                modifier = Modifier
                    .padding(top = 10.dp)
                    .clickable { pskVisible = !pskVisible },
            )

            Text(
                text = "tap to hide • long-press to rotate",
                color = Color.Gray,
                fontSize = 9.sp,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .padding(top = 4.dp)
                    .combinedClickable(onLongClick = { currentPsk = onRotatePsk() }) {},
            )
        }
    }
}
