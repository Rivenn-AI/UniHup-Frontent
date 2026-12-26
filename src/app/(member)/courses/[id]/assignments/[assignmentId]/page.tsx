import type { Metadata } from 'next';
import { AssignmentView } from '@/libs/components/learning/AssignmentView';

export const metadata: Metadata = { title: 'Assignment' };

export default function Page() {
	return <AssignmentView />;
}
