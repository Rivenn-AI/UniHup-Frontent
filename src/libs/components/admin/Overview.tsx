'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_UNIVERSITY_REPORT } from '@/apollo/queries';
import { useMember } from '@/libs/hooks/useMember';
import { useSemesters } from '@/libs/hooks/useSemesters';
import { Hello } from '../home/Hello';
import { Failed, Figures, Loading } from '../common/ui';
import { manageLinks } from './links';

/** First page of a university administrator: the semester in numbers, or the pages they may open. */
export function Overview() {
	const { memberPermissions } = useMember();
	if (memberPermissions.includes('VIEW_REPORTS')) return <Report />;
	return (
		<div className="page page--narrow">
			<Hello />
			<ul className="items">
				{manageLinks
					.filter((link) => memberPermissions.includes(link.need))
					.map((link) => (
						<li key={link.href}>
							<h3>
								<Link href={link.href}>{link.label}</Link>
							</h3>
						</li>
					))}
			</ul>
		</div>
	);
}

function Report() {
	const { memberPermissions } = useMember();
	const { semesters } = useSemesters();
	const [semesterId, setSemesterId] = useState('');
	const { data, previousData, error, refetch } = useQuery(GET_UNIVERSITY_REPORT, {
		variables: { semesterId: semesterId || undefined },
		fetchPolicy: 'cache-and-network',
	});
	const report = (data ?? previousData)?.getUniversityReportByAdmin;
	if (error && !report) return <Failed error={error} retry={() => void refetch()} />;
	if (!report) return <Loading />;
	const people = memberPermissions.includes('MANAGE_MEMBERS') ? '/manage/people' : undefined;
	const subjects = memberPermissions.includes('MANAGE_ACADEMICS') ? '/manage/courses' : undefined;
	return (
		<div className="page home">
			<Hello />
			<select
				className="semester"
				aria-label="Semester"
				value={semesterId}
				onChange={(event) => setSemesterId(event.target.value)}
			>
				<option value="">Current semester</option>
				{semesters.map((item) => (
					<option key={item._id} value={item._id}>
						{item.semesterName}
					</option>
				))}
			</select>
			<section>
				<h2>{report.semesterData?.semesterName ?? 'No semester is running'}</h2>
				<Figures
					items={[
						{ name: 'Students', value: String(report.students), icon: 'people', href: people },
						{
							name: 'Teachers',
							value: String(report.teachers),
							icon: 'person',
							href: people && `${people}?show=teachers`,
						},
						{ name: 'Subjects', value: String(report.courses), icon: 'subjects', href: subjects },
					]}
				/>
			</section>
			<section>
				<h2>By department</h2>
				<div className="scroll">
					<table>
						<thead>
							<tr>
								<th>Department</th>
								<th>Students</th>
								<th>Teachers</th>
								<th>Subjects</th>
							</tr>
						</thead>
						<tbody>
							{report.departments.map((item) => (
								<tr key={item.departmentName}>
									<td>{item.departmentName}</td>
									<td>{item.students}</td>
									<td>{item.teachers}</td>
									<td>{item.courses}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>
		</div>
	);
}
