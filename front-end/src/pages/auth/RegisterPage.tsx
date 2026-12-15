import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { errorMessage } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { ErrorState } from '@/components/ui/feedback'
import { AuthLayout } from './AuthLayout'

const schema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.'),
  email: z.string().trim().email('Digite um e-mail válido.'),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.'),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'As senhas não coincidem.' })
type Form = z.infer<typeof schema>

export function RegisterPage() {
  const { register: signUp } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = async ({ name, email, password }: Form) => {
    setServerError(null)
    try {
      await signUp({ name, email, password })
      navigate('/', { replace: true })
    } catch (e) {
      setServerError(errorMessage(e, 'Não foi possível criar a conta.'))
    }
  }

  const f = (k: keyof Form) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${k}-error` : undefined, ...register(k) })

  return (
    <AuthLayout>
      <h1 className="text-[30px] font-semibold leading-tight">Criar conta</h1>
      <p className="mt-1 text-muted">Leva menos de um minuto.</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 flex flex-col gap-4">
        {serverError && <ErrorState message={serverError} />}
        <Field label="Nome" htmlFor="name" error={errors.name?.message}><Input id="name" autoComplete="name" autoFocus {...f('name')} /></Field>
        <Field label="E-mail" htmlFor="email" error={errors.email?.message}><Input id="email" type="email" autoComplete="email" {...f('email')} /></Field>
        <Field label="Senha" htmlFor="password" error={errors.password?.message}><Input id="password" type="password" autoComplete="new-password" {...f('password')} /></Field>
        <Field label="Confirmar senha" htmlFor="confirm" error={errors.confirm?.message}><Input id="confirm" type="password" autoComplete="new-password" {...f('confirm')} /></Field>
        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-2">
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Já tem conta? <Link to="/login" className="font-medium text-plum-700 hover:underline">Entrar</Link>
      </p>
    </AuthLayout>
  )
}
