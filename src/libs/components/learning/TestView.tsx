'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { TestManager } from '../teaching/TestManager';
import { MyTest } from './MyTest';

export function TestView() {
	const { testId } = useParams<{ testId: string }>();
	const { course } = useCourse();
	const isStudent = useMember().memberType === 'STUDENT';
	return (
		<>
			<p>
				<Link href={`/courses/${course._id}/tests`}>Tests</Link>
			</p>
			{isStudent ? <MyTest testId={testId} /> : <TestManager testId={testId} />}
		</>
	);
}
