import { supabase } from './supabase'

export async function testSupabase() {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')

  if (error) {
    console.error('Supabase connection error:', error.message)
  } else {
    console.log('Supabase connected successfully!', data)
  }
}