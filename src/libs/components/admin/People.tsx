'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { CREATE_STUDENT, CREATE_TEACHER, RESET_PASSWORD, UPDATE_MEMBER } from '@/apollo/mutations';
import { GET_MEMBER_RECORD, GET_MEMBERS } from '@/apollo/queries';
import { enrollmentNames, formatDateTime, formatNumber } from '@/libs/config';
import { confirmAction } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useMember } from '@/libs/hooks/useMember';
import type { MemberRow, MemberType, TemporaryPassword } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import type { FormField } from '../common/EntityForm';
import { EntitySelect } from '../common/EntitySelect';
import { IconButton } from '../common/Icon';
import { SecretDialog } from '../common/SecretDialog';
import { Failed, Loading } from '../common/ui';
import { EntityPage } from './EntityPage';
import { Gate } from './Gate';
import { departments, programs } from './sources';

export const memberStatusNames = { ACTIVE: 'Active', BLOCK: 'Blocked', DELETE: 'Removed' };
export const contactFields: FormField[] = [
	{ name: 'memberFullName', label: 'Full name', minLength: 2, maxLength: 100 },
	{ name: 'memberEmail', label: 'Email', type: 'email', isOptional: true },
	{ name: 'memberPhone', label: 'Phone', type: 'tel', minLength: 5, maxLength: 20, isOptional: true },
];
export const memberNoField: FormField = {
	name: 'memberNo',
	label: 'ID for signing in',
	hint: 'Latin letters, numbers and hyphens, 2 to 30',
	pattern: '[A-Za-z0-9\\-]{2,30}',
};

export function PasswordDialog({
	password,
	isCode,
	onClose,
}: {
	password: TemporaryPassword;
	/** Students and teachers get a code made of their birth date, administrators a random password. */
	isCode?: boolean;
	onClose: () => void;
}) {
	return (
		<SecretDialog
			title={isCode ? 'Sign-in code' : 'Temporary password'}
			note={
				isCode
					? 'It is the date of birth. At the third sign-in the person chooses their own password. The code stops working after 5 wrong attempts or 2 months without a visit.'
					: `It is shown only now and works until ${formatDateTime(password.expiresAt)}. At the first sign-in the person chooses their own.`
			}
			items={[
				{ label: 'ID', value: password.memberNo },
				{ label: isCode ? 'Code' : 'Password', value: password.temporaryPassword },
			]}
			onClose={onClose}
		/>
	);
}

/** Gives a new temporary password or sign-in code. The old one stops working and all devices are signed out. */
export function ResetPassword({ item, onDone }: { item: MemberRow; onDone: (password: TemporaryPassword) => void }) {
	const [reset] = useMutation(RESET_PASSWORD);
	const { busy, run } = useAction();
	const label = `New ${item.memberType === 'UNIVERSITY_ADMIN' ? 'password' : 'sign-in code'} for ${item.memberFullName}`;
	const ask = async () => {
		const sure = await confirmAction({
			title: `${label}?`,
			body: 'The current password stops working and they are signed out everywhere.',
			action: 'Create',
		});
		if (!sure) return;
		await run(async () => {
			const { data } = await reset({ variables: { memberId: item._id } });
			if (data) onDone(data.resetMemberPasswordByAdmin);
		});
	};
	return <IconButton name="key" label={label} disabled={busy} onClick={() => void ask()} />;
}

const birthDateField: FormField = {
	name: 'memberBirthDate',
	label: 'Date of birth',
	type: 'date',
	hint: 'The sign-in code is made of it: 5 December 1991 gives 051291.',
};

