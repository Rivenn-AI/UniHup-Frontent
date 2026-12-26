'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { useEffect, useState } from 'react';
import { LOGIN } from '@/apollo/mutations';
import { GET_UNIVERSITY_PROFILES } from '@/apollo/queries';
import { readUniversityCode, saveUniversityCode, setToken, useToken } from '@/libs/auth';
import { errorMessage } from '@/libs/errors';
import type { MemberType } from '@/libs/types';
import { Failed, Loading } from '../common/ui';
import { Entry } from './Entry';
import { UniversityPicker } from './UniversityPicker';

/** Only paths on this site: a link must not be able to send people elsewhere after they sign in. */
const safeNext = () => {
	const next = new URLSearchParams(window.location.search).get('next');
	return next && /^\/(?![/\\])/.test(next) ? next : '/';
};

const roles: { value: MemberType; label: string }[] = [
	{ value: 'STUDENT', label: 'Student' },
	{ value: 'TEACHER', label: 'Teacher or administrator' },
];

export function LoginForm() {
	const token = useToken();
	// The last university is known only in the browser, so the form waits for it.
	return token === undefined ? <Loading /> : <Form isSignedIn={!!token} />;
}

function Form({ isSignedIn }: { isSignedIn: boolean }) {
	const [login] = useMutation(LOGIN);
	const [savedCode] = useState(readUniversityCode);
	const [role, setRole] = useState<MemberType>('STUDENT');
	const [isOwner, setOwner] = useState(false);
	const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });
	const { data, error, refetch } = useQuery(GET_UNIVERSITY_PROFILES);
	const universities = data?.getUniversityProfiles;

	useEffect(() => {
		// A full page load: nothing of the previous member stays, and the form cannot wait for a navigation that never ends.
		if (isSignedIn) window.location.replace(safeNext());
	}, [isSignedIn]);

	const submit = async (form: FormData) => {
		setState({ busy: true });
		const text = (name: string) => String(form.get(name) ?? '').trim();
		const universityCode = text('universityCode');
		try {
			const result = await login({
				variables: {
					input: {
						...(!isOwner && { universityCode, memberType: role }),
						memberNo: text('memberNo'),
						memberPassword: String(form.get('memberPassword')),
					},
				},
			});
			const accessToken = result.data?.login.accessToken;
			if (!accessToken) throw new Error('The server did not sign you in. Try again.');
			if (!isOwner) saveUniversityCode(universityCode);
			setToken(accessToken); // the effect above opens the next page
		} catch (error) {
			setState({ busy: false, error: errorMessage(error) });
		}
	};

	if (error && !universities) return <Failed error={error} retry={() => void refetch()} />;
	if (!universities) return <Loading />;
	const idLabel = isOwner ? 'ID' : role === 'STUDENT' ? 'Student ID' : 'Staff ID';

	return (
		<Entry>
			<form
				className="entry__fields"
				onSubmit={(event) => {
					event.preventDefault();
					void submit(new FormData(event.currentTarget));
				}}
			>
				<h1>{isOwner ? 'Platform owner' : 'Sign in'}</h1>
				{!isOwner && (
					<>
						<UniversityPicker list={universities} startCode={savedCode} />
						<fieldset className="choice">
							<legend className="visually-hidden">Your role</legend>
							{roles.map(({ value, label }) => (
								<label key={value}>
									<input
										type="radio"
										name="role"
										value={value}
										checked={role === value}
										onChange={() => setRole(value)}
									/>
									{label}
								</label>
							))}
						</fieldset>
					</>
				)}
				<input
					name="memberNo"
					aria-label={idLabel}
					placeholder={idLabel}
					autoComplete="username"
					autoCapitalize="none"
					spellCheck={false}
					required
					minLength={2}
					maxLength={30}
				/>
				<input
					name="memberPassword"
					type="password"
					aria-label="Password"
					placeholder="Password"
					autoComplete="current-password"
					required
					maxLength={64}
				/>
				{state.error && (
					<p className="error" role="alert">
						{state.error}
					</p>
				)}
				<button className="btn btn--primary btn--wide" disabled={state.busy}>
					{state.busy ? 'Signing in' : 'Sign in'}
				</button>
				{!isOwner && <p className="muted">Forgot your password? Ask your university administrator for a new one.</p>}
				<button
					type="button"
					className="link"
					onClick={() => {
						setOwner(!isOwner);
						setState({ busy: false });
					}}
				>
					{isOwner ? 'Sign in to a university' : 'Platform owner sign-in'}
				</button>
			</form>
		</Entry>
	);
}
