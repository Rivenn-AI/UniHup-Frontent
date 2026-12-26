import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from '@apollo/client';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { ErrorLink } from '@apollo/client/link/error';
import { dropToken } from '@/libs/auth';
import { API_URL } from '@/libs/config';

/** One client per token, so nothing cached for one member can be shown to the next one. */
export const createClient = (token: string | null) => {
	// A token the server refuses is useless: drop it so the pages offer to sign in again.
	const errorLink = new ErrorLink(({ error }) => {
		if (!token || !CombinedGraphQLErrors.is(error)) return;
		if (error.errors[0]?.message === 'You are not authenticated, please login first!') dropToken(token);
	});
	const headers: Record<string, string> = token ? { authorization: `Bearer ${token}` } : {};
	return new ApolloClient({
		link: ApolloLink.from([errorLink, new HttpLink({ uri: `${API_URL}/graphql`, headers })]),
		cache: new InMemoryCache(),
		defaultOptions: { watchQuery: { fetchPolicy: 'cache-and-network' } },
	});
};
