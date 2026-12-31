package expo.modules.stepcounter

import android.content.Context
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.fitness.FitnessLocal
import com.google.android.gms.fitness.LocalRecordingClient
import com.google.android.gms.fitness.data.LocalDataType
import com.google.android.gms.fitness.data.LocalField
import com.google.android.gms.fitness.request.LocalDataReadRequest
import java.util.concurrent.TimeUnit

// Recording API de Google en el propio teléfono: Google Play services anota los pasos con Camina cerrada y los guarda
// hasta 10 días. Sin cuenta de Google ni notificación fija; solo pide «Actividad física».
// Hace falta porque el contador del sensor solo cuenta mientras alguna app lo está escuchando, y Android 9 o más
// no le entrega el sensor a una app en segundo plano.
object StepRecording {
  // Se suscribe (si ya estaba no hace nada) y devuelve los pasos anotados entre startMs y endMs.
  // null = este teléfono no puede (sin Google Play services al día, sin permiso o falló).
  fun read(ctx: Context, startMs: Long, endMs: Long, done: (Long?) -> Unit) {
    try {
      val play = GoogleApiAvailability.getInstance()
        .isGooglePlayServicesAvailable(ctx, LocalRecordingClient.LOCAL_RECORDING_CLIENT_STEPS_MIN_VERSION_CODE)
      if (play != ConnectionResult.SUCCESS) {
        done(null)
        return
      }
      val client = FitnessLocal.getLocalRecordingClient(ctx)
      client.subscribe(LocalDataType.TYPE_STEP_COUNT_DELTA)
        .addOnSuccessListener {
          val start = startMs / 1000
          val end = endMs / 1000
          if (end <= start) {
            done(0L)
            return@addOnSuccessListener
          }
          try {
            val request = LocalDataReadRequest.Builder()
              .aggregate(LocalDataType.TYPE_STEP_COUNT_DELTA)
              .bucketByTime(1, TimeUnit.DAYS)
              .setTimeRange(start, end, TimeUnit.SECONDS)
              .build()
            client.readData(request)
              .addOnSuccessListener { response ->
                var total = 0L
                for (bucket in response.buckets) {
                  for (set in bucket.dataSets) {
                    for (point in set.dataPoints) total += point.getValue(LocalField.FIELD_STEPS).asInt()
                  }
                }
                done(total)
              }
              .addOnFailureListener { done(null) }
          } catch (e: Exception) {
            done(null)
          }
        }
        .addOnFailureListener { done(null) }
    } catch (e: Exception) {
      done(null)
    }
  }
}
