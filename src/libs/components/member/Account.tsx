'use client';

import { useApolloClient, useMutation } from '@apollo/client/react';
import { LOGOUT_ALL, UPDATE_PROFILE } from '@/apollo/mutations';
import { setToken } from '@/libs/auth';
import { memberTypeNames } from '@/libs/config';
import { confirmAction } from '@/libs/feedback';
import { checkFile, fileRules } from '@/libs/files';
import { useAction } from '@/libs/hooks/useAction';
import { useImages } from '@/libs/hooks/useImages';
import { useMember } from '@/libs/hooks/useMember';
import { uploadFile } from '@/libs/upload';
import { Avatar } from '../common/Avatar';
import { Field } from '../common/ui';
import { PasswordForm } from './PasswordForm';

export function Account() {
	const member = useMember();
	const client = useApolloClient();
	const isStudent = member.memberType === 'STUDENT';
	const [updateProfile] = useMutation(UPDATE_PROFILE);
	const [logoutAll] = useMutation(LOGOUT_ALL);
	const { busy, run } = useAction();

	const images = useImages([member.memberImage]);
	const changePhoto = (file: File) =>
		run(async () => {
			const problem = checkFile(file, fileRules.PROFILE.extensions, fileRules.PROFILE);
			if (problem) throw new Error(problem);
			const { fileId } = await uploadFile(client, 'PROFILE', file);
			await updateProfile({ variables: { input: { imageFileId: fileId } } });
		}, 'Photo changed');

	const save = (form: FormData) => {
		const text = (name: string) => String(form.get(name) ?? '').trim() || undefined;
		return run(
			() =>
				updateProfile({
					variables: {
						input: {
							memberEmail: text('memberEmail'),
							memberPhone: text('memberPhone'),
							...(isStudent && {
								memberPrivacy: { showImage: form.has('showImage'), showProgram: form.has('showProgram') },
							}),
						},
					},
				}),
			'Changes saved',
		);
	};
	const leaveAll = async () => {
		const sure = await confirmAction({
			title: 'Sign out on every device?',
			body: 'You will need your password to sign in again, on this device too.',
			action: 'Sign out everywhere',
			danger: true,
		});
		if (sure && (await run(() => logoutAll()))) setToken(null);
	};

	return (
		<div className="page">
			<div className="row">
				<Avatar name={member.memberFullName} src={images.get(member.memberImage)} size={88} />
				<div>
					<h1>{member.memberFullName}</h1>
					<p className="lead">
						{memberTypeNames[member.memberType]}, ID {member.memberNo}
					</p>
					{member.memberType !== 'SUPER_ADMIN' && (
						<label className="file-link">
							{member.memberImage ? 'Change photo' : 'Add a photo'}
							<input
								className="visually-hidden"
								type="file"
								accept={fileRules.PROFILE.extensions.join(',')}
								disabled={busy}
								onChange={(event) => {
									const file = event.target.files?.[0];
									event.target.value = '';
									if (file) void changePhoto(file);
								}}
							/>
						</label>
					)}
				</div>
			</div>

			<section className="split">
				<h2>Contact</h2>
				<form
					className="form"
					onSubmit={(event) => {
						event.preventDefault();
						void save(new FormData(event.currentTarget));
					}}
				>
					<Field label="Email">
						{(props) => (
							<input
								{...props}
								name="memberEmail"
								type="email"
								required={!!member.memberEmail} // the API replaces a saved value but does not empty it
								autoComplete="email"
								defaultValue={member.memberEmail ?? ''}
							/>
						)}
					</Field>
					<Field label="Phone">
						{(props) => (
							<input
								{...props}
								name="memberPhone"
								type="tel"
								required={!!member.memberPhone}
								autoComplete="tel"
								minLength={5}
								maxLength={20}
								defaultValue={member.memberPhone ?? ''}
							/>
						)}
					</Field>
					{isStudent && (
						<fieldset className="checks">
							<legend>What classmates can see</legend>
							<label>
								<input type="checkbox" name="showImage" defaultChecked={member.memberPrivacy?.showImage} />
								My photo
							</label>
							<label>
								<input type="checkbox" name="showProgram" defaultChecked={member.memberPrivacy?.showProgram} />
								My department and program
							</label>
						</fieldset>
					)}
					<button className="btn btn--primary" disabled={busy}>
						Save changes
					</button>
				</form>
			</section>

			<section className="split">
				<h2>Password</h2>
				<PasswordForm currentLabel="Current password" />
			</section>

			<section className="split">
				<h2>Devices</h2>
				<div>
					<p>Lost a phone, or signed in on a shared computer? End every session at once.</p>
					<button className="btn" disabled={busy} onClick={() => void leaveAll()}>
						Sign out everywhere
					</button>
				</div>
			</section>
		</div>
	);
}
