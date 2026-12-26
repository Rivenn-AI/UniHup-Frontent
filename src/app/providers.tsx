'use client';

import { ApolloProvider } from '@apollo/client/react';
import { useMemo } from 'react';
import { createClient } from '@/apollo/client';
import { useToken } from '@/libs/auth';

export function Providers({ children }: { children: React.ReactNode }) {
	const token = useToken() ?? null;
	const client = useMemo(() => createClient(token), [token]);
	return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
