import { CombinedGraphQLErrors } from '@apollo/client/errors';

/** The API sends one message, or an array of them when validation fails. */
export const errorMessage = (error: unknown): string => {
	if (CombinedGraphQLErrors.is(error)) {
		const message: unknown = error.errors[0]?.message;
		const text = String(Array.isArray(message) ? message[0] : message);
		return text.charAt(0).toUpperCase() + text.slice(1);
	}
	if (error instanceof TypeError) return 'The server did not answer. Check your connection, then try again.';
	return error instanceof Error ? error.message : 'That did not work. Try again.';
};
