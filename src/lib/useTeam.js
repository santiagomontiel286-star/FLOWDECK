import { useQuery } from '@tanstack/react-query';
import { callFunction } from '@/api/server';

/** Miembros del equipo de un negocio (solo para jefes/managers). */
export function useTeam(bid) {
  const query = useQuery({
    queryKey: ['team', bid],
    queryFn: () => callFunction('teamMember', { action: 'list', business_id: bid }).then((r) => r.members || []),
    enabled: !!bid,
    staleTime: 60_000,
  });
  return { members: query.data || [], loading: query.isLoading, error: query.error, refetch: query.refetch };
}
