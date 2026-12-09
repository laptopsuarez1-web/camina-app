import { useEffect, useRef, useState } from 'react';
import { Spinner } from '@/components/ui/Spinner';
import { View, Image, Alert, ScrollView, Platform } from 'react-native';
import { KeyboardSafe } from '@/components/ui/KeyboardSafe';
import { Text, TextInput } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { Sentry } from '@/lib/monitoring';
import { consumePendingDeepLinks } from '@/lib/deep-links';
import { emailRedirectUrl } from '@/lib/auth-links';
import { friendlyError } from '@/lib/errors';
import { Eye, EyeSlash } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { VerifyEmailCard } from '@/components/VerifyEmailCard';
import { Google, googleClientIds, googleOAuthConfigured, completeGoogleSignIn, signInWithGoogleWeb, isAppleSignInAvailable, signInWithApple } from '@/lib/oauth';

// Porteado 1:1 de renderLogin() en camina-full.html: fondo plano --authBg
// (nada de gradiente ni glow), mismo logo, mismo orden de botones, mismo
// texto. La única diferencia real con el prototipo es que aquí los botones
// hacen algo de verdad (auth de Supabase) en vez de saltar directo a la app.
type AuthKind = 'login' | 'signup';

const LAST_EMAIL_KEY = 'camina_last_email';

