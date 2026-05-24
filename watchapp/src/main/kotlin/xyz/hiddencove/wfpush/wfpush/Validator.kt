package xyz.hiddencove.wfpush.wfpush

import android.content.Context
import android.util.Log
import com.google.android.wearable.watchface.validator.client.DwfValidatorFactory
import java.io.File

private const val TAG = "WfPush/Validator"

data class ValidationResult(val ok: Boolean, val failures: List<String> = emptyList(), val token: String? = null)

class Validator(private val context: Context) {

    fun validate(apk: File): ValidationResult {
        val validator = DwfValidatorFactory.create()
        val result = validator.validate(apk, context.packageName)
        return if (result.failures().isEmpty()) {
            val token = result.validationToken()
            Log.i(TAG, "Validation passed, token=$token")
            ValidationResult(ok = true, token = token)
        } else {
            val failures = result.failures().map { "${it.name()}: ${it.failureMessage()}" }
            Log.e(TAG, "Validation failed: $failures")
            ValidationResult(ok = false, failures = failures)
        }
    }
}
