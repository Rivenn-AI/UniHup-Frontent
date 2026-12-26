'use client';

import { useQuery } from '@apollo/client/react';
import { GET_MY_RECORD, GET_STUDENT_DASHBOARD } from '@/apollo/queries';
import { enrollmentNames, formatNumber, plural } from '@/libs/config';
import type { Enrollment } from '@/libs/types';
import { Empty, Failed, Loading } from '../common/ui';
import { CourseRow } from '../course/CourseRow';

/** Every semester studied so far is one row, the newest first. It opens to the subjects of that semester. */
export function Record() {
	const { data, error, refetch } = useQuery(GET_MY_RECORD);
	const dashboard = useQuery(GET_STUDENT_DASHBOARD);
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;

	const { records, completedCredits } = data.getMyAcademicRecord;
	const requiredCredits = dashboard.data?.getStudentDashboard.requiredCredits;
	const semesters = new Map<string, Enrollment[]>();
	for (const item of records) {
		const id = item.semesterData?._id ?? '';
		semesters.set(id, [...(semesters.get(id) ?? []), item]);
	}

	return (
		<div className="page">
			<div className="row row--between">
				<h1>Record</h1>
				<p className="lead">
					Graduation credits:{' '}
					<strong>
						{completedCredits}
						{requiredCredits ? `/${requiredCredits}` : ''}
					</strong>
				</p>
			</div>
			{records.length === 0 && <Empty title="No semesters in your record yet" />}
			<div className="terms">
				{[...semesters].map(([id, items]) => (
					<details key={id}>
						<summary>
							<strong>{items[0].semesterData?.semesterName}</strong>
							<span>
								{plural(items.length, 'subject')},{' '}
								{plural(
									items.reduce((sum, item) => sum + item.enrollmentCredits, 0),
									'credit',
								)}
							</span>
							<span>{items.some((item) => item.enrollmentStatus === 'ENROLLED') ? 'Studying now' : 'Finished'}</span>
						</summary>
						<ul className="courses courses--open">
							{items.map(
								(item) =>
									item.courseData && (
										<CourseRow
											key={item._id}
											course={item.courseData}
											notes={[
												plural(item.enrollmentCredits, 'credit'),
												enrollmentNames[item.enrollmentStatus].toLowerCase(),
												item.enrollmentScore != null && `score ${formatNumber(item.enrollmentScore)}`,
											]}
										/>
									),
							)}
						</ul>
					</details>
				))}
			</div>
		</div>
	);
}
