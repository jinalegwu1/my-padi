package expo.modules.padideviceactions

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.telecom.TelecomManager
import android.telephony.PhoneStateListener
import android.telephony.TelephonyManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Device actions invoked by the Android app. */
class PadiDeviceActionsModule : Module() {
  private var telephonyListener: PhoneStateListener? = null

  override fun definition() = ModuleDefinition {
    Name("PadiDeviceActions")
    Events("callState")
    AsyncFunction("dial") { phone: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("Phone context unavailable")
      val normalized = phone.filter { it.isDigit() || it == '+' }
      if (normalized.isBlank()) throw IllegalArgumentException("A valid phone number is required")
      val intent = Intent(Intent.ACTION_CALL, Uri.parse("tel:$normalized")).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
      null
    }
    AsyncFunction("answerIncomingCall") {
      val context = appContext.reactContext ?: throw IllegalStateException("Phone context unavailable")
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) throw IllegalStateException("Answering calls is not supported on this Android version")
      if (context.checkSelfPermission(Manifest.permission.ANSWER_PHONE_CALLS) != PackageManager.PERMISSION_GRANTED) {
        throw SecurityException("Phone call answering permission is required")
      }
      val telecom = context.getSystemService(Context.TELECOM_SERVICE) as TelecomManager
      telecom.acceptRingingCall()
      null
    }
    AsyncFunction("playMedia") { query: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("Media context unavailable")
      val trimmed = query.trim()
      if (trimmed.isEmpty()) throw IllegalArgumentException("A music search is required")
      val encoded = Uri.encode(trimmed)
      val candidates = listOf(
        Intent(Intent.ACTION_VIEW, Uri.parse("spotify:search:$encoded")).apply { setPackage("com.spotify.music") },
        Intent(Intent.ACTION_VIEW, Uri.parse("vnd.youtube://music/search?q=$encoded")).apply { setPackage("com.google.android.apps.youtube.music") },
        Intent(Intent.ACTION_VIEW, Uri.parse("https://music.youtube.com/search?q=$encoded")),
      )
      val intent = candidates.firstOrNull { context.packageManager.resolveActivity(it, 0) != null }
        ?: throw IllegalStateException("No supported music app is available")
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
      null
    }
    OnActivityEntersForeground { startCallListener() }
    OnDestroy { stopCallListener() }
  }

  private fun startCallListener() {
    val context = appContext.reactContext ?: return
    if (context.checkSelfPermission(Manifest.permission.READ_PHONE_STATE) != PackageManager.PERMISSION_GRANTED) return
    if (telephonyListener != null) return
    val telephony = context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
    telephonyListener = object : PhoneStateListener() {
      override fun onCallStateChanged(state: Int, incomingNumber: String?) {
        val name = when (state) {
          TelephonyManager.CALL_STATE_RINGING -> "ringing"
          TelephonyManager.CALL_STATE_OFFHOOK -> "offhook"
          else -> "idle"
        }
        sendEvent("callState", mapOf("state" to name, "incomingNumber" to (incomingNumber ?: "")))
      }
    }
    telephony.listen(telephonyListener, PhoneStateListener.LISTEN_CALL_STATE)
  }

  private fun stopCallListener() {
    val context = appContext.reactContext ?: return
    val telephony = context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
    telephonyListener?.let { telephony.listen(it, PhoneStateListener.LISTEN_NONE) }
    telephonyListener = null
  }
}
