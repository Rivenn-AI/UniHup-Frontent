import type { Metadata } from 'next';
import { MyCourses } from '@/libs/components/course/MyCourses';

export const metadata: Metadata = { title: 'My subjects' };

export default function Page() {
	return <MyCourses />;
}
