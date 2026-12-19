const isNode = typeof window === 'undefined';
const windowObj = isNode ? { localStorage: new Map() } : window;
const storage = windowObj.localStorage;

const toSnakeCase = (str) => {
	return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}

// Seguridad: el ID de la app y la URL base vienen del entorno de compilación.
// Antes un enlace con ?app_id=... o ?app_base_url=... podía apuntar el cliente
// (y la redirección de login) a otra app o a un servidor ajeno. Solo se aceptan
// desde la URL si el entorno no los define (p. ej. vista previa del editor).
const getLockedParam = (paramName, envValue) => {
	if (envValue) {
		const storageKey = `base44_${toSnakeCase(paramName)}`;
		storage.setItem(storageKey, envValue);
		return envValue;
	}
	return getAppParamValue(paramName);
};

const getAppParamValue = (paramName, { defaultValue = undefined, removeFromUrl = false } = {}) => {
	if (isNode) {
		return defaultValue;
	}
	const storageKey = `base44_${toSnakeCase(paramName)}`;
	const urlParams = new URLSearchParams(window.location.search);
	const searchParam = urlParams.get(paramName);
	if (removeFromUrl) {
		urlParams.delete(paramName);
		const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""
			}${window.location.hash}`;
		window.history.replaceState({}, document.title, newUrl);
	}
	if (searchParam) {
		storage.setItem(storageKey, searchParam);
		return searchParam;
	}
	if (defaultValue) {
		storage.setItem(storageKey, defaultValue);
		return defaultValue;
	}
	const storedValue = storage.getItem(storageKey);
	if (storedValue) {
		return storedValue;
	}
	return null;
}

const getAppParams = () => {
	if (getAppParamValue("clear_access_token") === 'true') {
		storage.removeItem('base44_access_token');
		storage.removeItem('token');
	}
	return {
		appId: getLockedParam("app_id", import.meta.env.VITE_BASE44_APP_ID),
		token: getAppParamValue("access_token", { removeFromUrl: true }),
		fromUrl: getAppParamValue("from_url", { defaultValue: window.location.href }),
		functionsVersion: getAppParamValue("functions_version", { defaultValue: import.meta.env.VITE_BASE44_FUNCTIONS_VERSION }),
		appBaseUrl: getLockedParam("app_base_url", import.meta.env.VITE_BASE44_APP_BASE_URL),
	}
}


export const appParams = {
	...getAppParams()
}
