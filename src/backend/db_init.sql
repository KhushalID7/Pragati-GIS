-- Table for managing user and company profiles

CREATE TYPE user_role AS ENUM ('user', 'company');

CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supabase_auth_id UUID UNIQUE NOT NULL, -- To link with Supabase auth.users
    email VARCHAR(255) UNIQUE NOT NULL,
    role user_role DEFAULT 'user',
    full_name VARCHAR(255),
    company_name VARCHAR(255), -- For company roles
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for quick lookups by auth id
CREATE INDEX IF NOT EXISTS idx_users_supabase_auth_id ON public.users(supabase_auth_id);
