import type { Metadata } from 'next';
import { Classmates } from '@/libs/components/course/Classmates';

export const metadata: Metadata = { title: 'Classmates' };

export default function Page() {
	return <Classmates />;
}
