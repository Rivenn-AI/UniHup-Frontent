'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import {
	CREATE_UNIVERSITY,
	CREATE_UNIVERSITY_ADMIN,
	UPDATE_UNIVERSITY,
	UPDATE_UNIVERSITY_ADMIN,
} from '@/apollo/mutations';
import { GET_PLATFORM_REPORT, GET_UNIVERSITIES, GET_UNIVERSITY, GET_UNIVERSITY_ADMINS } from '@/apollo/queries';
import { formatPlainDate, formatDateTime, permissionNames } from '@/libs/config';
import type { MemberRow, TemporaryPassword, University } from '@/libs/types';
import type { FormField, Values } from '../common/EntityForm';
import { Failed, Figures, Loading } from '../common/ui';
import { EntityPage } from './EntityPage';
import { Gate } from './Gate';
import { contactFields, memberNoField, memberStatusNames, PasswordDialog, ResetPassword } from './People';

const universityStatusNames = { ACTIVE: 'Active', SUSPEND: 'Suspended', DELETE: 'Removed' };
const permissionField: FormField = {
	name: 'memberPermissions',
	label: 'May manage',
	type: 'checks',
	options: Object.entries(permissionNames).map(([value, label]) => ({ value, label })),
};
const contractFields: FormField[] = [
	{ name: 'startedAt', label: 'Contract starts', type: 'date' },
	{ name: 'endedAt', label: 'Contract ends', type: 'date' },
	{ name: 'maxStudents', label: 'Most students', type: 'number', min: 1, max: 1_000_000 },
];
/** The three contract fields travel together. */
const toInput = ({ startedAt, endedAt, maxStudents, ...values }: Values) => ({
	...values,
	universityContract: {
		startedAt: new Date(String(startedAt)).toISOString(),
		endedAt: new Date(String(endedAt)).toISOString(),
		maxStudents,
	},
});

/** First page of the platform owner. */
export function Platform() {
	const { data, error, refetch } = useQuery(GET_PLATFORM_REPORT, { fetchPolicy: 'cache-and-network' });
	const report = data?.getPlatformReportByAdmin;
	return (
		<Gate need="PLATFORM">
			<div className="page">
				<h1>Universities</h1>
				{error && !report ? (
					<Failed error={error} retry={() => void refetch()} />
				) : !report ? (
					<Loading />
				) : (
					<Figures
						items={[
							{ name: 'Active', value: String(report.activeUniversities) },
							{ name: 'Suspended', value: String(report.suspendedUniversities) },
							{ name: 'Contracts ending soon', value: String(report.expiringContracts) },
							{ name: 'Students', value: String(report.students) },
							{ name: 'Teachers', value: String(report.teachers) },
							{ name: 'Administrators', value: String(report.administrators) },
						]}
					/>
				)}
				<EntityPage<University>
					title="All universities"
					noun="university"
					query={GET_UNIVERSITIES}
					search={{}}
					nameOf={(item) => item.universityName}
					columns={[
						{
							label: 'Name',
							show: (item) => (
								<>
									<Link href={`/universities/${item._id}`}>{item.universityName}</Link>
									<small>{item.universityCode}</small>
								</>
							),
						},
						{ label: 'State', show: (item) => universityStatusNames[item.universityStatus] },
						{
							label: 'Students',
							show: (item) => `${item.universityStudents ?? 0} of ${item.universityContract.maxStudents}`,
						},
						{ label: 'Contract until', show: (item) => formatPlainDate(item.universityContract.endedAt) },
					]}
					toValues={(item) => ({
						universityName: item.universityName,
						universityStatus: item.universityStatus,
						...item.universityContract,
					})}
					toInput={toInput}
					fields={(item) => [
						{ name: 'universityName', label: 'Name', minLength: 2, maxLength: 150 },
						...(item
							? [
									{
										name: 'universityStatus',
										label: 'State',
										type: 'select' as const,
										options: [
											{ value: 'ACTIVE', label: 'Active' },
											{ value: 'SUSPEND', label: 'Suspended, nobody can sign in' },
										],
									},
								]
							: [
									{
										name: 'universityCode',
										label: 'Short code',
										hint: 'Shown at sign-in only when two universities share a name. Lower case letters, numbers and hyphens.',
										pattern: '[a-z0-9\\-]{2,20}',
									},
									{ name: 'universityTimezone', label: 'Time zone', hint: 'For example Asia/Tashkent' },
								]),
						...contractFields,
					]}
					create={CREATE_UNIVERSITY}
					update={UPDATE_UNIVERSITY}
				/>
			</div>
		</Gate>
	);
}

export function UniversityPage() {
	const { universityId } = useParams<{ universityId: string }>();
	return (
		<Gate need="PLATFORM">
			<Administrators universityId={universityId} />
		</Gate>
	);
}

function Administrators({ universityId }: { universityId: string }) {
	const { data, error, refetch } = useQuery(GET_UNIVERSITY, { variables: { id: universityId } });
	const [password, setPassword] = useState<TemporaryPassword | null>(null);
	const university = data?.getUniversityByAdmin;
	if (error && !university) return <Failed error={error} retry={() => void refetch()} />;
	if (!university) return <Loading />;
	return (
		<div className="page">
			<p>
				<Link href="/">Universities</Link>
			</p>
			<h1>{university.universityName}</h1>
			<p className="lead">
				Code {university.universityCode}, {universityStatusNames[university.universityStatus].toLowerCase()}. Contract
				from {formatPlainDate(university.universityContract.startedAt)} to{' '}
				{formatPlainDate(university.universityContract.endedAt)}.
			</p>
			<EntityPage<MemberRow>
				title="Administrators"
				noun="administrator"
				query={GET_UNIVERSITY_ADMINS}
				search={{ universityId }}
				nameOf={(item) => item.memberFullName}
				columns={[
					{
						label: 'Name',
						show: (item) => (
							<>
								{item.memberFullName}
								<small>{item.memberNo}</small>
							</>
						),
					},
					{ label: 'State', show: (item) => memberStatusNames[item.memberStatus] },
					{
						label: 'May manage',
						show: (item) => {
							const all = Object.entries(permissionNames);
							const given = all.filter(([key]) => (item.memberPermissions as string[]).includes(key));
							if (given.length === all.length) return 'Everything';
							return given.map(([, name]) => name).join(', ') || 'Nothing';
						},
					},
					{
						label: 'Last sign-in',
						show: (item) => (item.lastLoginAt ? formatDateTime(item.lastLoginAt) : 'Never'),
					},
				]}
				toValues={(item) => ({ ...item })}
				toInput={(values) => ('memberStatus' in values ? values : { ...values, universityId })}
				fields={(item) => [
					...(item ? [] : [memberNoField]),
					...contactFields,
					permissionField,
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
							]
						: []),
				]}
				create={CREATE_UNIVERSITY_ADMIN}
				update={UPDATE_UNIVERSITY_ADMIN}
				onCreated={(result) => setPassword(result as TemporaryPassword)}
				actions={(item) => <ResetPassword item={item} onDone={setPassword} />}
			/>
			{password && <PasswordDialog password={password} onClose={() => setPassword(null)} />}
		</div>
	);
}
