package xyz.hiddencove.wfpush.server

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

private const val PREFS_FILE = "wfpush_secure"
private const val KEY_PSK = "psk"

class Auth(context: Context) {

    private val prefs = EncryptedSharedPreferences.create(
        context,
        PREFS_FILE,
        MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
    )

    fun getPsk(): String {
        return prefs.getString(KEY_PSK, null) ?: generateAndStorePsk()
    }

    fun rotatePsk(): String {
        val psk = generateAndStorePsk()
        prefs.edit().putString(KEY_PSK, psk).apply()
        return psk
    }

    fun verify(token: String): Boolean = token == getPsk()

    private fun generateAndStorePsk(): String {
        val digits = (100_000..999_999).random().toString()
        prefs.edit().putString(KEY_PSK, digits).apply()
        return digits
    }
}
