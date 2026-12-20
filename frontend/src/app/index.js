
import { Redirect } from 'expo-router';
import { createElement, useEffect, useState } from 'react';
import { usePreferences } from '@/hooks/use-preferences';
import { readSession } from '@/lib/session';
import { syncAccountCountry } from '@/lib/account-country';
import {
  applyEntitlementPreference,
  normalizeEntitlement,
  syncAccountEntitlement,
} from '@/lib/account-entitlement';

export default function Index() {
  const { status } = usePreferences();
  const [route, setRoute] = useState(null);

  useEffect(() => {
    if (status === 'loading') return;
    let active = true;

    async function resume() {
      const session = await readSession();
      if (!session) {
        if (active) setRoute('/onboarding/welcome');
        return;
      }

      let country = '';
      try {
        country = await syncAccountCountry(session);
      } catch {
        country = '';
      }

      let entitlement = normalizeEntitlement(session.user.entitlement);
      try {
        entitlement = await syncAccountEntitlement(session);
      } catch {
        // Keep the entitlement carried by the stored session.
      }
      try {
        await applyEntitlementPreference(entitlement);
      } catch {
        // The current presentation remains usable if preferences cannot be written.
      }

      if (active) setRoute(country ? '/chat' : '/onboarding/country');
    }

    void resume().catch(() => {
      if (active) setRoute('/onboarding/welcome');
    });

    return () => {
      active = false;
    };
  }, [status]);

  return route ? createElement(Redirect, { href: route }) : null;
}
