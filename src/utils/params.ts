export function getParameterByName(key: string) {
	const match = new RegExp(`[?&]${key}=([^&]*)`).exec(window.location.search)
	return (match && decodeURIComponent(match[1].replace(/\+/g, ' '))) || null
}

/* `URLSearchParams.get` already answers exactly what the old Proxy wrapper
 * did - a string or null - without allocating a Proxy on every call. */
export const getQueryParam = (param: string): string | null =>
	new URLSearchParams(window.location.search).get(param)
