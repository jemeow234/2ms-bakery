'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useAuth } from '@/context/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { ArrowLeft, Eye, EyeOff, Loader2, MailCheck } from 'lucide-react'
import { toast } from 'sonner'
import { cn, MIN_PASSWORD_LENGTH } from '@/lib/utils'
import { adminHomeFor, isStaffRole } from '@/lib/roles'
import { LogoMark } from '@/components/logo-mark'
import { Captcha, TURNSTILE_SITE_KEY, type CaptchaHandle } from '@/components/captcha'

type AuthMode = 'login' | 'register'

export default function LoginPage() {
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  
  // Login form state
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  
  // Register form state
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: ''
  })
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false)
  // One widget per form; switching modes unmounts it, which clears the token.
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const captchaRef = useRef<CaptchaHandle>(null)

  const switchMode = (mode: AuthMode) => {
    setCaptchaToken(null)
    setAuthMode(mode)
  }

  // ?mode=register opens the sign-up form, e.g. from the cart's
  // "Create an account" prompt. Read after mount: the page is prerendered.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('mode') === 'register') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAuthMode('register')
    }
  }, [])

  const captchaPending = () => {
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      toast.error('Please complete the verification check')
      return true
    }
    return false
  }

  const { login, register, logout, pendingVerificationEmail, verifyLoginCode, resendLoginCode } = useAuth()
  const router = useRouter()

  // Sign-in code step: shown whenever this browser has a session whose
  // emailed code hasn't been entered yet.
  const awaitingCode = pendingVerificationEmail !== null
  const [loginCode, setLoginCode] = useState('')
  const [resendIn, setResendIn] = useState(0)

  useEffect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => setResendIn(s => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendIn])

  const startCodeStep = (sendError?: string) => {
    setLoginCode('')
    setResendIn(60)
    if (sendError) toast.error(sendError)
    else toast.success('We emailed you a 6-digit sign-in code.')
  }

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    const result = await verifyLoginCode(loginCode)
    setIsLoading(false)

    if (result.success) {
      toast.success('Welcome back!')
      router.push(isStaffRole(result.role) ? adminHomeFor(result.role) : nextPath() ?? '/')
    } else {
      toast.error(result.error || 'Verification failed')
    }
  }

  const handleResendCode = async () => {
    const result = await resendLoginCode()
    if (result.success) {
      setResendIn(60)
      toast.success('A new code is on its way.')
    } else {
      toast.error(result.error || "Couldn't send a new code")
    }
  }

  const handleUseDifferentAccount = async () => {
    await logout()
    setLoginCode('')
    setLoginPassword('')
  }

  // Pages that need an account (e.g. checkout) send people here with
  // ?next=/path so they land back where they were. Only same-site paths.
  const nextPath = () => {
    const next = new URLSearchParams(window.location.search).get('next')
    return next && next.startsWith('/') && !next.startsWith('//') ? next : null
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (captchaPending()) return
    setIsLoading(true)

    const result = await login(loginEmail, loginPassword, captchaToken ?? undefined)
    captchaRef.current?.reset()

    if (result.success) {
      startCodeStep(result.error)
    } else {
      toast.error(result.error || 'Login failed')
    }

    setIsLoading(false)
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (registerData.password !== registerData.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    if (registerData.password.length < MIN_PASSWORD_LENGTH) {
      toast.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
      return
    }

    if (!acceptedPrivacy) {
      toast.error('Please agree to the Terms of Service and Privacy Policy to create an account')
      return
    }

    if (captchaPending()) return

    setIsLoading(true)

    const result = await register({
      name: registerData.name,
      email: registerData.email,
      phone: registerData.phone,
      address: registerData.address,
      password: registerData.password,
      captchaToken: captchaToken ?? undefined
    })
    captchaRef.current?.reset()

    if (result.success) {
      if (result.needsEmailConfirmation) {
        toast.success('Account created! Check your email to confirm it (Check Spam folder) before signing in.')
        switchMode('login')
      } else {
        startCodeStep(result.error)
      }
    } else {
      toast.error(result.error || 'Registration failed')
    }

    setIsLoading(false)
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Side - Form */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-md py-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <div className="mb-8">
            <Link href="/" className="flex items-center gap-2 mb-6">
              <LogoMark className="w-14 h-14" priority />
              <span className="text-2xl font-bold tracking-tight text-foreground">2M&apos;s Bakery</span>
            </Link>
            <h1 className="font-serif text-3xl font-bold text-foreground mb-2">
              {awaitingCode ? 'Check Your Email' : authMode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-muted-foreground">
              {awaitingCode
                ? 'Enter the sign-in code we sent to finish signing in'
                : authMode === 'login'
                  ? 'Sign in to your account to continue'
                  : 'Join our bakery family today'}
            </p>
          </div>

          {awaitingCode ? (
            <form onSubmit={handleVerifyCode} className="space-y-5">
              <div className="rounded-lg border border-border bg-secondary p-4 flex items-start gap-3">
                <MailCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  We sent a 6-digit code to{' '}
                  <span className="font-medium text-foreground break-all">
                    {pendingVerificationEmail || 'your email'}
                  </span>
                  . It expires in 10 minutes (check your Spam folder too).
                </p>
              </div>

              <div>
                <Label htmlFor="login-code" className="text-foreground">
                  Sign-in Code
                </Label>
                <Input
                  id="login-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  value={loginCode}
                  onChange={e => setLoginCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  required
                  autoFocus
                  className="mt-2 bg-secondary border-border text-center text-2xl tracking-[0.5em] font-semibold"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading || loginCode.length !== 6}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Verify & Sign In'
                )}
              </Button>

              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendIn > 0}
                  className="text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
                >
                  {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                </button>
                <button
                  type="button"
                  onClick={handleUseDifferentAccount}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Use a different account
                </button>
              </div>
            </form>
          ) : (
          <>
          {/* Auth Mode Toggle */}
          <div className="flex rounded-lg bg-secondary p-1 mb-6">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={cn(
                'flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all',
                authMode === 'login'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={cn(
                'flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all',
                authMode === 'register'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Register
            </button>
          </div>

          {authMode === 'login' ? (
            <>
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <Label htmlFor="login-email" className="text-foreground">
                    Email Address
                  </Label>
                  <Input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="mt-2 bg-secondary border-border"
                  />
                </div>

                <div>
                  <Label htmlFor="login-password" className="text-foreground">
                    Password
                  </Label>
                  <div className="relative mt-2">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      className="bg-secondary border-border pr-10"
                    />
                    <button aria-label={showPassword ? 'Hide password' : 'Show password'}
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end -mt-2">
                  <Link
                    href="/forgot-password"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <Captcha ref={captchaRef} onToken={setCaptchaToken} />

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>

            </>
          ) : (
            /* Registration Form */
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <Label htmlFor="register-name" className="text-foreground">
                  Full Name
                </Label>
                <Input
                  id="register-name"
                  type="text"
                  value={registerData.name}
                  onChange={e => setRegisterData(s => ({ ...s, name: e.target.value }))}
                  placeholder="John Doe"
                  required
                  className="mt-2 bg-secondary border-border"
                />
              </div>

              <div>
                <Label htmlFor="register-email" className="text-foreground">
                  Email Address
                </Label>
                <Input
                  id="register-email"
                  type="email"
                  value={registerData.email}
                  onChange={e => setRegisterData(s => ({ ...s, email: e.target.value }))}
                  placeholder="you@example.com"
                  required
                  className="mt-2 bg-secondary border-border"
                />
              </div>

              <div>
                <Label htmlFor="register-phone" className="text-foreground">
                  Contact Number
                </Label>
                <Input
                  id="register-phone"
                  type="tel"
                  value={registerData.phone}
                  onChange={e => setRegisterData(s => ({ ...s, phone: e.target.value }))}
                  placeholder="(555) 123-4567"
                  required
                  className="mt-2 bg-secondary border-border"
                />
              </div>

              <div>
                <Label htmlFor="register-address" className="text-foreground">
                  Delivery Address
                </Label>
                <Input
                  id="register-address"
                  type="text"
                  value={registerData.address}
                  onChange={e => setRegisterData(s => ({ ...s, address: e.target.value }))}
                  placeholder="123 Main St, City, State 12345"
                  required
                  className="mt-2 bg-secondary border-border"
                />
              </div>

              <div>
                <Label htmlFor="register-password" className="text-foreground">
                  Password
                </Label>
                <div className="relative mt-2">
                  <Input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    value={registerData.password}
                    onChange={e => setRegisterData(s => ({ ...s, password: e.target.value }))}
                    placeholder={`Create a password (min ${MIN_PASSWORD_LENGTH} characters)`}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    className="bg-secondary border-border pr-10"
                  />
                  <button aria-label={showPassword ? 'Hide password' : 'Show password'}
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="register-confirm-password" className="text-foreground">
                  Confirm Password
                </Label>
                <Input
                  id="register-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={registerData.confirmPassword}
                  onChange={e => setRegisterData(s => ({ ...s, confirmPassword: e.target.value }))}
                  placeholder="Confirm your password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  className="mt-2 bg-secondary border-border"
                />
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id="register-privacy"
                  checked={acceptedPrivacy}
                  onCheckedChange={checked => setAcceptedPrivacy(checked === true)}
                  className="mt-0.5"
                />
                <Label htmlFor="register-privacy" className="text-sm font-normal text-muted-foreground leading-snug">
                  <span>
                    I have read and agree to the{' '}
                    <Link
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Terms of Service
                    </Link>
                    {' '}and{' '}
                    <Link
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    , and consent to 2M&apos;s Bakery processing my personal information as described in the Privacy Policy.
                  </span>
                </Label>
              </div>

              <Captcha ref={captchaRef} onToken={setCaptchaToken} />

              <Button
                type="submit"
                disabled={isLoading || !acceptedPrivacy}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium mt-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>
          )}
          </>
          )}
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden">
        <Image
          src="/images/focaccia.jpg"
          alt="Olive focaccia fresh from the oven"
          fill
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 to-primary/70" />
        <div className="relative z-10 flex items-center justify-center w-full p-12">
          <div className="text-center text-primary-foreground">
            <LogoMark className="w-32 h-32 mx-auto mb-6 ring-4 ring-primary-foreground/30 shadow-xl" />
            <h2 className="font-serif text-4xl font-bold mb-4">2M&apos;s Bakery</h2>
            <p className="text-primary-foreground/80 max-w-sm mx-auto text-pretty">
              {authMode === 'login' 
                ? 'Artisan breads and pastries made with love, fresh from our ovens to your table.'
                : 'Join our family and enjoy freshly baked goods, exclusive offers, and easy ordering.'}
            </p>
            
            {authMode === 'register' && (
              <div className="mt-8 grid grid-cols-2 gap-4 text-left max-w-xs mx-auto">
                <div className="bg-primary-foreground/10 p-3 rounded-lg">
                  <p className="font-semibold text-sm">Easy Ordering</p>
                  <p className="text-xs text-primary-foreground/70">Quick checkout process</p>
                </div>
                <div className="bg-primary-foreground/10 p-3 rounded-lg">
                  <p className="font-semibold text-sm">Fresh Daily</p>
                  <p className="text-xs text-primary-foreground/70">Baked every morning</p>
                </div>
                <div className="bg-primary-foreground/10 p-3 rounded-lg">
                  <p className="font-semibold text-sm">Order History</p>
                  <p className="text-xs text-primary-foreground/70">Track all orders</p>
                </div>
                <div className="bg-primary-foreground/10 p-3 rounded-lg">
                  <p className="font-semibold text-sm">Saved Address</p>
                  <p className="text-xs text-primary-foreground/70">Faster delivery</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
