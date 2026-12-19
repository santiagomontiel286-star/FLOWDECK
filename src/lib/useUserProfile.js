import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

export function useUserProfile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const me = await base44.auth.me();
      setUser(me);
      const profiles = await base44.entities.UserProfile.filter({ user_email: me.email });
      if (profiles.length > 0) {
        const p = profiles[0];
        // Ensure auth fields always populated
        if (!p.user_email) p.user_email = me.email;
        if (!p.full_name) p.full_name = me.full_name || me.email;
        setProfile(p);
      } else {
        // No profile in DB yet — create and persist it so business_id can be assigned later
        const created = await base44.entities.UserProfile.create({
          user_email: me.email,
          full_name: me.full_name || me.email,
          app_role: 'trabajador',
          is_active: true,
        });
        setProfile(created);
      }
      setLoading(false);
    };
    init();
  }, []);

  return { user, profile, loading };
}