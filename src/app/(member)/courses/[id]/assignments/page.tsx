import type { Metadata } from 'next';
import { Assignments } from '@/libs/components/learning/Assignments';

export const metadata: Metadata = { title: 'Assignments' };

export default function Page() {
	return <Assignments />;
}
