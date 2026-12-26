'use client';

import { useQuery } from '@apollo/client/react';
import { GET_MY_GRADES } from '@/apollo/queries';
import { formatDate, formatNumber } from '@/libs/config';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { Failed, Loading } from '../common/ui';
import { GradeBook } from '../teaching/GradeBook';

export function CourseGrades() {
	return useMember().memberType === 'STUDENT' ? <MyGrades /> : <GradeBook />;
}

function MyGrades() {
	const { course } = useCourse();
	const { data, error, refetch } = useQuery(GET_MY_GRADES);
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const grade = data.getMyGrades.find((item) => item.courseId === course._id);
	const isFinal = grade?.gradeStatus === 'PUBLISHED';
	const { courseGrading: weights } = course;
	const parts = [
		{ name: 'Assignments', weight: weights.assignment, score: grade?.assignmentScore },
		{ name: 'Tests', weight: weights.test, score: grade?.testScore },
		{ name: 'Attendance', weight: weights.attendance, score: grade?.attendanceScore },
		{ name: 'Exam', weight: weights.exam, score: grade?.examScore },
	].filter((part) => part.weight > 0);

	return (
		<>
			<h2>Grades</h2>
			{isFinal ? (
				<p className="result">
					<strong>{grade.gradeLetter}</strong>
					<span>
						{formatNumber(grade.totalScore)} points, {grade.gradePassed ? 'passed' : 'not passed'}
						{grade.publishedAt && `. Published on ${formatDate(grade.publishedAt)}`}
					</span>
				</p>
			) : (
				<p>The final grade appears here after your teacher publishes it. Scores below may still change.</p>
			)}
			<div className="scroll">
				<table>
					<thead>
						<tr>
							<th>Part</th>
							<th>Share of the grade</th>
							<th>Your score</th>
						</tr>
					</thead>
					<tbody>
						{parts.map((part) => (
							<tr key={part.name}>
								<td>{part.name}</td>
								<td>{part.weight}%</td>
								<td>{formatNumber(part.score)}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</>
	);
}
