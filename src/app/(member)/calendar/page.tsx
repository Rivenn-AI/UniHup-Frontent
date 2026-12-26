import type { Metadata } from 'next';
import { Calendar } from '@/libs/components/planner/Calendar';

export const metadata: Metadata = { title: 'Calendar' };

export default function Page() {
	return <Calendar />;
}
