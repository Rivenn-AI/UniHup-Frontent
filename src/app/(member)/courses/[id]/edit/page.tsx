import type { Metadata } from 'next';
import { CourseEditor } from '@/libs/components/teaching/CourseEditor';

export const metadata: Metadata = { title: 'Edit the subject' };

export default function Page() {
	return <CourseEditor />;
}
