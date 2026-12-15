import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { errorMessage, USE_MOCK } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { ErrorState } from '@/components/ui/feedback'
import { AuthLayout } from './AuthLayout'

const schema = z.object({
  email: z.string().trim().min(1, 'Informe seu e-mail.').email('Digite um e-mail válido.'),
  password: z.string().min(1, 'Informe sua senha.'),
})
type Form = z.infer<typeof schema>

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: USE_MOCK ? { email: 'ana@fincore.dev', password: 'fincore123' } : undefined,
  })

  const onSubmit = async (data: Form) => {
    setServerError(null)
    try {
      await login(data)
      navigate(from, { replace: true })
    } catch (e) {
      setServerError(errorMessage(e, 'Não foi possível entrar. Tente novamente.'))
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-[30px] font-semibold leading-tight">Entrar</h1>
      <p className="mt-1 text-muted">Acesse sua conta para ver suas finanças.</p>

      {USE_MOCK && (
        <p className="mt-5 rounded-md bg-gold-soft px-3 py-2 text-sm text-ink">
          Modo demonstração: os dados são simulados. Senha: <strong>fincore123</strong>
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 flex flex-col gap-4">
        {serverError && <ErrorState message={serverError} />}
        <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" autoFocus placeholder="voce@exemplo.com"
            aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
        </Field>
        <Field label="Senha" htmlFor="password" error={errors.password?.message}>
          <div className="relative">
            <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="pr-11"
              aria-invalid={!!errors.password} aria-describedby={errors.password ? 'password-error' : undefined} {...register('password')} />
            <button type="button" onClick={() => setShowPassword((s) => !s)}
              className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted hover:text-ink"
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-2">
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Ainda não tem conta? <Link to="/cadastro" className="font-medium text-plum-700 hover:underline">Criar conta</Link>
      </p>
    </AuthLayout>
  )
}
