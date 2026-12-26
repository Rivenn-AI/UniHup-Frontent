'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { setToken, useToken } from '@/libs/auth';
import { Loading } from '../common/ui';
import { Entry } from './Entry';
import { PasswordForm } from './PasswordForm';

export function FirstPassword() {
	const token = useToken();
	const router = useRouter();
	useEffect(() => {
		if (token === null) router.replace('/login');
	}, [token, router]);

	if (!token) return <Loading />;
	return (
		<Entry>
			<div className="entry__fields">
				<h1>Choose your own password</h1>
				<p>You signed in with a password or code from your administrator. Replace it to open your pages.</p>
				<PasswordForm currentLabel="Password or code from the administrator" onDone={() => router.replace('/')} />
				<button className="link" onClick={() => setToken(null)}>
					Sign in as someone else
				</button>
			</div>
		</Entry>
	);
}
