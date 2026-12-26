'use client';

import { useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { CHANGE_PASSWORD } from '@/apollo/mutations';
import { setToken } from '@/libs/auth';
import { passwordRule } from '@/libs/config';
import { errorMessage } from '@/libs/errors';
import { toast } from '@/libs/feedback';
import { Field } from '../common/ui';

export function PasswordForm({ currentLabel, onDone }: { currentLabel: string; onDone?: () => void }) {
	const [changePassword] = useMutation(CHANGE_PASSWORD);
	const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });

	const submit = async (form: HTMLFormElement) => {
		const values = new FormData(form);
		const newPassword = String(values.get('newPassword'));
		if (newPassword !== values.get('repeatPassword')) {
			setState({ busy: false, error: 'The two new passwords are not the same.' });
			return;
		}
		setState({ busy: true });
		try {
			const input = { currentPassword: String(values.get('currentPassword')), newPassword };
			const { data } = await changePassword({ variables: { input } });
			const token = data?.changePassword.accessToken;
			if (!token) throw new Error('The server did not change the password. Try again.');
			form.reset();
			setState({ busy: false });
			setToken(token); // the old token stopped working on every device
			toast('Password changed');
			onDone?.();
		} catch (error) {
			setState({ busy: false, error: errorMessage(error) });
		}
	};

	return (
		<form
			className="form"
			onSubmit={(event) => {
				event.preventDefault();
				void submit(event.currentTarget);
			}}
		>
			<Field label={currentLabel}>
				{(props) => (
					<input
						{...props}
						name="currentPassword"
						type="password"
						autoComplete="current-password"
						required
						maxLength={64}
					/>
				)}
			</Field>
			<Field label="New password" hint={passwordRule.hint}>
				{(props) => (
					<input
						{...props}
						name="newPassword"
						type="password"
						autoComplete="new-password"
						required
						pattern={passwordRule.pattern}
						title={passwordRule.hint}
					/>
				)}
			</Field>
			<Field label="New password again">
				{(props) => <input {...props} name="repeatPassword" type="password" autoComplete="new-password" required />}
			</Field>
			{state.error && (
				<p className="error" role="alert">
					{state.error}
				</p>
			)}
			<button className="btn btn--primary" disabled={state.busy}>
				Change password
			</button>
		</form>
	);
}
