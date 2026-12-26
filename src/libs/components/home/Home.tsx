'use client';

import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { GET_MY_SCHEDULES } from '@/apollo/queries';
import { formatPlainDate } from '@/libs/config';
import { useMember } from '@/libs/hooks/useMember';
import { useSemesters } from '@/libs/hooks/useSemesters';
import { Overview } from '../admin/Overview';
import { Platform } from '../admin/Platform';
import { Empty, Failed, Loading } from '../common/ui';
import { CourseList } from '../course/MyCourses';
import { Days } from './Days';
import { Hello } from './Hello';
import { Timetable } from './Timetable';

export function Home() {
	const { memberType } = useMember();
	if (memberType === 'SUPER_ADMIN') return <Platform />;
	if (memberType === 'UNIVERSITY_ADMIN') return <Overview />;
	return <Campus isStudent={memberType === 'STUDENT'} />;
}

/** Today and the running semester. Another semester shows the subjects of that time. */
function Campus({ isStudent }: { isStudent: boolean }) {
	const { semesters, current, open, upcoming, isLoaded, error, refetch } = useSemesters();
	const [chosenId, setChosenId] = useState('');
	const main = current ?? open ?? upcoming ?? semesters[0];
	const chosen = semesters.find((item) => item._id === chosenId) ?? main;

	if (error && !isLoaded) return <Failed error={error} retry={() => void refetch()} />;
	if (!isLoaded) return <Loading />;
	return (
		<div className="page home">
			<Hello />
			{chosen && (
				<select
					className="semester"
					aria-label="Semester"
					value={chosen._id}
					onChange={(event) => setChosenId(event.target.value)}
				>
					{semesters.map((item) => (
						<option key={item._id} value={item._id}>
							{item.semesterName}
						</option>
					))}
				</select>
			)}
			{chosen === main && <Days />}
			{!current && chosen === main && <p className="muted">No semester is running now.</p>}
			{chosen && (
				<section key={chosen._id} className={isStudent && chosen === current ? 'home__week' : undefined}>
					{isStudent && chosen === current ? (
						<>
							<div className="row row--between">
								<h2>{chosen.semesterName} timetable</h2>
								<p className="muted">
									{formatPlainDate(chosen.semesterStartDate)} to {formatPlainDate(chosen.semesterEndDate)}
								</p>
							</div>
							<Week semesterId={chosen._id} />
						</>
					) : (
						<>
							<h2>{chosen.semesterName} subjects</h2>
							<CourseList semester={chosen} />
						</>
					)}
				</section>
			)}
		</div>
	);
}

function Week({ semesterId }: { semesterId: string }) {
	const { data, error, refetch } = useQuery(GET_MY_SCHEDULES, { variables: { semesterId } });
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	if (data.getMySchedules.length) return <Timetable schedules={data.getMySchedules} />;
	return (
		<Empty title="Your week is empty">
			<p>Subjects you register for appear here.</p>
		</Empty>
	);
}
