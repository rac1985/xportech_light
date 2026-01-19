import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import emailjs from '@emailjs/browser';
import type { Database } from '../types/supabase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing environment variables: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be defined');
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, email, senha, first_access')
    .eq('email', email)
    .single();

  if (error) throw error;
  if (!data) throw new Error('User not found');

  const isValid = await bcrypt.compare(password, data.senha);
  if (!isValid) throw new Error('Invalid password');

  return { user: data };
};

export const signUp = async (
  name: string,
  email: string,
  password: string,
  companyId: string,
  adminEmail: string,
  adminPassword: string
) => {
  try {
    // Verify admin credentials
    if (adminEmail !== 'xportech' || adminPassword !== 'abcd1234') {
      throw new Error('Credenciais de administrador inválidas');
    }

    // Check if email already exists
    const { data: existingUser, error: checkError } = await supabase
      .from('usuarios')
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      throw new Error('Email já cadastrado');
    }

    if (checkError && checkError.code !== 'PGRST116') {
      throw checkError;
    }

    // Verify company exists
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select('id')
      .eq('id', companyId)
      .single();

    if (companyError || !company) {
      throw new Error('Empresa não encontrada');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data, error } = await supabase
      .from('usuarios')
      .insert([
        {
          name,
          email,
          senha: hashedPassword,
          companiesid: companyId,
          first_access: true
        }
      ])
      .select()
      .single();

    if (error) {
      console.error('Registration error:', error);
      if (error.code === '23505') {
        throw new Error('Email já cadastrado');
      }
      throw new Error('Erro ao criar usuário');
    }

    if (!data) {
      throw new Error('Erro ao criar usuário');
    }

    return { user: data };
  } catch (error) {
    console.error('SignUp error:', error);
    throw error;
  }
};

export const updatePassword = async (userId: string, newPassword: string): Promise<void> => {
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  const { error: updateError } = await supabase
    .from('usuarios')
    .update({
      senha: hashedPassword,
      first_access: false
    })
    .eq('id', userId);

  if (updateError) {
    console.error('Update error:', updateError);
    throw new Error('Failed to update password');
  }
};

export const uploadLogo = async (file: File): Promise<string> => {
  try {
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      throw new Error('Tipo de arquivo não permitido. Use JPG, PNG ou GIF.');
    }

    // Validate file size (250KB limit)
    const maxSize = 250 * 1024; // 250KB in bytes
    if (file.size > maxSize) {
      throw new Error('Tamanho máximo permitido é 250KB');
    }

    // Generate a unique file name
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

    // Upload the file
    const { error: uploadError, data } = await supabase.storage
      .from('images')
      .upload(fileName, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      throw new Error('Erro ao fazer upload do logo');
    }

    // Get the public URL
    const { data: { publicUrl }, error: urlError } = supabase.storage
      .from('images')
      .getPublicUrl(fileName);

    if (urlError) {
      console.error('URL error:', urlError);
      throw new Error('Erro ao obter URL do logo');
    }

    return publicUrl;
  } catch (error) {
    console.error('Logo upload error:', error);
    throw error instanceof Error ? error : new Error('Erro ao fazer upload do logo');
  }
};

export const sendPasswordResetEmail = async (email: string): Promise<void> => {
  try {
    // First, check if the user exists
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select('id')
      .eq('email', email)
      .single();

    if (userError || !userData) {
      throw new Error('Email não encontrado');
    }

    // Generate a secure random token
    const resetToken = crypto.randomUUID();
    const resetLink = `${window.location.origin}/reset-password?token=${resetToken}&email=${email}`;

    // Store the reset token
    const { error: tokenError } = await supabase
      .from('password_reset_tokens')
      .insert([
        {
          user_id: userData.id,
          token: resetToken,
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
        }
      ]);

    if (tokenError) {
      console.error('Token creation error:', tokenError);
      throw new Error('Erro ao processar sua solicitação. Por favor, tente novamente.');
    }

    // Send email using EmailJS
    const response = await emailjs.send(
      'service_vb7mqam', // Your EmailJS service ID
      'template_kqsgxal', // Your EmailJS template ID
      {
        to_email: email,
        reset_link: resetLink
      },
      'rIeQ5OxmyhyKc8ihv' // Your EmailJS public key
    );

    if (response.status !== 200) {
      throw new Error('Erro ao enviar email. Por favor, tente novamente.');
    }
  } catch (error) {
    console.error('Password reset error:', error);
    throw error;
  }
};