import type { Metadata } from 'next';
import { CourseAttendance } from '@/libs/components/course/CourseAttendance';

export const metadata: Metadata = { title: 'Attendance' };

export default function Page() {
	return <CourseAttendance />;
}
