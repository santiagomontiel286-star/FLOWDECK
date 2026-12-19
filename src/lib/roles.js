// Role hierarchy: jefe > manager > trabajador
export const ROLES = {
  JEFE: 'jefe',
  MANAGER: 'manager',
  TRABAJADOR: 'trabajador',
};

export const ROLE_LABELS = {
  jefe: 'Jefe / Owner',
  manager: 'Manager / Encargado',
  trabajador: 'Trabajador',
};

export const canAccessOmni = (role) => role === ROLES.JEFE || role === ROLES.MANAGER;
export const canAccessTap = (role) => true; // todos pueden usar Tap Work
export const isJefe = (role) => role === ROLES.JEFE;
export const isManager = (role) => role === ROLES.MANAGER || role === ROLES.JEFE;
export const isWorker = (role) => role === ROLES.TRABAJADOR;