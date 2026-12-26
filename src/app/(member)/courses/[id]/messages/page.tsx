import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CourseMessages } from '@/libs/components/course/CourseMessages';

export const metadata: Metadata = { title: 'Messages' };

export default function Page() {
	return (
		<Suspense>
			<CourseMessages />
		</Suspense>
	);
}
