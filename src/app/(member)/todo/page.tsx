import type { Metadata } from 'next';
import { Todos } from '@/libs/components/planner/Todos';

export const metadata: Metadata = { title: 'To-do' };

export default function Page() {
	return <Todos />;
}
