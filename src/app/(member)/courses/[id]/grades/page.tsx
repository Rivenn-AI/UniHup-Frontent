import type { Metadata } from 'next';
import { CourseGrades } from '@/libs/components/course/CourseGrades';

export const metadata: Metadata = { title: 'Grades' };

export default function Page() {
	return <CourseGrades />;
}
