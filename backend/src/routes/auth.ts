import { Router, Request, Response } from 'express';
import { supabase, supabaseAdmin } from '../config/supabase.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Sign up a new user
router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, role = 'attendee' } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      res.status(400).json({ error: authError.message });
      return;
    }

    // Create user profile
    if (authData.user) {
      await supabaseAdmin.from('users').insert({
        id: authData.user.id,
        email: authData.user.email,
        role: role,
        profile_data: { name: name || '' },
      });
    }

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: authData.user?.id,
        email: authData.user?.email,
      },
      session: authData.session,
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Sign in user
router.post('/signin', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      res.status(401).json({ error: error.message });
      return;
    }

    // Get user profile
    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .single();

    res.json({
      message: 'Signed in successfully',
      user: {
        ...data.user,
        role: profile?.role || 'attendee',
        profile_data: profile?.profile_data,
      },
      session: data.session,
    });
  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({ error: 'Failed to sign in' });
  }
});

// Sign out user
router.post('/signout', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ message: 'Signed out successfully' });
  } catch (error) {
    console.error('Signout error:', error);
    res.status(500).json({ error: 'Failed to sign out' });
  }
});

// Get current user profile
router.get('/me', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', req.user!.id)
      .single();

    if (error) {
      res.status(404).json({ error: 'User profile not found' });
      return;
    }

    res.json({ user: profile });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// Update user profile
router.patch('/me', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, phone, bio, avatar_url } = req.body;

    // First get existing profile data
    const { data: existing } = await supabaseAdmin
      .from('users')
      .select('profile_data')
      .eq('id', req.user!.id)
      .single();

    // Merge with existing data
    const updatedProfileData = {
      ...existing?.profile_data,
      ...(name !== undefined && { name }),
      ...(phone !== undefined && { phone }),
      ...(bio !== undefined && { bio }),
      ...(avatar_url !== undefined && { avatar_url }),
    };

    const { data: profile, error } = await supabaseAdmin
      .from('users')
      .update({
        profile_data: updatedProfileData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.user!.id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ user: profile });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Update user role (admin only)
router.patch('/users/:id/role', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Only admins can change user roles' });
      return;
    }

    const { id } = req.params;
    const { role } = req.body;

    if (!['admin', 'organizer', 'attendee'].includes(role)) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ role })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ user: data });
  } catch (error) {
    console.error('Update role error:', error);
    res.status(500).json({ error: 'Failed to update role' });
  }
});

// Request organizer role
router.post('/request-organizer', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    // For simplicity, auto-approve organizer requests
    // In production, you'd want an approval workflow
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ role: 'organizer' })
      .eq('id', req.user!.id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ 
      message: 'Organizer role granted',
      user: data 
    });
  } catch (error) {
    console.error('Request organizer error:', error);
    res.status(500).json({ error: 'Failed to request organizer role' });
  }
});

export default router;
