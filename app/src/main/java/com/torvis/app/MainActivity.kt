package com.torvis.app

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.speech.RecognizerIntent
import android.speech.tts.TextToSpeech
import android.view.Gravity
import android.widget.*
import androidx.activity.ComponentActivity
import androidx.core.app.ActivityCompat
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale
import kotlin.concurrent.thread

class MainActivity : ComponentActivity(), TextToSpeech.OnInitListener {
    private lateinit var transcript: LinearLayout
    private lateinit var prompt: EditText
    private lateinit var provider: Spinner
    private lateinit var apiKey: EditText
    private lateinit var status: TextView
    private lateinit var tts: TextToSpeech
    private val prefs by lazy { getSharedPreferences("torvis", MODE_PRIVATE) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        tts = TextToSpeech(this, this)
        window.statusBarColor = Color.rgb(4, 8, 20)
        window.navigationBarColor = Color.rgb(4, 8, 20)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(20, 22, 20, 16)
            background = GradientDrawable(GradientDrawable.Orientation.TL_BR,
                intArrayOf(Color.rgb(3, 7, 19), Color.rgb(10, 22, 46), Color.rgb(3, 7, 19)))
        }
        root.addView(TextView(this).apply {
            text = "T.O.R.V.I.S"; textSize = 25f; gravity = Gravity.CENTER
            setTextColor(Color.WHITE); typeface = Typeface.DEFAULT_BOLD
        }, lp(-1, 42))
        root.addView(TextView(this).apply {
            text = "◉"; textSize = 90f; gravity = Gravity.CENTER
            setTextColor(Color.rgb(110, 224, 255))
            setShadowLayer(34f, 0f, 0f, Color.rgb(20, 170, 255))
        }, lp(-1, 140))
        status = TextView(this).apply {
            text = "HOLOGRAPHIC CORE • READY"; textSize = 11f
            setTextColor(Color.rgb(121, 211, 255)); gravity = Gravity.CENTER
        }
        root.addView(status, lp(-1, 26))
        provider = Spinner(this).apply {
            adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, listOf("Gemini", "Groq"))
            setSelection(if (prefs.getString("provider", "Gemini") == "Groq") 1 else 0)
        }
        root.addView(provider, lp(-1, 48))
        apiKey = EditText(this).apply {
            hint = "Provider API key (stored on this phone)"
            setSingleLine(true); setTextColor(Color.WHITE); setHintTextColor(0xFF9AAAC0.toInt())
            setText(prefs.getString("key", ""))
        }
        root.addView(apiKey, lp(-1, 54))
        root.addView(Button(this).apply {
            text = "SAVE AI SETTINGS"
            setOnClickListener {
                prefs.edit().putString("provider", provider.selectedItem.toString())
                    .putString("key", apiKey.text.toString().trim()).apply()
                status.text = "SETTINGS SAVED ON THIS PHONE"
            }
        }, lp(-1, 48))
        val scroll = ScrollView(this)
        transcript = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(4, 8, 4, 8) }
        scroll.addView(transcript)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))
        prompt = EditText(this).apply {
            hint = "Talk to T.O.R.V.I.S…"; setTextColor(Color.WHITE); setHintTextColor(0xFF9AAAC0.toInt())
        }
        root.addView(prompt, lp(-1, 54))
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        row.addView(Button(this).apply { text = "SEND"; setOnClickListener { sendPrompt() } }, LinearLayout.LayoutParams(0, 52, 1f))
        row.addView(Button(this).apply { text = "VOICE"; setOnClickListener { listen() } }, LinearLayout.LayoutParams(0, 52, 1f))
        root.addView(row, lp(-1, 56))
        val quick = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        quick.addView(Button(this).apply { text = "OPEN APP"; setOnClickListener { chooseApp() } }, LinearLayout.LayoutParams(0, 52, 1f))
        quick.addView(Button(this).apply { text = "SMS DRAFT"; setOnClickListener { draftSms() } }, LinearLayout.LayoutParams(0, 52, 1f))
        root.addView(quick, lp(-1, 56))
        setContentView(root)
        addLine("T.O.R.V.I.S online. Save a Gemini or Groq API key to begin.")
    }

    private fun lp(w: Int, h: Int) = LinearLayout.LayoutParams(w, h)
    private fun addLine(s: String) = runOnUiThread {
        transcript.addView(TextView(this).apply {
            text = s; textSize = 14f; setTextColor(Color.WHITE); setPadding(10, 9, 10, 9)
        })
    }

    private fun sendPrompt() {
        val q = prompt.text.toString().trim()
        if (q.isEmpty()) return
        prompt.setText("")
        addLine("YOU • $q")
        val k = prefs.getString("key", "").orEmpty()
        if (k.isBlank()) { addLine("SYSTEM • Save your provider API key first."); return }
        status.text = "THINKING…"
        thread {
            try {
                val answer = if (prefs.getString("provider", "Gemini") == "Groq") groq(k, q) else gemini(k, q)
                addLine("T.O.R.V.I.S • $answer")
                tts.speak(answer, TextToSpeech.QUEUE_FLUSH, null, "torvis-answer")
                runOnUiThread { status.text = "HOLOGRAPHIC CORE • READY" }
            } catch (e: Exception) {
                addLine("ERROR • ${e.message ?: "Request failed"}")
                runOnUiThread { status.text = "CONNECTION ERROR" }
            }
        }
    }

    private fun groq(k: String, q: String): String {
        val body = JSONObject().put("model", "llama-3.3-70b-versatile")
            .put("messages", JSONArray().put(JSONObject().put("role", "user").put("content", q)))
        return post("https://api.groq.com/openai/v1/chat/completions", k, body)
            .getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content")
    }

    private fun gemini(k: String, q: String): String {
        val body = JSONObject().put("contents", JSONArray().put(JSONObject()
            .put("parts", JSONArray().put(JSONObject().put("text", q)))))
        return post("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${Uri.encode(k)}", "", body)
            .getJSONArray("candidates").getJSONObject(0).getJSONObject("content")
            .getJSONArray("parts").getJSONObject(0).getString("text")
    }

    private fun post(url: String, token: String, body: JSONObject): JSONObject {
        val c = URL(url).openConnection() as HttpURLConnection
        c.requestMethod = "POST"; c.connectTimeout = 20000; c.readTimeout = 30000
        c.setRequestProperty("Content-Type", "application/json")
        if (token.isNotBlank()) c.setRequestProperty("Authorization", "Bearer $token")
        c.doOutput = true
        c.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
        val code = c.responseCode
        val stream = if (code in 200..299) c.inputStream else c.errorStream
        val data = stream.bufferedReader().use { it.readText() }
        if (code !in 200..299) throw Exception("HTTP $code: $data")
        return JSONObject(data)
    }

    private fun listen() {
        if (ActivityCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.RECORD_AUDIO), 41); return
        }
        try {
            val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak to T.O.R.V.I.S")
            startActivityForResult(i, 42)
        } catch (_: Exception) { addLine("Speech recognition service unavailable.") }
    }

    @Deprecated("Compatibility callback")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 42 && resultCode == Activity.RESULT_OK) {
            prompt.setText(data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull().orEmpty())
            sendPrompt()
        }
    }

    private fun chooseApp() {
        val apps = packageManager.getInstalledApplications(0)
            .filter { packageManager.getLaunchIntentForPackage(it.packageName) != null }
            .map { packageManager.getApplicationLabel(it).toString() to it.packageName }.sortedBy { it.first }
        android.app.AlertDialog.Builder(this).setTitle("Choose an installed app")
            .setItems(apps.map { it.first }.toTypedArray()) { _, i ->
                packageManager.getLaunchIntentForPackage(apps[i].second)?.let { startActivity(it) }
            }.setNegativeButton("Cancel", null).show()
    }

    private fun draftSms() {
        val number = EditText(this).apply { hint = "Phone number, e.g. +92…" }
        val message = EditText(this).apply { hint = "Message to prepare" }
        val fields = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(number); addView(message) }
        android.app.AlertDialog.Builder(this).setTitle("Prepare SMS").setView(fields)
            .setNegativeButton("Cancel", null).setPositiveButton("Review in Messages") { _, _ ->
                startActivity(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:${Uri.encode(number.text.toString())}"))
                    .putExtra("sms_body", message.text.toString()))
            }.show()
    }

    override fun onInit(result: Int) { if (result == TextToSpeech.SUCCESS) tts.language = Locale.getDefault() }
    override fun onDestroy() { tts.stop(); tts.shutdown(); super.onDestroy() }
}
