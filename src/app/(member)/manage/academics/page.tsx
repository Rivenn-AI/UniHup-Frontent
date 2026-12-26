import type { Metadata } from 'next';
import { Academics } from '@/libs/components/admin/Academics';

export const metadata: Metadata = { title: 'Semesters' };

export default function Page() {
	return <Academics />;
}
