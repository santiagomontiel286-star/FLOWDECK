import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

const message = (err) => err?.data?.error || err?.data?.message || err?.message || 'Ha ocurrido un error. Inténtalo de nuevo.';

export const queryClientInstance = new QueryClient({
	// Ningún fallo de carga o guardado queda en silencio.
	queryCache: new QueryCache({
		onError: (err) => toast.error(`No se pudieron cargar los datos: ${message(err)}`),
	}),
	mutationCache: new MutationCache({
		onError: (err, _vars, _ctx, mutation) => {
			// Si la mutación ya tiene su propio onError, no duplicamos el aviso.
			if (!mutation.options.onError) toast.error(message(err));
		},
	}),
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			retry: 1,
		},
	},
});
