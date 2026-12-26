import type { Metadata } from 'next';
import { Courses } from '@/libs/components/admin/Courses';

export const metadata: Metadata = { title: 'Subjects' };

export default function Page() {
	return <Courses />;
}
