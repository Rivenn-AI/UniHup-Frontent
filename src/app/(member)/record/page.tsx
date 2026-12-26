import type { Metadata } from 'next';
import { Record } from '@/libs/components/record/Record';

export const metadata: Metadata = { title: 'Academic record' };

export default function Page() {
	return <Record />;
}
