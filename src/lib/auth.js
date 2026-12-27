
import { supabase } from './supabase.js'

const STUDENT_DOMAIN = '@vitapstudent.ac.in'

// Student registration — sends OTP to email
export async function signUpStudent({
  fullName,
  username,
  email,
  password,
}) {
  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail.endsWith(STUDENT_DOMAIN)) {
    return {
      error: 'Only VIT-AP student email addresses are allowed.',
    }
  }

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: {
        full_name: fullName.trim(),
        username: username.trim(),
      },
    },
  })

  if (error) {
    return { error: error.message }
  }

  return { data, error: null }
}

// Verify student email using OTP
export async function verifyStudentOtp({ email, token }) {
  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail.endsWith(STUDENT_DOMAIN)) {
    return {
      error: 'Only VIT-AP student email addresses are allowed.',
    }
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email: normalizedEmail,
    token: token.trim(),
    type: 'signup',
  })

  if (error) {
    return { error: error.message }
  }

  return { data, error: null }
}

// Resend OTP to student email
export async function resendStudentOtp({ email }) {
  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail.endsWith(STUDENT_DOMAIN)) {
    return {
      error: 'Only VIT-AP student email addresses are allowed.',
    }
  }

  const { data, error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizedEmail,
  })

  if (error) {
    return { error: error.message }
  }

  return { data, error: null }
}

// Student login
export async function loginStudent({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail.endsWith(STUDENT_DOMAIN)) {
    return {
      error: 'Only VIT-AP student email addresses are allowed.',
    }
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  })

  if (error) {
    return { error: error.message }
  }

  return { data, error: null }
}

// Request password reset email
export async function requestPasswordReset({ email }) {
  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail.endsWith(STUDENT_DOMAIN)) {
    return {
      error: 'Only VIT-AP student email addresses are allowed.',
    }
  }

  const { data, error } = await supabase.auth.resetPasswordForEmail(
    normalizedEmail,
    {
      redirectTo: window.location.origin,
    }
  )

  if (error) {
    return { error: error.message }
  }

  return { data, error: null }
}

// Student logout
export async function logoutStudent() {
  const { error } = await supabase.auth.signOut()

  if (error) {
    return { error: error.message }
  }

  return { error: null }
}