export default function WelcomeScreen() {
  const { modo } = useLocalSearchParams<{ modo?: string }>();
  const [authKind, setAuthKind] = useState<AuthKind>(modo === 'login' ? 'login' : 'signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // El último correo con el que entró en este teléfono queda escrito (si cierra sesión, solo pone la clave).
  useEffect(() => {
    AsyncStorage.getItem(LAST_EMAIL_KEY).then((v) => { if (v) setEmail((e) => e || v); }).catch(() => {});
  }, []);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifyStep, setVerifyStep] = useState<string | null>(null);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<'google' | 'apple' | null>(null);
  const passwordRef = useRef<TextInput>(null);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);
  const [recovering, setRecovering] = useState(false);

  const [, googleResponse, promptGoogleAsync] = Google.useIdTokenAuthRequest(googleClientIds);

  useEffect(() => {
    isAppleSignInAvailable().then(setAppleAvailable);
  }, []);

  // Red de seguridad: si se llega al login con la sesión todavía abierta (por cualquier camino), se vuelve a la app
  // en vez de pedir correo y contraseña. Solo se mira al abrir la pantalla, para no pisar la navegación de afterAuth().
  const initializing = useAuthStore((s) => s.initializing);
  const checkedOpenSession = useRef(false);
  useEffect(() => {
    if (initializing || checkedOpenSession.current) return;
    checkedOpenSession.current = true;
    if (useAuthStore.getState().session) {
      Sentry.captureMessage('Login abierto con sesión en la app', 'warning');
      router.replace('/');
      return;
    }
    // La app dice "sin sesión": se mira igual lo guardado en el teléfono, por si quedó una sesión sin publicar.
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!data.session) return;
        // La app ya publicó la sesión mientras tanto: igual se sale del login (antes se quedaba aquí con la sesión viva).
        if (!useAuthStore.getState().session) {
          Sentry.captureMessage('Login abierto con sesión guardada en el teléfono', 'warning');
          await useAuthStore.getState().refreshFromStorage();
        }
        router.replace('/');
      })
      .catch(() => {});
  }, [initializing]);

  // Vigía del login con Google: si Google devolvió "éxito" pero el canje del código por el token nunca termina
  // (expo-auth-session no avisa cuando falla), a los 20 s se avisa en vez de dejar el botón girando para siempre.
  const googleWatchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  const googleAnswered = useRef(false);
  const googleInFlight = useRef(false);
  function clearGoogleWatchdog() {
    if (googleWatchdog.current) clearTimeout(googleWatchdog.current);
    googleWatchdog.current = null;
  }
  useEffect(() => clearGoogleWatchdog, []);

  useEffect(() => {
    if (googleResponse?.type !== 'success') return;
    googleAnswered.current = true;
    clearGoogleWatchdog();
    const idToken = googleResponse.params.id_token;
    if (!idToken) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- se reinicia el estado al cambiar el dato de entrada (no es un bucle)
      setOauthLoading(false);
      Sentry.captureMessage('Google: respuesta sin id_token', 'error');
      Alert.alert('No pudimos iniciar sesión con Google', 'Google no devolvió tus datos. Intenta de nuevo o usa tu correo.');
      return;
    }
    (async () => {
      setOauthLoading(true);
      setOauthProvider('google');
      try {
        const { error } = await completeGoogleSignIn(idToken);
        if (error) {
          Sentry.captureException(error, { tags: { flujo: 'google_id_token' } });
          Alert.alert('No pudimos iniciar sesión con Google', friendlyError(error));
          return;
        }
        await afterAuth();
      } finally {
        setOauthLoading(false);
      }
    })();
  }, [googleResponse]);

  async function handleGoogle() {
    if (googleInFlight.current) return;
    googleInFlight.current = true;
    try {
      await runGoogle();
    } finally {
      googleInFlight.current = false;
    }
  }

  async function runGoogle() {
    if (!googleOAuthConfigured) {
      Alert.alert('Google no está disponible ahora', 'Usa tu correo para continuar.');
      return;
    }
    if (Platform.OS === 'android') {
      setOauthProvider('google');
      setOauthLoading(true);
      try {
        const res = await signInWithGoogleWeb();
        if (res === 'ok') await afterAuth();
      } catch (e) {
        Sentry.captureException(e, { tags: { flujo: 'google_web_android' } });
        Alert.alert('No pudimos iniciar sesión con Google', friendlyError(e, 'Intenta de nuevo o usa tu correo.'));
      } finally {
        setOauthLoading(false);
      }
      return;
    }
    googleAnswered.current = false;
    const result = await promptGoogleAsync();
    if (result.type === 'error') {
      Sentry.captureMessage(`Google: error ${result.error?.code ?? ''} ${result.error?.message ?? ''}`.trim(), 'error');
      Alert.alert('No pudimos iniciar sesión con Google', result.error?.description || result.error?.message || 'Intenta de nuevo.');
      return;
    }
    // La persona cerró la ventana de Google, o la respuesta ya llegó y se está procesando arriba.
    if (result.type !== 'success' || googleAnswered.current) return;
    setOauthProvider('google');
    setOauthLoading(true);
    clearGoogleWatchdog();
    googleWatchdog.current = setTimeout(() => {
      googleWatchdog.current = null;
      setOauthLoading(false);
      Sentry.captureMessage('Google: el canje del código no terminó en 20 s', 'error');
      Alert.alert('No pudimos iniciar sesión con Google', 'Google tardó demasiado en responder. Intenta de nuevo o usa tu correo.');
    }, 20000);
  }

  async function handleApple() {
    if (oauthLoading) return;
    setOauthLoading(true);
    setOauthProvider('apple');
    try {
      await signInWithApple();
      await afterAuth();
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      if (!message.includes('ERR_REQUEST_CANCELED')) {
        Alert.alert('No pudimos iniciar sesión con Apple', friendlyError(e, 'Intenta de nuevo.'));
      }
    } finally {
      setOauthLoading(false);
    }
  }

  async function afterAuth() {
    await useAuthStore.getState().refreshProfile();
    const { profile, profileError } = useAuthStore.getState();
    if (!profile && profileError) {
      // No pudimos LEER el perfil (mala señal): la raíz muestra el reintento en vez de mandar a un alta nueva.
      router.replace('/');
      return;
    }
    if (!profile?.full_name?.trim()) {
      // Cuenta nueva: primero la bienvenida, después Tu perfil (que consume las invitaciones pendientes al final,
      // cuando ya hay full_name). La raíz decide si la bienvenida ya se vio.
      router.replace('/');
      return;
    }
    if (!profile.terms_accepted_at) {
      router.replace('/(auth)/terminos');
      return;
    }
    const { joinedGroupId } = await consumePendingDeepLinks();
    router.replace(joinedGroupId ? { pathname: '/(tabs)/grupos/[groupId]', params: { groupId: joinedGroupId } } : '/(tabs)');
  }

  // Doble toque: setLoading llega tarde y dos toques seguidos mandaban dos altas/ingresos.
  const submitting = useRef(false);
  async function handleSubmit() {
    if (submitting.current) return;
    submitting.current = true;
    try {
      await submitCredentials();
    } finally {
      submitting.current = false;
    }
  }

  async function submitCredentials() {
    if (!email.trim() || password.length < 8) {
      Alert.alert('Faltan datos', 'Ingresa tu correo y una contraseña de al menos 8 caracteres.');
      return;
    }
    setLoading(true);
    if (authKind === 'signup') {
      // Cuenta nueva con correo: entra directo (sin confirmar antes) y verifica el correo con un código de 6 números.
      const { data: alta, error: altaError } = await supabase.functions.invoke('panel-email', {
        body: { action: 'signup', email: email.trim(), password },
      });
      if (altaError || alta?.error) {
        setLoading(false);
        Alert.alert('No pudimos crear tu cuenta', alta?.error ?? friendlyError(altaError));
        return;
      }
      if (alta?.exists) {
        setLoading(false);
        Alert.alert('Ese correo ya tiene una cuenta', 'Inicia sesión con tu contraseña. Si no la recuerdas, toca "¿Olvidaste tu contraseña?".');
        setAuthKind('login');
        return;
      }
      const { error: inError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setLoading(false);
      if (inError) {
        Alert.alert('No pudimos iniciar sesión', friendlyError(inError));
        return;
      }
      AsyncStorage.setItem(LAST_EMAIL_KEY, email.trim()).catch(() => {});
      setVerifyStep(email.trim());
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);

    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        setAwaitingConfirmation(email.trim());
        return;
      }
      Alert.alert('No pudimos iniciar sesión', friendlyError(error));
      return;
    }
    AsyncStorage.setItem(LAST_EMAIL_KEY, email.trim()).catch(() => {});
    await afterAuth();
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      Alert.alert('Falta tu correo', 'Escribe tu correo arriba primero.');
      return;
    }
    setRecovering(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: emailRedirectUrl(),
    });
    setRecovering(false);
    if (error) {
      Alert.alert('No pudimos mandar el correo', friendlyError(error));
      return;
    }
    setRecoverySent(true);
  }

  // Después de confirmar el correo, entra solo: probamos iniciar sesión cada
  // pocos segundos (y con el botón) sin importar por dónde se abrió el link.
  // Solo "email not confirmed" significa "todavía no": cualquier otro error (límite
  // de intentos, sin conexión) se muestra tal cual en vez de quedar mudo, y el
  // sondeo se frena un rato tras un 429 para no gastar el límite del servidor.
  const [enteringNow, setEnteringNow] = useState(false);
  const pausedUntil = useRef(0);
  async function tryEnterAfterConfirmation(showError: boolean) {
    if (!awaitingConfirmation || !password) return;
    if (!showError && Date.now() < pausedUntil.current) return;
    const { data, error } = await supabase.auth.signInWithPassword({ email: awaitingConfirmation, password });
    if (error || !data.session) {
      const code = (error as { code?: string } | null)?.code ?? '';
      const notConfirmed = code === 'email_not_confirmed' || !!error?.message?.toLowerCase().includes('email not confirmed');
      if (code === 'over_request_rate_limit') pausedUntil.current = Date.now() + 60_000;
      if (showError) {
        if (notConfirmed) Alert.alert('Todavía no está confirmado', 'Abre el link del correo y después toca este botón de nuevo. Si no te llegó, toca "Reenviar correo" y revisa spam.');
        else Alert.alert('No pudimos entrar', friendlyError(error, 'Intenta de nuevo en un momento.'));
      }
      return;
    }
    setAwaitingConfirmation(null);
    await afterAuth();
  }
  useEffect(() => {
    if (!awaitingConfirmation) return;
    const id = setInterval(() => {
      tryEnterAfterConfirmation(false);
    }, 15000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awaitingConfirmation, password]);

  async function resendConfirmation() {
    if (!awaitingConfirmation) return;
    setResending(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: awaitingConfirmation,
      options: { emailRedirectTo: emailRedirectUrl() },
    });
    setResending(false);
    if (error) Alert.alert('No pudimos reenviar el correo', friendlyError(error, 'No pudimos mandar el correo ahora. Intenta en unos minutos o escríbenos a soporte.'));
    else Alert.alert('Listo', 'Te mandamos el correo de nuevo.');
  }

  if (verifyStep) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.authBg }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }} keyboardShouldPersistTaps="handled">
          <Text accessibilityRole="header" style={{ color: '#fff', fontSize: 28, fontWeight: '800', marginBottom: 8 }}>¡Cuenta creada!</Text>
          <Text style={{ color: colors.authMuted, fontSize: 15, lineHeight: 21, marginBottom: 20 }}>
            Ya puedes usar Camina. Verifica tu correo ahora o hazlo más tarde desde tu Perfil.
          </Text>
          <VerifyEmailCard email={verifyStep} onVerified={afterAuth} onClose={afterAuth} closeLabel="Verificar más tarde" />
        </ScrollView>
      </View>
    );
  }

  if (awaitingConfirmation) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.authBg }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }} showsVerticalScrollIndicator={false}>
          <Image source={require('@/../assets/icon.png')} style={{ width: 84, height: 84, borderRadius: 42 }} />
          <Text accessibilityRole="header" style={{ color: '#fff', fontSize: 22, fontWeight: '700', marginTop: 18, marginBottom: 10, textAlign: 'center' }}>
            Confirma tu correo
          </Text>
          <Text style={{ color: colors.authMuted, marginBottom: 28, textAlign: 'center', fontSize: 13, lineHeight: 19, maxWidth: 280 }}>
            {Platform.OS === 'web'
              ? `Te mandamos un link a ${awaitingConfirmation}. Ábrelo desde donde quieras para activar tu cuenta y deja esta pestaña abierta: apenas se confirma, entras solo.`
              : `Te mandamos un link a ${awaitingConfirmation}. Ábrelo para activar tu cuenta. Si la página se queda en blanco no pasa nada: tu cuenta ya quedó confirmada. Vuelve a Camina y toca "Ya confirmé, entrar".`}
          </Text>
          <Press
            accessibilityRole="button"
            accessibilityLabel="Ya confirmé, entrar"
            accessibilityState={{ busy: enteringNow }}
            onPress={async () => {
              setEnteringNow(true);
              await tryEnterAfterConfirmation(true);
              setEnteringNow(false);
            }}
            disabled={enteringNow}
            style={{ backgroundColor: colors.mint, borderRadius: 12, padding: 14, alignItems: 'center', width: '100%', maxWidth: 320, marginBottom: 12 }}
          >
            {enteringNow ? (
              <Spinner color={colors.mintDark} />
            ) : (
              <Text style={{ color: colors.mintDark, fontWeight: '700', fontSize: 15 }}>Ya confirmé, entrar</Text>
            )}
          </Press>
          <Press
            accessibilityRole="button"
            accessibilityLabel="Reenviar correo"
            accessibilityState={{ busy: resending }}
            onPress={resendConfirmation}
            disabled={resending}
            style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: 14, alignItems: 'center', width: '100%', maxWidth: 320, marginBottom: 12 }}
          >
            {resending ? (
              <Spinner color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>Reenviar correo</Text>
            )}
          </Press>
          <Press accessibilityRole="button" onPress={() => setAwaitingConfirmation(null)} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ color: colors.authMuted, fontSize: 12 }}>Volver</Text>
          </Press>
        </ScrollView>
      </View>
    );
  }

  const googleBusy = oauthLoading && oauthProvider === 'google';
  const appleBusy = oauthLoading && oauthProvider === 'apple';

  return (
    <LinearGradient colors={colors.headerGradient} style={{ flex: 1 }}>
      <KeyboardSafe style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}
        >
          <View style={{ width: 104, height: 104, borderRadius: 52, overflow: 'hidden' }}>
            <Image source={require('@/../assets/icon.png')} style={{ width: 104, height: 104 }} />
          </View>
          <Text
            accessibilityRole="header"
            style={{
              color: colors.mint,
              fontSize: 32,
              fontWeight: '900',
              letterSpacing: -1,
              marginTop: 16,
              textShadowColor: 'rgba(98,240,182,0.55)',
              textShadowOffset: { width: 0, height: 0 },
              textShadowRadius: 14,
            }}
          >
            CAMINA
          </Text>
          <Text style={{ color: colors.authMuted, marginTop: 6, marginBottom: 30, textAlign: 'center', fontSize: 13.5, lineHeight: 19, maxWidth: 280 }}>
            Camina, gana Puntos y canjéalos en tu ciudad.
          </Text>

          <View style={{ width: '100%', maxWidth: 320, gap: 10 }}>
            {googleOAuthConfigured && (
              <Press
                accessibilityRole="button"
                accessibilityLabel="Continuar con Google"
                accessibilityState={{ busy: googleBusy }}
                onPress={handleGoogle}
                disabled={oauthLoading}
                style={{ backgroundColor: '#fff', borderColor: colors.light.line, borderWidth: 1, borderRadius: 12, padding: 13, alignItems: 'center', opacity: oauthLoading ? 0.6 : 1 }}
              >
                {googleBusy ? (
                  <Spinner color="#1a1a1a" />
                ) : (
                  <Text style={{ color: '#1a1a1a', fontWeight: '500', fontSize: 14 }}>Continuar con Google</Text>
                )}
              </Press>
            )}

            {appleAvailable && (
              <Press
                accessibilityRole="button"
                accessibilityLabel="Continuar con Apple"
                accessibilityState={{ busy: appleBusy }}
                onPress={handleApple}
                disabled={oauthLoading}
                style={{ backgroundColor: colors.mintDark, borderRadius: 12, padding: 13, alignItems: 'center', opacity: oauthLoading ? 0.6 : 1 }}
              >
                {appleBusy ? (
                  <Spinner color={colors.mint} />
                ) : (
                  <Text style={{ color: colors.mint, fontWeight: '500', fontSize: 14 }}>Continuar con Apple</Text>
                )}
              </Press>
            )}

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: colors.authBgSoft }} />
              <Text style={{ color: colors.authMuted, fontSize: 12 }}>o</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: colors.authBgSoft }} />
            </View>

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Correo electrónico"
              placeholderTextColor="#6E6291"
              accessibilityLabel="Correo electrónico"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              style={{ backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 10, padding: 12, fontSize: 14, minHeight: 44 }}
            />
            <View style={{ justifyContent: 'center' }}>
              <TextInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                placeholder="Contraseña"
                placeholderTextColor="#6E6291"
                accessibilityLabel="Contraseña"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete={authKind === 'login' ? 'current-password' : 'new-password'}
                textContentType={authKind === 'login' ? 'password' : 'newPassword'}
                secureTextEntry={!showPassword}
                returnKeyType="go"
                onSubmitEditing={() => {
                  if (!loading) handleSubmit();
                }}
                style={{ backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 10, padding: 12, paddingRight: 48, fontSize: 14, minHeight: 44 }}
              />
              <Press
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={8}
                style={{ position: 'absolute', right: 6, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
              >
                {showPassword ? <EyeSlash size={20} color="#6E6291" /> : <Eye size={20} color="#6E6291" />}
              </Press>
            </View>

            <Press
              accessibilityRole="button"
              accessibilityLabel={authKind === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
              accessibilityState={{ busy: loading }}
              onPress={handleSubmit}
              disabled={loading}
              style={{ backgroundColor: colors.mint, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 4 }}
            >
              {loading ? (
                <Spinner color={colors.mintDark} />
              ) : (
                <Text style={{ color: colors.mintDark, fontWeight: '600', fontSize: 15 }}>
                  {authKind === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
                </Text>
              )}
            </Press>

            {authKind === 'login' && (
              <Press accessibilityRole="button" onPress={handleForgotPassword} disabled={recovering} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ color: colors.authMuted, fontSize: 12, textAlign: 'center' }}>
                  {recovering ? 'Mandando…' : recoverySent ? 'Te mandamos un link — revisa tu correo' : '¿Olvidaste tu contraseña?'}
                </Text>
              </Press>
            )}

            <Press accessibilityRole="link" onPress={() => router.push('/legal')} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ color: colors.authMuted, fontSize: 12, textAlign: 'center', lineHeight: 16 }}>
                Al continuar aceptas los <Text style={{ textDecorationLine: 'underline' }}>Términos y la Política de privacidad</Text> de Camina.
              </Text>
            </Press>

            <Press accessibilityRole="button" onPress={() => setAuthKind(authKind === 'login' ? 'signup' : 'login')} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ color: colors.authMuted, fontSize: 12, textAlign: 'center' }}>
                {authKind === 'login' ? '¿Eres nuevo? Crear cuenta' : '¿Ya tienes cuenta? Iniciar sesión'}
              </Text>
            </Press>
          </View>
        </ScrollView>
      </KeyboardSafe>
    </LinearGradient>
  );
}
