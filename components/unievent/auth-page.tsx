'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Eye, EyeOff, GraduationCap, Languages, LockKeyhole, Mail, UserRound } from 'lucide-react'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { clearFirebaseSession, establishFirebaseSession, firebaseAuth } from '@/lib/auth/client'

type AuthMode = 'sign-in' | 'sign-up' | 'reset-password'

const labels = {
  ar: {
    brand: 'UniEvent',
    eyebrow: 'مجتمعك الجامعي، في مكان واحد',
    signIn: 'مرحباً بعودتك',
    signUp: 'انضمي إلى مجتمع الجامعة',
    reset: 'استعادة كلمة المرور',
    signInHint: 'سجّلي الدخول لمتابعة فعالياتك وتذاكرك.',
    signUpHint: 'أنشئي حساباً طالبياً واحجزي مقعدك في الفعاليات.',
    resetHint: 'أدخلي بريدك وسنرسل إليك رابطاً لإعادة تعيين كلمة المرور.',
    name: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    confirmPassword: 'تأكيد كلمة المرور',
    namePlaceholder: 'اسمك كما تحبين أن يظهر',
    emailPlaceholder: 'name@university.edu',
    passwordPlaceholder: '٨ أحرف على الأقل',
    confirmPasswordPlaceholder: 'أعيدي إدخال كلمة المرور',
    submitIn: 'تسجيل الدخول',
    submitUp: 'إنشاء حساب طالبة',
    submitReset: 'إرسال رابط الاستعادة',
    pendingIn: 'جارٍ تسجيل الدخول…',
    pendingUp: 'جارٍ إنشاء الحساب…',
    pendingReset: 'جارٍ إرسال الرابط…',
    switchIn: 'لديك حساب بالفعل؟',
    switchUp: 'جديدة على UniEvent؟',
    linkIn: 'تسجيل الدخول',
    linkUp: 'إنشاء حساب',
    forgot: 'نسيتِ كلمة المرور؟',
    google: 'المتابعة باستخدام Google',
    backToSignIn: 'العودة إلى تسجيل الدخول',
    back: 'العودة إلى استكشاف الفعاليات',
    genericError: 'تعذر إكمال الطلب. تحققي من بياناتك وحاولي مرة أخرى.',
    signInError: 'تعذر تسجيل الدخول بهذه البيانات. تحققي منها وحاولي مرة أخرى.',
    setupError: 'تعذر إعداد حسابك كطالبة. حاولي مرة أخرى لاحقاً.',
    resetSent: 'إذا كان البريد مسجلاً، فسيصلك رابط لإعادة تعيين كلمة المرور.',
    mismatch: 'كلمتا المرور غير متطابقتين.',
    minPassword: 'يجب أن تتكون كلمة المرور من ٨ أحرف على الأقل.',
    role: 'حساب طالبة',
    secure: 'دخول آمن عبر Firebase',
    googleError: 'تعذر تسجيل الدخول باستخدام Google. حاولي مرة أخرى.',
    showPassword: 'إظهار كلمة المرور',
    hidePassword: 'إخفاء كلمة المرور',
  },
  en: {
    brand: 'UniEvent',
    eyebrow: 'Your campus community, all in one place',
    signIn: 'Welcome back',
    signUp: 'Join your campus community',
    reset: 'Reset your password',
    signInHint: 'Sign in to manage your events and tickets.',
    signUpHint: 'Create a student account and reserve your next seat.',
    resetHint: 'Enter your email and we will send a password reset link.',
    name: 'Full name',
    email: 'Email address',
    password: 'Password',
    confirmPassword: 'Confirm password',
    namePlaceholder: 'How should we address you?',
    emailPlaceholder: 'name@university.edu',
    passwordPlaceholder: 'At least 8 characters',
    confirmPasswordPlaceholder: 'Enter your password again',
    submitIn: 'Sign in',
    submitUp: 'Create student account',
    submitReset: 'Send reset link',
    pendingIn: 'Signing in…',
    pendingUp: 'Creating account…',
    pendingReset: 'Sending link…',
    switchIn: 'Already have an account?',
    switchUp: 'New to UniEvent?',
    linkIn: 'Sign in',
    linkUp: 'Create account',
    forgot: 'Forgot password?',
    google: 'Continue with Google',
    backToSignIn: 'Back to sign in',
    back: 'Back to event discovery',
    genericError: 'We could not complete that request. Check your details and try again.',
    signInError: 'We could not sign in with those details. Check them and try again.',
    setupError: 'We could not set up your student profile. Try again later.',
    resetSent: 'If that email is registered, a password reset link will arrive shortly.',
    mismatch: 'Passwords do not match.',
    minPassword: 'Password must be at least 8 characters.',
    role: 'Student account',
    secure: 'Secure sign-in powered by Firebase',
    googleError: 'Google sign-in failed. Please try again.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },
} as const

export function AuthPage({ mode }: { mode: AuthMode }) {
  const router = useRouter()
  const [locale, setLocale] = useState<'ar' | 'en'>('ar')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const ar = locale === 'ar'
  const t = labels[locale]
  const isSignUp = mode === 'sign-up'
  const isReset = mode === 'reset-password'

  function firebaseErrorText(error: unknown) {
    const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''
    if (mode === 'sign-in' && ['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password'].includes(code)) return t.signInError
    if (mode === 'sign-in' && code === 'auth/popup-closed-by-user') return t.googleError
    return t.genericError
  }

  async function finishSignIn(user: Awaited<ReturnType<typeof signInWithEmailAndPassword>>['user']) {
    await establishFirebaseSession(user)
    const profileResponse = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provisionStudent: true }),
    })

    if (!profileResponse.ok) {
      await clearFirebaseSession().catch(() => undefined)
      throw new Error('Student profile provisioning failed.')
    }

    router.replace('/')
    router.refresh()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setMessage(null)

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim().toLowerCase()
    const password = String(formData.get('password') ?? '')
    const confirmPassword = String(formData.get('confirmPassword') ?? '')

    if (isSignUp && password.length < 8) {
      setMessage({ kind: 'error', text: t.minPassword })
      setPending(false)
      return
    }
    if (isSignUp && password !== confirmPassword) {
      setMessage({ kind: 'error', text: t.mismatch })
      setPending(false)
      return
    }

    try {
      if (isReset) {
        firebaseAuth.languageCode = ar ? 'ar' : 'en'
        await sendPasswordResetEmail(firebaseAuth, email)
        setMessage({ kind: 'success', text: t.resetSent })
        return
      }

      if (isSignUp) {
        const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password)
        await updateProfile(credential.user, { displayName: name })
        await finishSignIn(credential.user)
      } else {
        const credential = await signInWithEmailAndPassword(firebaseAuth, email, password)
        await finishSignIn(credential.user)
      }
    } catch (error) {
      setMessage({ kind: 'error', text: isSignUp ? t.genericError : firebaseErrorText(error) })
    } finally {
      setPending(false)
    }
  }

  async function handleGoogleSignIn() {
    if (pending) return
    setPending(true)
    setMessage(null)
    try {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const credential = await signInWithPopup(firebaseAuth, provider)
      await finishSignIn(credential.user)
    } catch {
      setMessage({ kind: 'error', text: t.googleError })
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-page" dir={ar ? 'rtl' : 'ltr'}>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-topline">
          <Link className="auth-brand" href="/" aria-label={t.brand}>
            <span className="auth-brand-mark"><GraduationCap /></span>
            <span>{t.brand}</span>
          </Link>
          <button className="auth-language" type="button" onClick={() => setLocale(ar ? 'en' : 'ar')} aria-label={ar ? 'Switch to English' : 'التبديل إلى العربية'}>
            <Languages />{ar ? 'EN' : 'عربي'}
          </button>
        </div>

        <div className="auth-heading">
          <span className="auth-kicker"><CalendarDays />{t.eyebrow}</span>
          <h1 id="auth-title">{isReset ? t.reset : isSignUp ? t.signUp : t.signIn}</h1>
          <p>{isReset ? t.resetHint : isSignUp ? t.signUpHint : t.signInHint}</p>
          {!isReset && <span className="auth-role"><UserRound />{t.role}</span>}
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignUp && (
            <label className="auth-field">
              <span>{t.name}</span>
              <span className="auth-input-wrap"><UserRound /><input name="name" type="text" autoComplete="name" maxLength={100} placeholder={t.namePlaceholder} required /></span>
            </label>
          )}
          <label className="auth-field">
            <span>{t.email}</span>
            <span className="auth-input-wrap"><Mail /><input name="email" type="email" autoComplete="email" maxLength={254} placeholder={t.emailPlaceholder} required /></span>
          </label>
          {!isReset && <label className="auth-field">
            <span>{t.password}</span>
            <span className="auth-input-wrap"><LockKeyhole /><input name="password" type={showPassword ? 'text' : 'password'} autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={8} maxLength={128} placeholder={t.passwordPlaceholder} required /><button className="auth-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? t.hidePassword : t.showPassword}>{showPassword ? <EyeOff /> : <Eye />}</button></span>
          </label>}
          {isSignUp && <label className="auth-field">
            <span>{t.confirmPassword}</span>
            <span className="auth-input-wrap"><LockKeyhole /><input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder={t.confirmPasswordPlaceholder} required /></span>
          </label>}

          {!isSignUp && !isReset && <div className="auth-utility-link"><Link href="/auth/forgot-password">{t.forgot}</Link></div>}
          {message && <p className={`auth-message auth-message-${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>{message.text}</p>}

          <button className="auth-submit" type="submit" disabled={pending}>
            {pending ? (isReset ? t.pendingReset : isSignUp ? t.pendingUp : t.pendingIn) : (isReset ? t.submitReset : isSignUp ? t.submitUp : t.submitIn)}
            {ar ? <ArrowLeft /> : <ArrowRight />}
          </button>
        </form>

        {!isReset && <>
          <div className="auth-divider"><span>{ar ? 'أو' : 'or'}</span></div>
          <button className="auth-google" type="button" onClick={handleGoogleSignIn} disabled={pending}>
            <span aria-hidden="true" className="auth-google-mark">G</span>{t.google}
          </button>
          <p className="auth-switch">
            {isSignUp ? t.switchIn : t.switchUp}{' '}
            <Link href={isSignUp ? '/auth/sign-in' : '/auth/sign-up'}>{isSignUp ? t.linkIn : t.linkUp}</Link>
          </p>
        </>}
        {isReset && <p className="auth-switch"><Link href="/auth/sign-in">{t.backToSignIn}</Link></p>}
        <Link className="auth-back" href="/">{ar ? <ArrowRight /> : <ArrowLeft />}{t.back}</Link>
        <p className="auth-security"><LockKeyhole />{t.secure}</p>
      </section>
    </main>
  )
}
