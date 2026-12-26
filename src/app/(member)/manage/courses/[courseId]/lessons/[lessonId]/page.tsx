import type { Metadata } from 'next';
import { LessonRoster } from '@/libs/components/teaching/LessonRoster';

export const metadata: Metadata = { title: 'Lesson attendance' };

export default function Page() {
	return <LessonRoster />;
}
