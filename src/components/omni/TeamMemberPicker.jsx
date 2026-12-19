import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTeam } from '@/lib/useTeam';

/** Selector de empleado del equipo: evita emails mal escritos. */
export default function TeamMemberPicker({ businessId, value, onChange }) {
  const { members, loading } = useTeam(businessId);
  return (
    <Select
      value={value || ''}
      onValueChange={(email) => {
        const m = members.find((x) => x.user_email === email);
        onChange(email, m?.full_name || email);
      }}
    >
      <SelectTrigger>
        <SelectValue placeholder={loading ? 'Cargando equipo...' : 'Selecciona un empleado'} />
      </SelectTrigger>
      <SelectContent>
        {members.map((m) => (
          <SelectItem key={m.user_email} value={m.user_email}>
            {m.full_name || m.user_email}
          </SelectItem>
        ))}
        {!loading && members.length === 0 && (
          <div className="px-3 py-2 text-xs text-muted-foreground">Añade primero miembros en Equipo</div>
        )}
      </SelectContent>
    </Select>
  );
}
