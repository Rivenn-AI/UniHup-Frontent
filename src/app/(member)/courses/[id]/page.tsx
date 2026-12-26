import type { Metadata } from 'next';
import { CourseAbout } from '@/libs/components/course/CourseAbout';

export const metadata: Metadata = { title: 'About the subject' };

export default function Page() {
	return <CourseAbout />;
}