export function People({ startType }: { startType: MemberType }) {
	const { memberPermissions } = useMember();
	const [type, setType] = useState<MemberType>(startType);
	const [password, setPassword] = useState<TemporaryPassword | null>(null);
	const [record, setRecord] = useState<MemberRow | null>(null);
	const isStudent = type === 'STUDENT';
	const canSeeRecord = isStudent && memberPermissions.includes('VIEW_REPORTS');

	const place: FormField[] = isStudent
		? [
				{
					name: 'programId',
					label: 'Program',
					render: (props) => (
						<EntitySelect
							{...props}
							source={programs}
							currentLabel="Current program"
							extra={{ name: 'departmentId', value: (program) => program.departmentId }}
						/>
					),
				},
				{ name: 'departmentId', label: 'Department', type: 'hidden' },
			]
		: [
				{
					name: 'departmentId',
					label: 'Department',
					render: (props) => <EntitySelect {...props} source={departments} currentLabel="Current department" />,
				},
			];

	return (
		<Gate need="MANAGE_MEMBERS">
			<div className="page page--narrow">
				<h1>People</h1>
				<div className="tabs" role="group" aria-label="Who to show">
					{(['STUDENT', 'TEACHER'] as const).map((value) => (
						<button
							key={value}
							className={`btn${type === value ? ' btn--on' : ''}`}
							aria-pressed={type === value}
							onClick={() => setType(value)}
						>
							{value === 'STUDENT' ? 'Students' : 'Teachers'}
						</button>
					))}
				</div>
				<EntityPage<MemberRow>
					key={type}
					isCards
					title={isStudent ? 'Students' : 'Teachers'}
					noun={isStudent ? 'student' : 'teacher'}
					query={GET_MEMBERS}
					search={{ memberType: type }}
					nameOf={(item) => item.memberFullName}
					columns={[
						{
							label: 'Name and ID',
							show: (item) => (
								<>
									{canSeeRecord ? (
										<button
											className="link one-line"
											title={item.memberFullName}
											onClick={() => setRecord(item)}
											aria-label={`Record of ${item.memberFullName}`}
										>
											{item.memberFullName}
										</button>
									) : (
										<span className="one-line" title={item.memberFullName}>
											{item.memberFullName}
										</span>
									)}
									<small>{item.memberNo}</small>
								</>
							),
						},
						{
							label: 'Contacts',
							show: (item) => (
								<>
									{item.memberEmail}
									{item.memberPhone && <small>{item.memberPhone}</small>}
								</>
							),
						},
						{
							label: 'State',
							show: (item) =>
								item.memberStatus === 'ACTIVE' && item.memberCodeExpired ? (
									<span className="mark mark--waiting">Needs a new code</span>
								) : (
									memberStatusNames[item.memberStatus]
								),
						},
					]}
					toValues={(item) => ({ ...item })}
					fields={(item) => [
						...(item ? [] : [memberNoField]),
						{ ...birthDateField, isOptional: !!item },
						...contactFields,
						...place,
						...(item
							? [
									{
										name: 'memberStatus',
										label: 'State',
										type: 'select' as const,
										options: [
											{ value: 'ACTIVE', label: 'Active' },
											{ value: 'BLOCK', label: 'Blocked, cannot sign in' },
											{ value: 'DELETE', label: 'Removed for good' },
										],
									},
									{
										name: 'memberCardNo',
										label: 'New card number',
										hint: 'Read it with a card reader. 8 to 32 characters, 0-9 and A-F.',
										pattern: '[0-9A-Fa-f]{8,32}',
										isOptional: true,
									},
									{ name: 'removeCard', label: 'Take the card away', type: 'check' as const },
								]
							: []),
					]}
					toInput={(values) => {
						const { removeCard, ...input } = values;
						if (removeCard && input.memberCardNo) throw new Error('Either enter a new card or take it away.');
						return removeCard ? { ...input, removeCard: true } : input;
					}}
					create={isStudent ? CREATE_STUDENT : CREATE_TEACHER}
					update={UPDATE_MEMBER}
					onCreated={(result) => setPassword(result as TemporaryPassword)}
					actions={(item) => <ResetPassword item={item} onDone={setPassword} />}
				/>
				{password && <PasswordDialog isCode password={password} onClose={() => setPassword(null)} />}
				{record && <RecordDialog member={record} onClose={() => setRecord(null)} />}
			</div>
		</Gate>
	);
}

function RecordDialog({ member, onClose }: { member: MemberRow; onClose: () => void }) {
	const { data, error, refetch } = useQuery(GET_MEMBER_RECORD, { variables: { memberId: member._id } });
	const record = data?.getAcademicRecordByAdmin;
	return (
		<Dialog title={member.memberFullName} isWide onClose={onClose}>
			{error && !record ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !record ? (
				<Loading />
			) : (
				<>
					<p>
						{record.completedCredits} credits completed
						{record.averageScore != null && `, average score ${formatNumber(record.averageScore)}`}.
					</p>
					<div className="scroll">
						<table>
							<thead>
								<tr>
									<th>Subject</th>
									<th>Semester</th>
									<th>Credits</th>
									<th>State</th>
									<th>Score</th>
								</tr>
							</thead>
							<tbody>
								{record.records.map((item) => (
									<tr key={item._id}>
										<td>{item.courseData?.courseTitle}</td>
										<td>{item.semesterData?.semesterName}</td>
										<td>{item.enrollmentCredits}</td>
										<td>{enrollmentNames[item.enrollmentStatus]}</td>
										<td>{item.enrollmentScore}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</>
			)}
		</Dialog>
	);
}
