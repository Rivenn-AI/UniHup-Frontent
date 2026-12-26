import type { Metadata } from 'next';
import { CourseManager } from '@/libs/components/admin/CourseManager';

export const metadata: Metadata = { title: 'Subject' };

export default function Page() {
	return <CourseManager />;
}
